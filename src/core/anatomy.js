// @ts-check
/**
 * Anatomie: Bauteile aus der Definition, ihre Deklarationen aus dem echten CSS.
 * Die Doku schreibt also nie ab, welcher Token an welchem Teil hängt — sie liest es.
 */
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
	return {
		values: def.anatomy.values ?? {},
		parts: def.anatomy.parts.map((part, i) => ({
			nr: i + 1,
			...part,
			declarations: declarations(rules, part.css ?? part.selector, part.properties)
		}))
	};
}
