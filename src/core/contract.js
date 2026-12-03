// @ts-check
// Vertrag einer Vorlage (Vorlagenformat v2, Brief „ZDS als Grammatik“ 4.2): typisierte Stellen mit
// Rolle, erlaubten Bausteinen, Anzahl, festen Werten, Reihenfolge und Textregeln. Geprüft wird am
// Bauplan, bevor Markup entsteht: So bleibt eine Vorlage auch nach dem Umbauen durch einen Agenten
// das, was das Team festgelegt hat. Rollen kommen aus grammar.js.
import { ROLES } from './grammar.js';
import { eachPlanNode } from './plan.js';

/**
 * @typedef {object} SlotContract
 * @property {string} role  Rolle aus grammar.js (field, legal, primary-action …)
 * @property {string[]} slugs  Bausteine, die die Stelle nimmt
 * @property {number} [min]
 * @property {number} [max]
 * @property {number} [count]  genau so viele (statt min und max)
 * @property {Record<string, string | boolean | (string | boolean)[]>} [values]  feste oder erlaubte Werte
 *
 * @typedef {object} TemplateContract
 * @property {2} version
 * @property {'production' | 'exploration'} mode
 * @property {string} purpose
 * @property {Record<string, SlotContract>} slots
 * @property {string[]} order  Namen der Stellen in ihrer Reihenfolge
 * @property {Record<string, { maxLength?: number, rule?: string, example?: string }>} [texts]
 *   Schlüssel „stelle.eigenschaft“, etwa primary.label
 * @property {string[]} [states]
 * @property {Record<string, { label: string, note: string, slots?: boolean }>} [stateInfo]
 *   slots false: In diesem Zustand steht kein Formular (etwa success), die Stellen gelten nicht
 */

const LEGAL_WORDS = /datenschutz|\bagb\b|einwillig|nutzungsbedingung|widerruf|geschäftsbedingung/i;

/**
 * Rolle eines Bausteins im Bauplan, aus Slug und Werten. Nur Rollen, die sich so sicher bestimmen
 * lassen; alles andere hat keine (null) und bleibt vom Vertrag unberührt.
 * @param {{ slug: string, values?: Record<string, unknown> }} node
 */
export function roleOf(node) {
	const v = node.values ?? {};
	if (node.slug === 'button')
		return v.variant === 'primary' ? 'primary-action' : 'secondary-action';
	if (node.slug === 'text-button') return 'secondary-action';
	if (node.slug === 'checkbox')
		return String(v.linkText ?? '').trim() || LEGAL_WORDS.test(String(v.label ?? ''))
			? 'legal'
			: null;
	if (ROLES.field.slugs.includes(node.slug)) return 'field';
	return null;
}

/**
 * Bauplan gegen den Vertrag einer Vorlage prüfen. Befunde im Format der Plan-Prüfung, jede mit dem
 * nächsten Schritt.
 * @param {TemplateContract} contract @param {unknown} plan
 * @param {{ state?: string, template?: string }} [opts]
 * @returns {{ rule: string, level: 'error' | 'warn', line: number, message: string, suggestion: string }[]}
 */
