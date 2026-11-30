// @ts-check
/**
 * Definition + Werte → Markup. Die EINE Stelle, an der Markup entsteht: Doku,
 * CLI, MCP, Vorschau, Templates und Tests rufen alle diese Funktion.
 */
import { ZdsError, similar } from './errors.js';

/** @typedef {Record<string, string|number|boolean|unknown[]>} Values  Listen dürfen Arrays sein */

/** @param {string} text */
export function escapeHtml(text) {
	return text
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');
}

/** Zeichen, die in einem Listeneintrag mit „\“ maskiert werden können. */
const LIST_ESCAPABLE = ';|=\\';

/**
 * Text an einem Trennzeichen teilen; maskierte Zeichen („\;“) bleiben stehen, bis unescapeList sie
 * auflöst.
 * @param {string} text @param {string} sep
 */
function splitUnescaped(text, sep) {
	const parts = [''];
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (c === '\\' && i + 1 < text.length && LIST_ESCAPABLE.includes(text[i + 1]))
			parts[parts.length - 1] += c + text[++i];
		else if (c === sep) parts.push('');
		else parts[parts.length - 1] += c;
	}
	return parts;
}

/** „\;“ → „;“, „\|“ → „|“ usw. @param {string} text */
const unescapeList = (text) => text.replace(/\\([;|=\\])/g, '$1');

/**
 * Das EINE Listenformat aller Listen-Eigenschaften (items, tagLinks, authors …), zerlegt in Einträge
 * und Felder. Bevorzugt als Array im Bauplan: `["Eins", "Zwei"]` oder
 * `[["Spitzmarke", "Titel", "/adresse"], …]`. Als Text (für --set): Einträge mit „;“, Felder mit „|“;
 * ein Semikolon oder Strich im Text selbst als „\;“ bzw. „\|“.
 *
 * Felder werden getrimmt; leere Einträge bleiben stehen (Positionen zählen, etwa bei Titelbildern).
 * Die alte Schreibweise „Text=wert|Text“ (select, filter-menu, filter-chips, search-form bis 11/2026)
 * gilt mit legacy weiter: Ein Text ohne „;“, aber mit „|“, trennt Einträge mit „|“ und den Wert mit „=“.
 * @param {unknown} value
 * @param {{ fields?: boolean, legacy?: boolean }} [opts]  fields false: „|“ trennt nichts (eine Liste
 *   reiner Texte, etwa Listenpunkte); legacy: alte Schreibweise mit „|“ zwischen Einträgen annehmen
 * @returns {string[][]}
 */
export function listEntries(value, { fields = true, legacy = false } = {}) {
	const field = (/** @type {unknown} */ x) => unescapeList(String(x ?? '')).trim();
	if (Array.isArray(value))
		return value.map((entry) =>
			Array.isArray(entry)
				? entry.map(field)
				: fields
					? splitUnescaped(String(entry ?? ''), '|').map(field)
					: [field(entry)]
		);
	const text = String(value ?? '');
	const old =
		legacy && splitUnescaped(text, ';').length === 1 && splitUnescaped(text, '|').length > 1;
	return splitUnescaped(text, old ? '|' : ';').map((entry) => {
		const parts = fields && !old ? splitUnescaped(entry, '|') : [entry];
		// Alt („Kultur=feuilleton“) und halb umgestellt („Kultur=feuilleton; Politik“): Wert nach „=“.
		const own = legacy && fields && parts.length === 1 ? splitUnescaped(parts[0], '=') : parts;
		return (legacy && own.length > 2 ? [own[0], own.slice(1).join('=')] : own).map(field);
	});
}

/**
 * Eine Liste reiner Texte (Listenpunkte, Titel, Adressen): wie listEntries, ohne Felder.
 * @param {unknown} value
 * @returns {string[]}
 */
export const listItems = (value) => listEntries(value, { fields: false }).map((entry) => entry[0]);

/**
 * Alte Listen-Schreibweise? Einträge mit „|“ (kein „;“), oder ein eigener Wert nach „=“.
 * @param {string} text @param {import('./types.js').TextProp} p
 */
