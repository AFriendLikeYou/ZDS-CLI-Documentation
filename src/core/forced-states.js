// @ts-check
/**
 * Erzwungene Zustände: Klont jede Regel mit :hover/:focus/… als Klassenregel
 * (`.z-button:hover` → `.z-button.zds-force-hover`). So zeigt die Vorschau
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
				selectors: prelude.split(',').map((s) => s.trim()).filter(Boolean),
				body: src.slice(open + 1, j - 1).trim()
			});
		i = j;
	}
	return rules;
}

/** @param {string} pseudo */
const pseudoPattern = (pseudo) => new RegExp(`${pseudo.replace(/[-]/g, '\\-')}(?![\\w-])`, 'g');

/**
 * @param {string} css
 * @param {import('./types.js').ComponentDef} def
 */
export function forcedStatesCss(css, def) {
	const rules = topLevelRules(css);
	const out = [];
	for (const [key, state] of Object.entries(def.states)) {
		if (!state.force) continue;
		for (const rule of rules) {
			const cloned = rule.selectors
				.filter((sel) => state.force?.some((p) => pseudoPattern(p).test(sel)))
				.map((sel) => state.force?.reduce((s, p) => s.replace(pseudoPattern(p), `.zds-force-${key}`), sel));
			if (cloned.length) out.push(`${cloned.join(',\n')} {\n\t${rule.body.replace(/\n\s*/g, '\n\t')}\n}`);
		}
	}
	return out.join('\n');
}
