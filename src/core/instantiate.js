// @ts-check
/**
 * Definition + Werte → Markup. Die EINE Stelle, an der Markup entsteht: Doku,
 * CLI, MCP, Vorschau, Templates und Tests rufen alle diese Funktion.
 */
import { ZdsError, similar } from './errors.js';

/** @typedef {Record<string, string|number|boolean>} Values */

/** @param {string} text */
export function escapeHtml(text) {
	return text
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');
}

/** @param {import('./types.js').ComponentDef} def @returns {Values} */
export function defaults(def) {
	return Object.fromEntries(Object.entries(def.props).map(([key, p]) => [key, p.default]));
}

/**
 * @param {import('./types.js').ComponentDef} def
 * @param {Values} [values]
 */
export function instantiate(def, values = {}) {
	for (const key of Object.keys(values))
		if (!(key in def.props))
			throw new ZdsError(
				'ERR_UNKNOWN_PROP',
				`${def.name} hat keine Eigenschaft "${key}" (vorhanden: ${Object.keys(def.props).join(', ')}).`,
				similar(key, Object.keys(def.props))
			);
	const v = { ...defaults(def), ...values };
	const classes = [];
	const attrs = [];
	/** @type {Record<string, string>} */
	const vars = {};
	/** @type {Record<string, string>} */
	const texts = {};
	for (const [key, p] of Object.entries(def.props)) {
		const value = v[key];
		if (p.type === 'enum') {
			const option = p.options[String(value)];
			if (!option)
				throw new ZdsError(
					'ERR_INVALID_VALUE',
					`${def.name}.${key} kennt "${value}" nicht (erlaubt: ${Object.keys(p.options).join(', ')}).`,
					similar(String(value), Object.keys(p.options))
				);
			if (option.class) classes.push(option.class);
			Object.assign(vars, option.vars);
		} else if (p.type === 'boolean') {
			// Streng: „yes“ oder „1“ still als „aus“ zu lesen, verbirgt Fehler von Agenten.
			if (![true, false, 'true', 'false', undefined].includes(/** @type {any} */ (value)))
				throw new ZdsError(
					'ERR_INVALID_VALUE',
					`${def.name}.${key} ist ein Schalter: true oder false, nicht "${value}".`,
					[
						{ name: 'true', reason: 'an' },
						{ name: 'false', reason: 'aus' }
					]
				);
			const on = value === true || value === 'true';
			if (on && p.class) classes.push(p.class);
			if (on && p.attr) attrs.push(p.attr);
			for (const [name, [off, onValue]] of Object.entries(p.vars ?? {}))
				vars[name] = on ? onValue : off;
		} else {
			texts[key] = escapeHtml(String(value));
		}
	}
	const withClasses = def.template
		.replaceAll('{classes}', classes.length ? ` ${classes.join(' ')}` : '')
		.replaceAll('{attrs}', attrs.map((a) => ` ${a}`).join(''));
	// Erst die Bausteine aus der Definition, dann die Texte. Bausteine dürfen Platzhalter enthalten
	// (ein Layout mit {href} oder einem weiteren Baustein), deshalb bis zu drei Ebenen tief. Texte
	// kommen zuletzt: Ein eingesetzter Text kann keinen weiteren Platzhalter erzeugen.
	const fill = (/** @type {string} */ html, /** @type {Record<string, string>} */ map) =>
		html.replace(/\{(\w+)\}/g, (match, name) => (name in map ? map[name] : match));
	let html = withClasses;
	for (let depth = 0; depth < 3; depth++) html = fill(html, vars);
	return fill(html, texts);
}

/**
 * Markup in einem Zustand. Erzwungene Zustände (Hover, Focus) bekommen die Klasse
 * `zds-force-<zustand>` am Zielelement; `zds-forced-states.css` übersetzt sie.
 * @param {import('./types.js').ComponentDef} def
 * @param {string} stateKey
 * @param {Values} [values]
 */
export function instantiateState(def, stateKey, values = {}) {
	const state = def.states[stateKey];
	if (!state)
		throw new ZdsError(
			'ERR_UNKNOWN_STATE',
			`${def.name} hat keinen Zustand "${stateKey}".`,
			similar(stateKey, Object.keys(def.states))
		);
	const html = instantiate(def, { ...values, ...(state.values ?? {}) });
	// Echte Zustandsklasse (z. B. --active) und/oder Erzwing-Klasse für :hover/:focus.
	const add = [state.class, state.force ? `zds-force-${stateKey}` : null].filter(Boolean);
	if (!add.length) return html;
	const target = state.target ?? def.root;
	const pattern = new RegExp(`(class="(?:[^"]*\\s)?)(${target})(?=[\\s"])`);
	return html.replace(pattern, `$1$2 ${add.join(' ')}`);
}

/**
 * Beispiele, abgeleitet aus den Props: Standard, jede weitere Enum-Option, jeder
 * Boolean einmal umgeschaltet (ist er schon an, einmal aus). Niemand pflegt sie von Hand.
 * @param {import('./types.js').ComponentDef} def
 */
export function examples(def) {
	const list = [{ title: 'Standard', values: {}, html: instantiate(def) }];
	for (const [key, p] of Object.entries(def.props)) {
		if (p.type === 'enum')
			for (const [value, option] of Object.entries(p.options))
				if (value !== p.default)
					list.push({
						title: option.label,
						values: { [key]: value },
						html: instantiate(def, { [key]: value })
					});
		if (p.type === 'boolean')
			list.push({
				title: p.default ? `ohne ${key}` : key,
				values: { [key]: !p.default },
				html: instantiate(def, { [key]: !p.default })
			});
	}
	return list;
}

/**
 * Raster „Alle Varianten“: erste Enum-Achse × umgesetzte Zustände.
 * @param {import('./types.js').ComponentDef} def
 */
export function matrix(def) {
	const axis = Object.entries(def.props).find(([, p]) => p.type === 'enum');
	const rows = axis
		? Object.entries(/** @type {import('./types.js').EnumProp} */ (axis[1]).options).map(
				([value, o]) => ({
					label: o.label,
					values: { [axis[0]]: value }
				})
			)
		: [{ label: def.name, values: {} }];
	const states = Object.entries(def.states).filter(([, s]) => s.implemented);
	return {
		columns: states.map(([key, s]) => ({ key, label: s.label })),
		rows: rows.map((row) => ({
			label: row.label,
			cells: states.map(([key]) => instantiateState(def, key, row.values))
		})),
		missing: Object.entries(def.states)
			.filter(([, s]) => !s.implemented)
			.map(([key, s]) => ({ key, label: s.label, note: s.note }))
	};
}