function isLegacyList(text, p) {
	const entries = splitUnescaped(text, ';');
	if (entries.length === 1 && splitUnescaped(text, '|').length > 1) return true;
	return (
		(p.list ?? []).length > 1 &&
		entries.some((e) => splitUnescaped(e, '|').length === 1 && splitUnescaped(e, '=').length > 1)
	);
}

/**
 * Werte auf die heutigen Namen bringen. Alte Eigenschaftsnamen (Feld aliases an der Eigenschaft),
 * alte Auswahlwerte (aliases an der Auswahl) und alte Werte von Texten (valueAliases) gelten weiter;
 * jeder Fall gibt einen Hinweis (renderWarnings). Unbekanntes bleibt stehen, damit instantiate es meldet.
 * @param {import('./types.js').ComponentDef} def @param {Values} [values]
 * @returns {{ values: Values, notes: { key: string, message: string }[] }}
 */
export function normalizeValues(def, values = {}) {
	/** @type {Map<string, string>} */
	const renamed = new Map();
	for (const [key, p] of Object.entries(def.props))
		for (const old of p.aliases ?? []) renamed.set(old, key);
	/** @type {Values} */
	const out = {};
	/** @type {{ key: string, message: string }[]} */
	const notes = [];
	for (const [given, value] of Object.entries(values)) {
		let key = given;
		if (!(given in def.props) && renamed.has(given)) {
			key = /** @type {string} */ (renamed.get(given));
			if (key in values) {
				notes.push({
					key: given,
					message: `${def.slug}.${given} ist der alte Name von ${key}; es gilt ${key}.`
				});
				continue;
			}
			notes.push({ key: given, message: `${def.slug}.${given} heißt jetzt ${key}.` });
		}
		const p = def.props[key];
		let v = value;
		if (p?.type === 'enum' && !(String(v) in p.options)) {
			const hit = Object.entries(p.options).find(([, o]) => (o.aliases ?? []).includes(String(v)));
			if (hit) {
				notes.push({ key, message: `${def.slug}.${key}="${v}" heißt jetzt "${hit[0]}".` });
				v = hit[0];
			}
		} else if (p?.type === 'text' && p.legacyList && typeof v === 'string' && isLegacyList(v, p)) {
			// Alte Listen-Schreibweise („Kultur=feuilleton|Politik“) gleich als Array weitergeben.
			v = listEntries(v, { legacy: true, fields: (p.list ?? []).length > 1 });
			notes.push({
				key,
				message: `${def.slug}.${key} hat die alte Listen-Schreibweise: Einträge jetzt mit „;“ trennen, Felder mit „|“ (${(p.list ?? []).join('|')}; …), oder im Bauplan als Array.`
			});
		} else if (p?.type === 'text' && p.valueAliases && String(v) in p.valueAliases) {
			const now = p.valueAliases[String(v)];
			notes.push({ key, message: `${def.slug}.${key}="${v}" heißt jetzt "${now}".` });
			v = now;
		}
		out[key] = v;
	}
	return { values: out, notes };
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
	const v = { ...defaults(def), ...normalizeValues(def, values).values };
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
	values = normalizeValues(def, values).values;
	return Object.entries(values)
		.filter(([key]) => key in def.props && !onlyWithMet(def, key, values))
		.map(([key, value]) => ({ key, value, condition: conditionText(def.props[key], def) }));
}

/**
 * @param {import('./types.js').ComponentDef} def
 * @param {Values} [values]
 */
export function instantiate(def, values = {}) {
	values = normalizeValues(def, values).values;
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
			// Ein Array nur für Listen (Feld list); derive zerlegt es mit listEntries.
			if (Array.isArray(value)) {
				if (!p.list)
					throw new ZdsError(
						'ERR_INVALID_VALUE',
						`${def.name}.${key} ist ein Text, keine Liste: einen Text statt eines Arrays setzen.`
					);
				texts[key] = '';
				continue;
			}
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
