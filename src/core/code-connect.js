// @ts-check
/**
 * Code Connect (Template-Datei, CLI v2) aus einer Komponenten-Definition und einer
 * Zuordnung zu einer Figma-Komponente. Pur: liefert den Text einer `.figma.js`-Datei.
 *
 * Die Zuordnung (welche Figma-Eigenschaft steuert welche Code-Eigenschaft) steht
 * NICHT in der Definition, sondern beim Ziel — so lässt sich dieselbe Komponente
 * mit verschiedenen Figma-Dateien verbinden (echte Bibliothek, Testdatei).
 *
 * Zuordnung je Code-Eigenschaft:
 *   { figma: 'Type', options: { primary: 'Primary', … } }   Code-Auswahl ← Figma-Variante
 *   { figma: 'State', on: 'Disabled' }                     Code-Schalter ← eine Variante
 *   { figma: 'Full Width' }                                 Code-Schalter ← Figma-Boolean,
 *                                                           Code-Text ← Figma-Text
 *   { figma: 'Name', values: true }                         Code-Text ← Variantenname
 * Nicht zugeordnete Eigenschaften gelten fest mit ihrem Default.
 *
 * @typedef {{ figma: string, options?: Record<string, string>, on?: string, values?: boolean }} PropMap
 * @typedef {{ url: string, props: Record<string, PropMap>, figmaProps: Record<string, string[] | string> }} Target
 */

const js = (/** @type {unknown} */ v) => JSON.stringify(v);
/** Fester Text im figma.code-Template: Backticks, Backslashes und `${` entschärfen. */
const literal = (/** @type {string} */ s) =>
	s.replaceAll('\\', '\\\\').replaceAll('`', '\\`').replaceAll('${', '\\${');

/**
 * Ein Schalter aus einer Variante (alle Ausprägungen ausgeschrieben) oder einem Boolean.
 * @param {PropMap} map @param {string[] | null} variantOptions @param {unknown} on @param {unknown} off
 */
function switchExpr(map, variantOptions, on, off) {
	if (map.on && variantOptions)
		return `instance.getEnum(${js(map.figma)}, { ${variantOptions.map((f) => `${js(f)}: ${js(f === map.on ? on : off)}`).join(', ')} })`;
	return `instance.getBoolean(${js(map.figma)}) ? ${js(on)} : ${js(off)}`;
}

/**
 * @param {import('./types.js').ComponentDef & { slug?: string, name?: string }} def
 * @param {Target} target
 * @param {{ slug: string, name: string, source: string, origin: string }} meta
 *   source = Link zur Doku-Seite (Dev Mode zeigt ihn), origin = woraus die Datei entstand
 */
export function codeConnectFile(def, target, meta) {
	/** @type {string[]} */
	const consts = [];
	/** @type {string[]} Ausdrücke oder feste Klassen (als JSON) für class="…" */
	const classParts = [];
	/** @type {string[]} Attribut-Ausdrücke für {attrs} */
	const attrParts = [];
	/** @type {Set<string>} Platzhalter, die zu ${name} werden */
	const slots = new Set();
	/** @type {Record<string, string>} feste Werte nicht zugeordneter Schalter (z. B. aria-expanded) */
	const fixedVars = {};

	for (const [key, p] of Object.entries(def.props)) {
		const map = target.props[key];
		if (!map) {
			if (p.type === 'enum' && p.options[String(p.default)]?.class)
				classParts.push(js(p.options[String(p.default)].class));
			if (p.type === 'boolean') {
				const on = p.default === true;
				if (on && p.class) classParts.push(js(p.class));
				if (on && p.attr) attrParts.push(js(` ${p.attr}`));
				for (const [name, [off, onValue]] of Object.entries(p.vars ?? {}))
					fixedVars[name] = on ? onValue : off;
			}
			continue;
		}
		const fp = target.figmaProps[map.figma];
		const variantOptions = Array.isArray(fp) ? fp : null;
		if (p.type === 'enum' && map.options) {
			consts.push(
				`const ${key} = instance.getEnum(${js(map.figma)}, { ${Object.entries(map.options)
					.map(([codeOpt, figmaOpt]) => `${js(figmaOpt)}: ${js(p.options[codeOpt]?.class ?? '')}`)
					.join(', ')} })`
			);
			classParts.push(key);
		} else if (p.type === 'boolean') {
			// Ein Schalter kann eine Klasse, ein Attribut und abgeleitete Werte (z. B. aria-expanded) setzen.
			if (p.class) {
				consts.push(`const ${key} = ${switchExpr(map, variantOptions, p.class, '')}`);
				classParts.push(key);
			}
			if (p.attr) {
				const name = p.class ? `${key}Attr` : key;
				consts.push(`const ${name} = ${switchExpr(map, variantOptions, ` ${p.attr}`, '')}`);
				attrParts.push(name);
			}
			for (const [name, [off, on]] of Object.entries(p.vars ?? {})) {
				consts.push(`const ${name} = ${switchExpr(map, variantOptions, on, off)}`);
				slots.add(name);
			}
		} else if (map.values && variantOptions) {
			consts.push(
				`const ${key} = instance.getEnum(${js(map.figma)}, { ${variantOptions.map((f) => `${js(f)}: ${js(f)}`).join(', ')} })`
			);
			slots.add(key);
		} else {
			consts.push(`const ${key} = instance.getString(${js(map.figma)})`);
			slots.add(key);
		}
	}

	const fill = (/** @type {string} */ name) => {
		const value = name in fixedVars ? fixedVars[name] : def.props[name]?.default;
		return value === undefined ? literal(`{${name}}`) : literal(String(value));
	};
	// Feste Klassen vor {classes} einsammeln, dann EIN Durchgang über das Template:
	// Platzhalter werden zu Ausdrücken, Text bleibt Text — Eingesetztes wird nicht erneut angefasst.
	const classAttr = def.template.match(/class="([^"]*)\{classes\}"/);
	if (classAttr) classParts.unshift(...classAttr[1].trim().split(/\s+/).filter(Boolean).map(js));
	const template = classAttr
		? def.template.replace(classAttr[0], 'class="{classes}"')
		: def.template;
	const example = template.replace(/\{(\w+)\}|[^{]+|\{/g, (match, name) => {
		if (name === 'classes' || name === 'attrs') return `\${${name}}`;
		if (name !== undefined) return slots.has(name) ? `\${${name}}` : fill(name);
		return literal(match);
	});
	const usesClasses = !!classAttr;
	const usesAttrs = template.includes('{attrs}');

	return [
		`// url=${target.url}`,
		`// source=${meta.source}`,
		`// component=${meta.name}`,
		`// Generiert aus ${meta.origin} — nicht von Hand ändern (npm run figma:connect).`,
		"import figma from 'figma'",
		'',
		'const instance = figma.selectedInstance',
		...consts,
		...(usesClasses
			? [`const classes = [${classParts.join(', ')}].filter(Boolean).join(' ')`]
			: []),
		...(usesAttrs ? [`const attrs = [${attrParts.join(', ')}].join('')`] : []),
		'',
		'export default {',
		`\texample: figma.code\`${example}\`,`,
		'\timports: [],',
		`\tid: ${js(meta.slug)},`,
		'\tmetadata: { nestable: true },',
		'}',
		''
	].join('\n');
}
