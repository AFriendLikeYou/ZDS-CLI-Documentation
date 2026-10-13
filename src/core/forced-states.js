// @ts-check
/**
 * Erzwungene Zustände: Klont jede Regel mit :hover/:focus/… als Klassenregel
 * (`.z-button:hover` → `.z-button.zds-force-hover`), auch innerhalb von @media. So zeigt die Vorschau
 * Zustände, die sich sonst nur mit der Maus erreichen lassen — aus dem echten
 * CSS, ohne dass jemand eine zweite Fassung pflegt.
 */

/**
 * Oberste Regeln einer flachen CSS-Datei. At-Rules (@media …) werden
 * übersprungen: Die Vorschau erzwingt Zustände, keine Medienbedingungen.
 * @param {string} css
 */
export function topLevelRules(css) {
	const src = css.replace(/\/\*[\s\S]*?\*\//g, '');
	/** @type {{ selectors: string[], body: string }[]} */
	const rules = [];
	let i = 0;
	while (i < src.length) {
		const open = src.indexOf('{', i);
		if (open < 0) break;
		const prelude = src.slice(i, open).trim();
		let depth = 1;
		let j = open + 1;
		while (j < src.length && depth > 0) {
			if (src[j] === '{') depth++;
			else if (src[j] === '}') depth--;
			j++;
		}
		if (!prelude.startsWith('@'))
			rules.push({
				selectors: prelude
					.split(',')
					.map((s) => s.trim())
					.filter(Boolean),
				body: src.slice(open + 1, j - 1).trim()
			});
		i = j;
	}
	return rules;
}

/** @param {string} pseudo */
const pseudoPattern = (pseudo) => new RegExp(`${pseudo.replace(/[-]/g, '\\-')}(?![\\w-])`, 'g');

/**
 * Regeln samt umgebender @media/@supports-Kette (von außen nach innen).
 * Andere At-Rules (@keyframes, @font-face) enthalten keine Zustände.
 * @param {string} css
 * @param {string[]} [wrappers]
 * @returns {{ selectors: string[], body: string, wrappers: string[] }[]}
 */
function nestedRules(css, wrappers = []) {
	const src = css.replace(/\/\*[\s\S]*?\*\//g, '');
	const out = [];
	let i = 0;
	while (i < src.length) {
		const open = src.indexOf('{', i);
		if (open < 0) break;
		const prelude = src.slice(i, open).trim();
		let depth = 1;
		let j = open + 1;
		while (j < src.length && depth > 0) {
			if (src[j] === '{') depth++;
			else if (src[j] === '}') depth--;
			j++;
		}
		const body = src.slice(open + 1, j - 1);
		if (/^@(media|supports)\b/.test(prelude))
			out.push(...nestedRules(body, [...wrappers, prelude]));
		else if (!prelude.startsWith('@'))
			out.push({
				selectors: prelude
					.split(',')
					.map((x) => x.trim())
					.filter(Boolean),
				body: body.trim(),
				wrappers
			});
		i = j;
	}
	return out;
}

/** `@media (hover: hover) and (pointer: fine)` — gilt nur für Mausgeräte; die Vorschau zeigt den Zustand überall. */
const pointerOnly = (/** @type {string} */ w) =>
	/^@media\s*(\(\s*(any-)?(hover|pointer)\s*:\s*[\w-]+\s*\)\s*(and\s*)?)+$/i.test(w);

/**
 * @param {string} css
 * @param {import('./types.js').ComponentDef} def
 */
export function forcedStatesCss(css, def) {
	const rules = nestedRules(css);
	const out = [];
	for (const [key, state] of Object.entries(def.states)) {
		if (!state.force) continue;
		for (const rule of rules) {
			const cloned = rule.selectors
				.filter((sel) => state.force?.some((p) => pseudoPattern(p).test(sel)))
				.map((sel) =>
					state.force?.reduce((s, p) => s.replace(pseudoPattern(p), `.zds-force-${key}`), sel)
				);
			if (!cloned.length) continue;
			let text = `${cloned.join(',\n')} {\n\t${rule.body.replace(/\n\s*/g, '\n\t')}\n}`;
			for (const w of rule.wrappers.filter((w) => !pointerOnly(w)).reverse())
				text = `${w} {\n${text}\n}`;
			out.push(text);
		}
	}
	return out.join('\n');
}
