// @ts-check
/**
 * zeit.de als Quelle: Aus dem Live-CSS die Regeln eines Bausteins herauslösen.
 * Pur (ohne Netz): Eingabe ist { 'web.core/base/base.css': '…' }, Ausgabe lesbares
 * CSS und ein Befund. Das Holen erledigt scripts/zeitde-pull.js (npm run zeitde:pull).
 *
 * Wem gehört eine Regel? Dem ersten z-*-Baustein im Selektor:
 *   .z-button--primary:hover          → z-button (eigen)
 *   .js .z-accordion.is-active        → z-accordion (eigen — .js ist Seitenzustand)
 *   html.color-scheme-dark .z-topic   → z-topic (eigen — Hell/Dunkel)
 *   .zon-teaser .z-button             → z-button, aber Anpassung VON AUSSEN (zon-teaser)
 */
import postcss from 'postcss';

/** Klassen, die einen Seitenzustand beschreiben, keinen anderen Baustein. */
const PAGE_STATE = /^(js|no-js|color-scheme-(dark|light)|is-[\w-]+|has-[\w-]+)$/;

/** 'z-text-button--bold' → 'z-text-button', 'z-accordion__content' → 'z-accordion' */
export const blockOf = (/** @type {string} */ cls) => cls.replace(/(--|__).*$/, '');

/** @param {string} selector */
const classesIn = (selector) => [...selector.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]);

/**
 * @param {string} selector
 * @returns {{ block: string, context: string[] } | null}
 */
export function ownerOf(selector) {
	const classes = classesIn(selector);
	const i = classes.findIndex((c) => /^z-[a-z]/.test(c));
	if (i < 0) return null;
	return {
		block: blockOf(classes[i]),
		context: classes.slice(0, i).filter((c) => !PAGE_STATE.test(c))
	};
}

/** Kette der umgebenden At-Rules (@media, @supports) von außen nach innen. */
function wrappersOf(/** @type {import('postcss').Node} */ node) {
	const chain = [];
	for (let p = node.parent; p && p.type !== 'root'; p = p.parent) {
		if (p.type === 'atrule')
			chain.unshift(
				`@${/** @type {import('postcss').AtRule} */ (p).name} ${/** @type {import('postcss').AtRule} */ (p).params}`.trim()
			);
	}
	return chain;
}

const insideKeyframes = (/** @type {import('postcss').Node} */ node) => {
	for (let p = node.parent; p; p = p.parent)
		if (p.type === 'atrule' && /keyframes$/.test(/** @type {any} */ (p).name)) return true;
	return false;
};

/** @param {import('postcss').Rule} rule */
const declarations = (rule) =>
	rule.nodes
		.filter((n) => n.type === 'decl')
		.map((n) => {
			const d = /** @type {import('postcss').Declaration} */ (n);
			return `${d.prop}: ${d.value}${d.important ? ' !important' : ''};`;
		});

/**
 * Alle Regeln einer Datei mit ihren Eigentümern — Grundlage für Auszug und Bestand.
 * @param {string} css
 */
export function scan(css) {
	/** @type {{ selectors: { selector: string, block: string, context: string[] }[], wrappers: string[], decls: string[] }[]} */
	const rules = [];
	/** @type {Map<string, string>} */
	const keyframes = new Map();
	const root = postcss.parse(css);
	root.walkAtRules(/keyframes$/, (at) => keyframes.set(at.params.trim(), at.toString()));
	root.walkRules((rule) => {
		if (insideKeyframes(rule)) return;
		const selectors = rule.selectors.flatMap((selector) => {
			const owner = ownerOf(selector);
			return owner ? [{ selector, ...owner }] : [];
		});
		if (selectors.length)
			rules.push({ selectors, wrappers: wrappersOf(rule), decls: declarations(rule) });
	});
	return { rules, keyframes };
}

/** @param {string} raw z. B. '@keyframes spin{from{…}to{…}}' — lesbar eingerückt */
const formatKeyframes = (raw) => {
	const root = postcss.parse(raw);
	const at = /** @type {import('postcss').AtRule} */ (root.first);
	const steps = (at.nodes ?? []).map((n) => {
		const r = /** @type {import('postcss').Rule} */ (n);
		return `\t${r.selector} {\n${declarations(r)
			.map((d) => `\t\t${d}`)
			.join('\n')}\n\t}`;
	});
	return `@${at.name} ${at.params} {\n${steps.join('\n')}\n}`;
};

/**
 * Die eigenen Regeln der Bausteine `blocks` aus EINER Datei, lesbar und in
 * Quellreihenfolge. @media/@supports bleiben erhalten; benutzte @keyframes kommen mit.
 * @param {string} css
 * @param {string[]} blocks  z. B. ['z-icon', 'z-icon-stroke']
 */
