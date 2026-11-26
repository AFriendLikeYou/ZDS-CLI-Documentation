// @ts-check
/**
 * Anatomie: Bauteile aus der Definition, ihre Deklarationen aus dem echten CSS.
 * Die Doku schreibt also nie ab, welcher Token an welchem Teil hängt — sie liest es.
 */
import { requiredParts } from './check.js';
import { topLevelRules } from './forced-states.js';

/**
 * Deklarationen eines Selektors (nur Regeln, die ihn wörtlich führen; spätere gewinnen).
 * @param {{ selectors: string[], body: string }[]} rules
 * @param {string} selector
 * @param {string[]} [properties]
 */
export function declarations(rules, selector, properties) {
	const map = new Map();
	for (const rule of rules) {
		if (!rule.selectors.includes(selector)) continue;
		for (const decl of rule.body.split(';')) {
			const i = decl.indexOf(':');
			if (i < 0) continue;
			const prop = decl.slice(0, i).trim();
			const value = decl
				.slice(i + 1)
				.replace(/\s+/g, ' ')
				.trim();
			if (!prop || (properties && !properties.includes(prop))) continue;
			map.set(prop, { prop, value, token: /var\(--z-ds-/.test(value) });
		}
	}
	return properties
		? properties.filter((p) => map.has(p)).map((p) => map.get(p))
		: [...map.values()];
}

/**
 * @param {import('./types.js').ComponentDef} def
 * @param {string} css
 */
export function anatomy(def, css) {
	if (!def.anatomy) return null;
	const rules = topLevelRules(css);
	const required = new Set(requiredParts(def));
	/** Pflicht: die Wurzel und Teile, die in jeder Ausprägung im Markup stehen; null bei Selektoren ohne eigene Klasse. */
	const isRequired = (/** @type {string} */ selector) => {
		const cls = /^\.([\w-]+)$/.exec(selector)?.[1];
		if (!cls) return null;
		return cls === def.root || required.has(cls);
	};
	return {
		values: def.anatomy.values ?? {},
		parts: def.anatomy.parts.map((part, i) => ({
			nr: i + 1,
			...part,
			required: isRequired(part.selector),
			declarations: declarations(rules, part.css ?? part.selector, part.properties)
		}))
	};
}

/** Gruppen für die Token-Übersicht, in dieser Reihenfolge; erstes passendes Präfix gewinnt. */
const TOKEN_GROUPS = [
	['Farben', /^--z-ds-color-/],
	['Abstände', /^--z-ds-space-/],
	['Schrift', /^--z-ds-(fontsize|lineheight|font)/],
	['Radien', /^--z-ds-border-radius-/],
	['Schatten', /^--z-ds-(boxshadow|shadow)/],
	['Sonstige', /^--z-ds-/]
];

/**
 * Welche Design-Tokens eine Komponente nutzt und wofür — gelesen aus ihrem CSS, nicht
 * eingetragen. So wissen Agenten, welche Werte sie für Anpassungen nehmen dürfen.
 * @param {string} css
 * @returns {{ group: string, tokens: { name: string, properties: string[] }[] }[]}
 */
export function componentTokens(css) {
	/** @type {Map<string, Set<string>>} */
	const used = new Map();
	const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
	for (const [, prop, value] of plain.matchAll(/([a-z-]+)\s*:\s*([^;{}]+)/g))
		for (const [, name] of value.matchAll(/var\((--z-ds-[\w-]+)/g)) {
			if (name.endsWith('--rgb')) continue;
			if (!used.has(name)) used.set(name, new Set());
			used.get(name)?.add(prop);
		}
	const groups = TOKEN_GROUPS.map(([group]) => ({
		group: /** @type {string} */ (group),
		tokens: /** @type {{ name: string, properties: string[] }[]} */ ([])
	}));
	for (const [name, props] of [...used].sort(([a], [b]) => a.localeCompare(b))) {
		const i = TOKEN_GROUPS.findIndex(([, re]) => /** @type {RegExp} */ (re).test(name));
		groups[i].tokens.push({ name, properties: [...props].sort() });
	}
	return groups.filter((g) => g.tokens.length);
}
