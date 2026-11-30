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
 * Bedingung einer Eigenschaft (Feld onlyWith) als Liste von Alternativen; je Alternative müssen alle
 * genannten Eigenschaften einen der Werte haben. Formen von onlyWith:
 * - 'signedIn' — der Schalter muss an sein,
 * - { layout: 'ranked' } oder { layout: ['poster', 'posterTiny'], image: true } — alle Angaben gelten,
 * - eine Liste davon — eine der Alternativen genügt.
 * @param {import('./types.js').PropDef} p
 * @returns {Record<string, (string|boolean)[]>[] | null}
 */
export function conditionsOf(p) {
	const raw = /** @type {any} */ (p).onlyWith;
	if (!raw) return null;
	const one = (/** @type {any} */ c) =>
		typeof c === 'string'
			? { [c]: [true] }
			: Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Array.isArray(v) ? v : [v]]));
	return (Array.isArray(raw) ? raw : [raw]).map(one);
}

/** true/„true“ → true, „false“ → false, sonst der Wert als Text. @param {unknown} v */
const norm = (v) =>
	v === true || v === 'true' ? true : v === false || v === 'false' ? false : String(v);

/**
 * Gilt die Bedingung (onlyWith) der Eigenschaft bei diesen Werten? Ohne Bedingung immer.
 * @param {import('./types.js').ComponentDef} def @param {string} key @param {Values} [values]
 */
export function onlyWithMet(def, key, values = {}) {
	const alternatives = conditionsOf(def.props[key]);
	if (!alternatives) return true;
	const v = { ...defaults(def), ...values };
	return alternatives.some((alt) =>
		Object.entries(alt).every(([name, allowed]) =>
			// Ein Text als Bedingung (imageAlt braucht imageSrc) gilt, sobald er nicht leer ist.
			def.props[name]?.type === 'text'
				? String(v[name] ?? '').trim() !== ''
				: allowed.map(norm).includes(norm(v[name]))
		)
	);
}

/**
 * Bedingung lesbar: „layout=ranked“, „signedIn=true“, „layout=poster|posterTiny und image=true“,
 * Alternativen mit „ oder “; eine Text-Eigenschaft als Bedingung „imageSrc gesetzt“.
 * @param {import('./types.js').PropDef} p @param {import('./types.js').ComponentDef} [def]
 */
export function conditionText(p, def) {
	const alternatives = conditionsOf(p);
	if (!alternatives) return '';
	return alternatives
		.map((alt) =>
			Object.entries(alt)
				.map(([name, allowed]) =>
					def?.props[name]?.type === 'text' ? `${name} gesetzt` : `${name}=${allowed.join('|')}`
				)
				.join(' und ')
		)
		.join(' oder ');
}

/**
 * Gesetzte Werte, die wegen ihrer Bedingung (onlyWith) nicht im Markup erscheinen. Für den Hinweis
 * nach dem Rendern: `zds render teaser --set rank=3` ohne layout=ranked verschluckte den Wert still.
 * @param {import('./types.js').ComponentDef} def @param {Values} [values]
 * @returns {{ key: string, value: string|number|boolean, condition: string }[]}
 */
export function ignoredValues(def, values = {}) {
	return Object.entries(values)
		.filter(([key]) => key in def.props && !onlyWithMet(def, key, values))
		.map(([key, value]) => ({ key, value, condition: conditionText(def.props[key], def) }));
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
			// Zahl oder genau ein eckiger Platzhalter („[Anzahl]“), etwa für Vorlagen; zds/placeholder-text
			// meldet ihn auf fertigen Seiten.
			if (
				p.format === 'number' &&
				!/^-?\d+(?:[.,]\d+)?$/.test(String(value)) &&
				!/^\[[^\]\n]{1,40}\]$/.test(String(value))
			) {
				// Leer heißt meist „ausblenden“: Dafür gibt es einen Schalter (commentCount → comments).
				const toggle = Object.entries(def.props).find(
					([name, q]) => q.type === 'boolean' && key.startsWith(name.replace(/s$/, ''))
				)?.[0];
				throw new ZdsError(
					'ERR_INVALID_VALUE',
					`${def.name}.${key} ist eine Zahl (oder ein Platzhalter wie „[Anzahl]“), nicht "${value}".${
						toggle && String(value).trim() === '' ? ` Zum Ausblenden ${toggle}=false setzen.` : ''
					}`,
					[
						...(toggle ? [{ name: `${toggle}=false`, reason: 'ausblenden' }] : []),
						{ name: String(p.default), reason: 'Vorgabe' }
					]
				);
			}
			texts[key] = escapeHtml(String(value));
		}
	}
	// Berechnete Bausteine (etwa Seitenzahlen aus current und total) nach den Eigenschaften.
	if (def.derive) Object.assign(vars, def.derive(v));
	// Erst die Bausteine aus der Definition, dann Klassen und Attribute, zuletzt die Texte. Bausteine
	// dürfen Platzhalter enthalten (ein Layout mit {href}, {classes} oder einem weiteren Baustein),
	// deshalb bis zu drei Ebenen tief. Ein eingesetzter Text kann keinen weiteren Platzhalter erzeugen.
	const fill = (/** @type {string} */ html, /** @type {Record<string, string>} */ map) =>
		html.replace(/\{(\w+)\}/g, (match, name) => (name in map ? map[name] : match));
	let html = def.template;
	for (let depth = 0; depth < 3; depth++) html = fill(html, vars);
	html = html
		.replaceAll('{classes}', classes.length ? ` ${classes.join(' ')}` : '')
		.replaceAll('{attrs}', attrs.map((a) => ` ${a}`).join(''));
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
 * @param {Values} [base] Werte für alle Zellen (etwa die Beschriftung); die Achse gewinnt
 */
export function matrix(def, base = {}) {
	// Achse ist die erste Auswahl, die das Aussehen ändert (Klassen), nicht etwa die Überschriftenebene.
	const axis = Object.entries(def.props).find(
		([, p]) => p.type === 'enum' && Object.values(p.options).some((o) => o.class)
	);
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
			cells: states.map(([key]) => instantiateState(def, key, { ...base, ...row.values }))
		})),
		missing: Object.entries(def.states)
			.filter(([, s]) => !s.implemented)
			.map(([key, s]) => ({ key, label: s.label, note: s.note }))
	};
}

/**
 * Inhalt in das Gerüst eines Layout-Bausteins setzen: an die Stelle des Kommentars
 * `<!-- Inhalt: … -->`, mit dessen Einrückung. Für Vorlagen und für Agenten, die Seiten aus
 * Page, Section und Grid zusammensetzen.
 * @param {string} outer  Markup mit Inhalts-Kommentar (zds render page | section | grid)
 * @param {string | string[]} inner  Markup, das hinein soll
 * @param {string} [slot]  Name der Stelle, Vorgabe „Inhalt“ (Section hat dazu „Themen“)
 */
export function nest(outer, inner, slot = 'Inhalt') {
	const parts = Array.isArray(inner) ? inner : [inner];
	const match = new RegExp(`^([\\t ]*)<!-- ${slot}:[^>]*-->$`, 'm').exec(outer);
	if (!match)
		throw new ZdsError(
			'ERR_NO_SLOT',
			`Das Markup hat keine Stelle „${slot}“ (<!-- ${slot}: … -->).`
		);
	const indent = match[1];
	const body = parts
		.join('\n')
		.split('\n')
		.map((line) => (line ? indent + line : line))
		.join('\n');
	return outer.replace(match[0], () => body);
}
