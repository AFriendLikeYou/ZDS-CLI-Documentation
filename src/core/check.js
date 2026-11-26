// @ts-check
/**
 * Markup-Check: prüft fremdes HTML gegen die Regeln der Definitionen. Das ist
 * die Prüfung, die Agenten brauchen — nicht noch mehr Information, sondern ein
 * „stimmt das so?“ mit Zeile, Regel und Vorschlag.
 */
import { parse } from 'node-html-parser';
import { similar } from './errors.js';
import { instantiate } from './instantiate.js';
import { checkStyles } from './style-check.js';

/** Regeln, die für alle Komponenten gelten — dieselben Sätze stehen in dist/AGENTS.md. */
export const MARKUP_RULES = [
	{
		id: 'zds/unknown-class',
		level: /** @type {const} */ ('warn'),
		text: 'Klassen mit z- gehören zu einer Komponente im Paket. Eine z-Klasse, die keine Komponente kennt, ist erfunden oder nicht beschrieben: nicht nachbauen, sondern die Lücke nennen.'
	}
];

/**
 * @typedef {import('node-html-parser').HTMLElement} El
 * @typedef {object} CheckContext
 * @property {El} root
 * @property {(cls: string) => El[]} byClass
 * @property {(el: El) => number | undefined} line
 * @property {(el: El, test: (node: El) => boolean) => El | null} ancestor  nächster Vorfahre, der den Test erfüllt
 * @property {(el: El) => boolean} inInteractive  steckt in einem Link, Button oder verknüpften Label
 */

/** @param {El} el @param {(node: El) => boolean} test */
function ancestor(el, test) {
	let node = /** @type {any} */ (el.parentNode);
	while (node && node.tagName) {
		if (test(node)) return node;
		node = node.parentNode;
	}
	return null;
}

/** Ein Label ist bedienbar, wenn es ein Feld enthält oder per for darauf zeigt. */
const isBoundLabel = (/** @type {El} */ el) =>
	el.tagName.toLowerCase() === 'label' &&
	(el.hasAttribute('for') || !!el.querySelector('input, select, textarea'));

/** @param {El} el */
function inInteractive(el) {
	return !!ancestor(el, (n) => {
		const t = n.tagName.toLowerCase();
		return (t === 'a' && n.hasAttribute('href')) || t === 'button' || isBoundLabel(n);
	});
}

/** @param {import('./types.js').ComponentDef} def */
export function allowedClasses(def) {
	const set = new Set([def.root, ...(def.extraClasses ?? [])]);
	for (const p of Object.values(def.props)) {
		if (p.type === 'enum') for (const o of Object.values(p.options)) if (o.class) set.add(o.class);
		if (p.type === 'boolean' && p.class) set.add(p.class);
	}
	for (const s of Object.values(def.states)) if (s.class) set.add(s.class);
	return set;
}

/**
 * Pflichtteile: Elemente der Komponente (`<wurzel>__teil`), die in jeder Ausprägung im Markup
 * stehen. Errechnet aus den Varianten, nicht eingetragen: Standard, jeder Schalter umgelegt und
 * jede Auswahl einmal gesetzt. Fehlt so ein Teil, sieht die Komponente oft richtig aus, tut aber
 * nicht, was sie soll (ein Aufklapper ohne Inhaltsteil öffnet nichts).
 * @param {import('./types.js').ComponentDef} def
 * @returns {string[]}
 */
export function requiredParts(def) {
	const variants = [{}];
	for (const [key, p] of Object.entries(def.props)) {
		if (p.type === 'boolean') variants.push({ [key]: !p.default });
		if (p.type === 'enum') for (const v of Object.keys(p.options)) variants.push({ [key]: v });
	}
	/** @type {Set<string> | null} */
	let common = null;
	for (const values of variants) {
		const root = parse(instantiate(def, values)).querySelector(`.${def.root}`);
		const found = new Set(
			(root?.querySelectorAll('[class]') ?? [])
				.flatMap((el) => (el.getAttribute('class') ?? '').split(/\s+/))
				.filter((c) => c.startsWith(`${def.root}__`) && !c.includes('--'))
		);
		common = common ? new Set([...common].filter((c) => found.has(c))) : found;
	}
	return [...(common ?? [])].sort();
}

/**
 * Regel „Pflichtteile“ für eine Komponente; leer, wenn sie keine hat. Die Registry hängt sie an
 * die Regeln der Definition, damit Doku, Anleitung und Prüfung sie gleich führen.
 * @param {import('./types.js').ComponentDef} def
 * @returns {import('./types.js').RuleDef[]}
 */