export function checkContract(contract, plan, { state, template = 'Vorlage' } = {}) {
	if (state && contract.stateInfo?.[state]?.slots === false) return [];
	/** @type {{ role: string, slug: string, values: Record<string, unknown>, index: number }[]} */
	const seen = [];
	eachPlanNode(plan, (node) => {
		const role = roleOf(node);
		if (role) seen.push({ role, slug: node.slug, values: node.values ?? {}, index: seen.length });
	});
	/** @type {ReturnType<typeof checkContract>} */
	const out = [];
	const add = (
		/** @type {string} */ rule,
		/** @type {'error' | 'warn'} */ level,
		/** @type {string} */ message,
		/** @type {string} */ suggestion
	) => out.push({ rule, level, line: 1, message: `${template}: ${message}`, suggestion });

	/** @type {Map<string, typeof seen>} */
	const bySlot = new Map();
	const slotOfRole = new Map(Object.entries(contract.slots).map(([name, s]) => [s.role, name]));
	for (const item of seen) {
		const name = slotOfRole.get(item.role);
		if (name) bySlot.set(name, [...(bySlot.get(name) ?? []), item]);
	}
	for (const [name, slot] of Object.entries(contract.slots)) {
		const items = bySlot.get(name) ?? [];
		const min = slot.count ?? slot.min ?? 0;
		const max = slot.count ?? slot.max ?? Infinity;
		const range =
			slot.count !== undefined
				? `genau ${slot.count}`
				: `${min} bis ${max === Infinity ? 'beliebig viele' : max}`;
		if (items.length < min)
			add(
				'contract/slot-count',
				'error',
				`Stelle „${name}“ (${ROLES[slot.role]?.label ?? slot.role}) hat ${items.length}, verlangt sind ${range}.`,
				`${slot.slugs.join(' oder ')} ergänzen${slot.values ? ` mit ${valuesText(slot.values)}` : ''}.`
			);
		if (items.length > max)
			add(
				'contract/slot-count',
				'error',
				`Stelle „${name}“ (${ROLES[slot.role]?.label ?? slot.role}) hat ${items.length}, erlaubt sind ${range}.`,
				name === 'primary'
					? 'Eine Hauptaktion behalten, die andere als text-button oder button variant=default setzen.'
					: `Auf ${max} kürzen oder zusammenlegen; braucht die Aufgabe mehr, ist es eine andere Vorlage (zds_suggest).`
			);
		for (const item of items) {
			if (!slot.slugs.includes(item.slug))
				add(
					'contract/slot-slug',
					'error',
					`Stelle „${name}“ nimmt ${slot.slugs.join(', ')}, nicht ${item.slug}.`,
					`${item.slug} durch ${slot.slugs.join(' oder ')} ersetzen.`
				);
			for (const [key, want] of Object.entries(slot.values ?? {})) {
				const allowed = Array.isArray(want) ? want : [want];
				// Nicht gesetzt heißt Vorgabe des Bausteins: bei Auswahl „default“, bei Schaltern false.
				const raw = item.values[key];
				const got = raw ?? (typeof allowed[0] === 'boolean' ? false : 'default');
				if (!allowed.map(String).includes(String(got)))
					add(
						'contract/slot-value',
						'error',
						`Stelle „${name}“: ${item.slug}.${key} ist ${raw === undefined ? 'nicht gesetzt' : `„${raw}“`}, verlangt ist ${allowed.join(' oder ')}.`,
						`${key} auf ${allowed[0]} setzen.`
					);
			}
		}
	}
	// Reihenfolge: Jede Stelle endet, bevor die nächste aus order beginnt.
	let last = -1;
	let lastName = '';
	for (const name of contract.order) {
		const items = bySlot.get(name) ?? [];
		if (!items.length) continue;
		const first = Math.min(...items.map((i) => i.index));
		if (first < last)
			add(
				'contract/order',
				'error',
				`Stelle „${name}“ beginnt vor dem Ende von „${lastName}“; verlangt ist die Reihenfolge ${contract.order.join(' → ')}.`,
				`Die Bausteine von „${name}“ hinter die von „${lastName}“ setzen.`
			);
		last = Math.max(last, ...items.map((i) => i.index));
		lastName = name;
	}
	for (const [key, rule] of Object.entries(contract.texts ?? {})) {
		const [name, prop] = key.split('.');
		for (const item of bySlot.get(name) ?? []) {
			const text = String(item.values[prop] ?? '');
			// Platzhalter in eckigen Klammern sind noch kein Text.
			if (!text || /^\[.*\]$/.test(text)) continue;
			if (rule.maxLength && text.length > rule.maxLength)
				add(
					'contract/text-length',
					'warn',
					`${key} „${text}“ hat ${text.length} Zeichen, höchstens ${rule.maxLength}.`,
					`Kürzen${rule.rule ? ` nach der Regel „${rule.rule}“` : ''}${rule.example ? `, etwa „${rule.example}“` : ''}.`
				);
		}
	}
	return out;
}

/**
 * Regler, die aus dem Vertrag folgen: jede Stelle mit Spielraum zwischen min und max, dazu die Zustände.
 * Stellen mit fester Anzahl (count) bekommen keinen Regler.
 * @param {TemplateContract} contract
 */
export function contractKnobs(contract) {
	return {
		slots: Object.entries(contract.slots)
			.filter(([, s]) => s.count === undefined && (s.max ?? Infinity) > (s.min ?? 0))
			.map(([name, s]) => ({
				name,
				role: s.role,
				label: ROLES[s.role]?.label ?? s.role,
				min: s.min ?? 0,
				max: s.max ?? 12
			})),
		fixed: Object.entries(contract.slots)
			.filter(([, s]) => s.count !== undefined)
			.map(([name, s]) => ({ name, label: ROLES[s.role]?.label ?? s.role, count: s.count })),
		states: (contract.states ?? []).map((name) => ({
			name,
			label: contract.stateInfo?.[name]?.label ?? name
		}))
	};
}

/** @param {NonNullable<SlotContract['values']>} values */
const valuesText = (values) =>
	Object.entries(values)
		.map(([k, v]) => `${k}=${Array.isArray(v) ? v.join('|') : v}`)
		.join(', ');
