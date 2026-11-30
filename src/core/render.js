// @ts-check
// Markup eines Bausteins (render) mit eindeutigen IDs, dazu Stellen, Standardwerte, Warnungen und Variantenmatrix.
// Keine ganzen Seiten oder Baupläne — die stehen in templates.js und plan.js.
import { ZdsError } from './errors.js';
import {
	ignoredValues,
	instantiate,
	instantiateState,
	matrix,
	nest,
	normalizeValues,
	onlyWithMet
} from './instantiate.js';
import { COMPONENTS } from './registry.js';
import { entry } from './entry.js';

/**
 * Inhalt für einen Behälter: fertiges Markup oder ein Baustein, der hier gerendert wird.
 * @typedef {string | { slug: string, values?: Record<string, any>, children?: Children }} Child
 * @typedef {Child[] | Record<string, Child[]>} Children  Liste für die Stelle „Inhalt“, oder je Stelle eine Liste
 */

/**
 * @param {string} slug
 * @param {Record<string, string|number|boolean>} [values]
 * @param {{ state?: string, children?: Children }} [opts]  children: Inhalt für Behälter (page,
 *   section, grid, stack, carousel), damit niemand Markup von Hand ineinandersetzt
 */
export function render(slug, values = {}, { state, children } = {}) {
	const { def } = entry(slug);
	let html = state
		? instantiateState(def, state, values).replace(/ zds-force-\w+/g, '')
		: instantiate(def, values);
	const slots = Array.isArray(children) ? { Inhalt: children } : (children ?? {});
	// ids, die schon vergeben sind: Zwei Abschnitte oder Aufklapper derselben Art bekamen sonst dieselbe id
	// (Runde 22: abschnitt-1 zweimal), und Verweise wie aria-labelledby zeigten auf den falschen.
	const used = new Set(idsOf(html));
	for (const [slot, list] of Object.entries(slots)) {
		if (!Array.isArray(list) || !list.length) continue;
		if (!slotNames(html).includes(slot))
			throw new ZdsError(
				'ERR_NO_SLOT',
				`„${slug}“ hat keine Stelle „${slot}“.`,
				slotNames(html).length
					? `Stellen von ${slug}: ${slotNames(html).join(', ')}.`
					: `${slug} ist kein Behälter. Behälter sind page, section, grid, stack und carousel.`
			);
		html = nest(
			html,
			list.map((c) =>
				uniqueIds(
					typeof c === 'string' ? c : render(c.slug, c.values ?? {}, { children: c.children }),
					used
				)
			),
			slot
		);
	}
	return html;
}

/** Alle ids in einem Stück Markup. @param {string} html */
const idsOf = (html) => [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);