export function extractBlocks(css, blocks) {
	const { rules, keyframes } = scan(css);
	/** @type {{ wrappers: string[], text: string }[]} */
	const out = [];
	const animations = new Set();
	for (const rule of rules) {
		const own = rule.selectors
			.filter((s) => blocks.includes(s.block) && !s.context.length)
			.map((s) => s.selector);
		if (!own.length) continue;
		for (const d of rule.decls) {
			const m = d.match(/^animation(?:-name)?:\s*(.+);$/);
			if (m) for (const word of m[1].split(/[\s,]+/)) if (keyframes.has(word)) animations.add(word);
		}
		out.push({
			wrappers: rule.wrappers,
			text: `${own.join(',\n')} {\n${rule.decls.map((d) => `\t${d}`).join('\n')}\n}`
		});
	}
	// Aufeinanderfolgende Regeln mit derselben @media-Kette wieder zusammenfassen.
	/** @type {string[]} */
	const chunks = [];
	for (let i = 0; i < out.length;) {
		const key = out[i].wrappers.join(' | ');
		const group = [];
		while (i < out.length && out[i].wrappers.join(' | ') === key) group.push(out[i++].text);
		let text = group.join('\n');
		for (const w of [...out[i - 1].wrappers].reverse())
			text = `${w} {\n${text.replace(/^/gm, '\t')}\n}`;
		chunks.push(text);
	}
	for (const name of animations)
		chunks.push(formatKeyframes(/** @type {string} */ (keyframes.get(name))));
	return { css: chunks.join('\n'), rules: out.length };
}

/**
 * Wo werden die Bausteine sonst noch gestylt? Eigene Regeln in anderen Dateien
 * und Anpassungen von außen (z. B. `.zon-teaser .z-button`).
 * @param {Record<string, string>} files
 * @param {string[]} blocks
 * @param {string} home  die Datei, aus der der Auszug stammt
 */
export function elsewhere(files, blocks, home) {
	return Object.entries(files)
		.map(([file, css]) => {
			const hits = scan(css).rules.flatMap((r) =>
				r.selectors.filter((s) => blocks.includes(s.block) && (file !== home || s.context.length))
			);
			return {
				file,
				own: hits.filter((s) => !s.context.length).length,
				fromOutside: hits.filter((s) => s.context.length).length,
				by: [...new Set(hits.flatMap((s) => s.context))].sort(),
				examples: [...new Set(hits.map((s) => s.selector))].slice(0, 8)
			};
		})
		.filter((e) => e.own || e.fromOutside)
		.sort(
			(a, b) => b.own + b.fromOutside - (a.own + a.fromOutside) || a.file.localeCompare(b.file)
		);
}

/**
 * Bestand: jeder z-*-Baustein im Live-CSS, mit den Dateien, in denen er vorkommt.
 * @param {Record<string, string>} files
 */
export function inventory(files) {
	/** @type {Map<string, Map<string, number>>} */
	const blocks = new Map();
	for (const [file, css] of Object.entries(files))
		for (const rule of scan(css).rules)
			for (const s of rule.selectors) {
				const perFile = blocks.get(s.block) ?? new Map();
				perFile.set(file, (perFile.get(file) ?? 0) + 1);
				blocks.set(s.block, perFile);
			}
	return [...blocks]
		.map(([block, perFile]) => ({
			block,
			selectors: [...perFile.values()].reduce((a, b) => a + b, 0),
			files: [...perFile.keys()].sort()
		}))
		.sort((a, b) => a.block.localeCompare(b.block));
}

/** Alle Klassen, die im CSS vorkommen (für den Abgleich mit spec.json). */
export const classesInCss = (/** @type {string} */ css) =>
	new Set(scan(css).rules.flatMap((r) => r.selectors.flatMap((s) => classesIn(s.selector))));

/**
 * Schlüssel einer Regel für den Vergleich: @media-Kette + Selektoren (sortiert).
 * @param {{ selectors: { selector: string }[], wrappers: string[] }} rule
 */
const ruleKey = (rule) =>
	[
		rule.selectors
			.map((s) => s.selector.replace(/\s+/g, ' ').trim())
			.sort()
			.join(', '),
		...rule.wrappers
	].join(' · in ');

/** @param {string} css */
function ruleMap(css) {
	/** @type {Map<string, string>} */
	const map = new Map();
	for (const rule of scan(css).rules) map.set(ruleKey(rule), rule.decls.join(' '));
	return map;
}

/**
 * Paket-CSS gegen den Live-Auszug von zeit.de, Regel für Regel. Das Paket ist die
 * Quelle; der Befund sagt nur, wo zeit.de (noch) davon abweicht.
 * @param {string} packageCss
 * @param {string} liveCss
 */
export function compareCss(packageCss, liveCss) {
	const pkg = ruleMap(packageCss);
	const live = ruleMap(liveCss);
	const onlyLive = [...live.keys()].filter((k) => !pkg.has(k));
	const onlyPackage = [...pkg.keys()].filter((k) => !live.has(k));
	const changed = [...pkg.keys()]
		.filter((k) => live.has(k) && live.get(k) !== pkg.get(k))
		.map((rule) => ({ rule, package: pkg.get(rule), live: live.get(rule) }));
	return {
		same: !onlyLive.length && !onlyPackage.length && !changed.length,
		onlyLive,
		onlyPackage,
		changed
	};
}
