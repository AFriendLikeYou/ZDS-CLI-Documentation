// @ts-check
/**
 * Markup-Check: prüft fremdes HTML gegen die Regeln der Definitionen. Das ist
 * die Prüfung, die Agenten brauchen — nicht noch mehr Information, sondern ein
 * „stimmt das so?“ mit Zeile, Regel und Vorschlag.
 */
import { parse } from 'node-html-parser';
import { similar } from './errors.js';
import { checkStyles } from './style-check.js';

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
	findings.push(...checkStyles(root, line, tokens));
	findings.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
	return { ok: !findings.some((f) => f.level === 'error'), findings };
}