/** Attribute, die auf ids zeigen (eine oder mehrere, mit Leerzeichen getrennt). */
const ID_REFS =
	/(\s(?:id|for|aria-controls|aria-labelledby|aria-describedby|aria-owns|headers|list|form|popovertarget)=")([^"]*)(")/g;

/**
 * Doppelte ids in einem eingesetzten Stück umbenennen (abschnitt-1 → abschnitt-1-2) und alle Verweise
 * darauf im selben Stück mitziehen. Die neuen ids kommen in used.
 * @param {string} html @param {Set<string>} used
 */
function uniqueIds(html, used) {
	/** @type {Map<string, string>} */
	const renamed = new Map();
	for (const id of new Set(idsOf(html))) {
		if (!used.has(id)) {
			used.add(id);
			continue;
		}
		let n = 2;
		while (used.has(`${id}-${n}`)) n++;
		renamed.set(id, `${id}-${n}`);
		used.add(`${id}-${n}`);
	}
	if (!renamed.size) return html;
	return html
		.replace(ID_REFS, (_, head, list, tail) => {
			const ids = list.split(/\s+/).map((/** @type {string} */ t) => renamed.get(t) ?? t);
			return head + ids.join(' ') + tail;
		})
		.replace(/(\shref="#)([^"]+)(")/g, (m, head, id, tail) =>
			renamed.has(id) ? head + renamed.get(id) + tail : m
		);
}

/** Stellen für Inhalt, die im Markup noch leer sind (`<!-- Inhalt: … -->`). @param {string} html */
export const slotNames = (html) =>
	[...html.matchAll(/^[\t ]*<!-- ([A-ZÄÖÜ][\wäöüß]*):[^>]*-->$/gm)].map((m) => m[1]);

/**
 * Texte, die beim Rendern auf der Vorgabe geblieben sind (Beispieltexte, ids). Ein Agent, der nur
 * die Beschriftung setzt, liefert sonst „Zum Beispiel Hamburg“ in einem E-Mail-Feld aus.
 * @param {string} slug @param {Record<string, unknown>} [values]
 * @returns {{ key: string, value: string }[]}
 */
export function keptDefaults(slug, values = {}) {
	const { def } = entry(slug);
	values = normalizeValues(def, /** @type {any} */ (values)).values;
	// Nur, was im Markup steht: rank ohne layout=ranked oder frequency ohne Podcast-Serie zeigt es nicht.
	return Object.entries(def.props)
		.filter(
			([key, p]) =>
				p.type === 'text' &&
				!(key in values) &&
				String(p.default ?? '') !== '' &&
				onlyWithMet(def, key, /** @type {any} */ (values))
		)
		.map(([key, p]) => ({ key, value: String(p.default) }));
}

/**
 * Stehen gebliebene Vorgaben als eine Liste: key="value", … (für die Hinweise von CLI und MCP).
 * @param {{ key: string, value: string }[]} kept  aus keptDefaults
 */
export const keptDefaultsText = (kept) => kept.map((k) => `${k.key}="${k.value}"`).join(', ');

/**
 * Gesetzte Werte, die wegen ihrer Bedingung (onlyWith) nicht im Markup erscheinen, mit Hinweis.
 * Kein Abbruch: Der Wert ist gültig, wirkt aber erst mit der Bedingung (teaser.rank nur mit
 * layout=ranked). `zds render teaser --set rank=3` verschluckte ihn sonst still.
 * @param {string} slug @param {Record<string, unknown>} [values]
 * @param {Children} [children]  Inhalt wie bei render; eingesetzte Bausteine werden mitgeprüft
 * @returns {{ slug: string, kind?: 'renamed' | 'ignored', key: string, value: unknown, condition: string, message: string }[]}
 */
export function renderWarnings(slug, values = {}, children) {
	/** @type {{ slug: string, kind?: 'renamed' | 'ignored', key: string, value: unknown, condition: string, message: string }[]} */
	const out = [];
	const walk = (/** @type {any} */ item) => {
		if (!item || typeof item !== 'object') return;
		if (typeof item.slug === 'string' && COMPONENTS.has(item.slug)) {
			const { def } = entry(item.slug);
			// Alte Namen und Werte gelten weiter, mit Hinweis auf den heutigen (Gutachten V13).
			for (const n of normalizeValues(def, item.values ?? {}).notes)
				out.push({
					slug: item.slug,
					kind: 'renamed',
					key: n.key,
					value: item.values?.[n.key],
					condition: '',
					message: n.message
				});
			for (const w of ignoredValues(def, item.values ?? {}))
				out.push({
					slug: item.slug,
					kind: 'ignored',
					...w,
					message: `${item.slug}.${w.key}="${w.value}" erscheint nicht: wirkt nur mit ${w.condition}.`
				});
		}
		const kids = item.children;
		for (const list of Array.isArray(kids) ? [kids] : Object.values(kids ?? {}))
			if (Array.isArray(list)) list.forEach(walk);
	};
	entry(slug);
	walk({ slug, values, children });
	return out;
}

/**
 * Hinweise nach dem Rendern als Zeilen, nach Art getrennt: „Ohne Wirkung: …“ (Bedingung fehlt) und
 * „Alte Schreibweise: …“ (gilt weiter, heißt aber anders).
 * @param {{ kind?: string, message: string }[]} warnings
 * @returns {string[]}
 */
export function warningLines(warnings) {
	const renamed = warnings.filter((w) => w.kind === 'renamed');
	const ignored = warnings.filter((w) => w.kind !== 'renamed');
	return [
		...(ignored.length ? [`Ohne Wirkung: ${ignored.map((w) => w.message).join(' ')}`] : []),
		...(renamed.length ? [`Alte Schreibweise: ${renamed.map((w) => w.message).join(' ')}`] : [])
	];
}

/** @param {string} slug @param {object} [values] Werte für alle Zellen, etwa die Beschriftung */
export function variantMatrix(slug, values = {}) {
	return matrix(entry(slug).def, values);
}