export function partsRule(def) {
	const parts = requiredParts(def);
	if (!parts.length) return [];
	const id = `${def.slug}/missing-part`;
	return [
		{
			id,
			level: 'error',
			text: `Pflichtteile: ${parts.map((p) => `.${p}`).join(', ')}. Fehlt einer, sieht ${def.name} oft richtig aus, funktioniert aber nicht.`,
			check: ({ byClass, line }) =>
				byClass(def.root).flatMap((el) =>
					parts
						.filter((p) => !el.querySelector(`.${p}`))
						.map((p) => ({
							rule: id,
							level: /** @type {const} */ ('error'),
							line: line(el),
							message: `${def.name} ohne Pflichtteil .${p}.`,
							suggestion: `Vollständiges Markup mit zds render ${def.slug} erzeugen und nur Texte und Eigenschaften ändern.`
						}))
				)
		}
	];
}

/**
 * @param {string} html
 * @param {import('./types.js').ComponentDef[]} defs
 * @param {{ name: string, light: string }[]} [tokens]  mit Tokens wird auch das eigene CSS geprüft
 * @returns {{ ok: boolean, findings: import('./types.js').Finding[] }}
 */
export function checkMarkup(html, defs, tokens = []) {
	const root = parse(html, { comment: false });
	const lineStarts = [0];
	for (let i = 0; i < html.length; i++) if (html[i] === '\n') lineStarts.push(i + 1);
	/** @param {El} el */
	const line = (el) => {
		const offset = el.range?.[0];
		if (offset === undefined) return undefined;
		let lo = 0;
		let hi = lineStarts.length - 1;
		while (lo < hi) {
			const mid = (lo + hi + 1) >> 1;
			if (lineStarts[mid] <= offset) lo = mid;
			else hi = mid - 1;
		}
		return lo + 1;
	};
	/** @param {string} cls */
	const byClass = (cls) =>
		root
			.querySelectorAll('[class]')
			.filter((el) => (el.getAttribute('class') ?? '').split(/\s+/).includes(cls));
	const ctx = { root, byClass, line, ancestor, inInteractive };

	/** @type {import('./types.js').Finding[]} */
	const findings = [];
	for (const def of defs) {
		const allowed = allowedClasses(def);
		for (const el of root.querySelectorAll('[class]'))
			for (const cls of (el.getAttribute('class') ?? '').split(/\s+/))
				if (
					(cls.startsWith(`${def.root}--`) || cls.startsWith(`${def.root}__`)) &&
					!allowed.has(cls)
				) {
					const [hint] = similar(cls, [...allowed]);
					findings.push({
						rule: `${def.slug}/unknown-class`,
						level: 'error',
						line: line(el),
						message: `Unbekannte Klasse .${cls} — gehört nicht zu ${def.name}.`,
						suggestion: hint ? `Gemeint: .${hint.name}?` : `Erlaubt: ${[...allowed].join(', ')}`
					});
				}
		for (const rule of def.rules) if (rule.check) findings.push(...rule.check(ctx));
	}

	const known = new Set(defs.flatMap((d) => [...allowedClasses(d)]));
	const roots = defs.map((d) => d.root);
	const allKnown = [...known];
	for (const el of root.querySelectorAll('[class]'))
		for (const cls of (el.getAttribute('class') ?? '').split(/\s+/))
			if (
				cls.startsWith('z-') &&
				!known.has(cls) &&
				// Elemente und Modifier bekannter Komponenten meldet schon unknown-class der Komponente.
				!roots.some((r) => cls.startsWith(`${r}--`) || cls.startsWith(`${r}__`))
			) {
				const [hint] = similar(cls, allKnown);
				findings.push({
					rule: 'zds/unknown-class',
					level: 'warn',
					line: line(el),
					message: `.${cls} gehört zu keiner Komponente im Paket.`,
					suggestion: hint
						? `Gemeint: .${hint.name}? Sonst mit zds search nach einer passenden Komponente suchen oder die Lücke nennen.`
						: 'Mit zds search nach einer passenden Komponente suchen; gibt es keine, die Lücke nennen statt nachzubauen.'
				});
			}

	findings.push(...checkStyles(root, line, tokens, known));
	findings.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
	return { ok: !findings.some((f) => f.level === 'error'), findings };
}
