// @ts-check
// Welcher Baustein in welche Stelle eines Behälters darf. Nicht von Hand gepflegt: Die Regeln
// entstehen aus den Stellen-Kommentaren der Definitionen (`<!-- Inhalt: … -->` in `<slug>.def.js`)
// und der Ebene (level). Genutzt von checkPlan (plan-check.js), der Legende im Bauplan und --props.
import { instantiate } from './instantiate.js';
import { COMPONENTS } from './registry.js';

/**
 * @typedef {{ comment: string, named: string[], open: boolean }} SlotRule
 *   comment: Text der Stelle, named: dort genannte Bausteine, open: jeder Baustein darf hinein
 */

/** Stellen im Markup: `<!-- Inhalt: Bausteine aus zds render … -->`. */
const SLOT_COMMENT = /<!-- ([A-ZÄÖÜ][\wäöüß]*): ([^>]*?) -->/g;

/** Wörter in der Stelle, die die genannten Bausteine nur als Beispiel ausweisen. */
const OPEN_WORDS = /\betwa\b|\bBausteine?\b/;

/**
 * Stellen eines Markups mit ihrem Kommentar.
 * @param {string} html @returns {Map<string, string>}
 */
export function slotsIn(html) {
	/** @type {Map<string, string>} */
	const out = new Map();
	for (const m of html.matchAll(SLOT_COMMENT)) if (!out.has(m[1])) out.set(m[1], m[2]);
	return out;
}

/**
 * Regel einer Stelle, abgeleitet aus ihrem Kommentar:
 * - Genannt sind die Bausteine, die der Kommentar mit „zds render <slug>“ aufführt.
 * - Offen (jeder Baustein darf hinein) ist die Stelle, wenn sie keinen Baustein nennt, wenn sie
 *   ihn nur als Beispiel nennt („etwa“, „Bausteine aus zds render“) oder wenn sie die Stelle „Inhalt“
 *   eines Layouts ist (Ebene layout: „ordnet an, zeigt selbst nichts“; page › Inhalt nennt nur
 *   Abschnitt und Artikel, auf zeit.de stehen dort aber auch Seitenköpfe und Listen).
 * - Sonst nimmt sie nur die genannten Bausteine (page › Kopf: Skip Link und Seitenkopf, news-list:
 *   News Teaser, ranking-accordion: Teaser). Rohes Markup prüft die Regel nie.
 * @param {import('./types.js').ComponentDef} def @param {string} slot @param {string} comment
 * @returns {SlotRule}
 */
function slotRule(def, slot, comment) {
	const named = [
		...new Set(
			[...comment.matchAll(/zds render ([a-z][\w-]*)/g)]
				.map((m) => m[1])
				.filter((s) => COMPONENTS.has(s))
		)
	];
	const open =
		!named.length || OPEN_WORDS.test(comment) || (def.level === 'layout' && slot === 'Inhalt');
	return { comment, named, open };
}

/** @type {Map<string, Map<string, SlotRule>> | null} */
let cache = null;

/**
 * Alle Stellen je Baustein, die irgendeine Einstellung zeigt: aus der Vorlage, aus den Bausteinen der
 * Eigenschaften (section › Aktion nur mit headed) und aus dem Markup mit Vorgaben (berechnete Stellen
 * wie ranking-accordion › Rangliste1 … 4). Bausteine ohne Stellen sind keine Behälter und nehmen keine
 * Kinder (Atome nach levels.js ohnehin nicht).
 * @returns {Map<string, Map<string, SlotRule>>}
 */
export function slotRules() {
	if (cache) return cache;
	cache = new Map();
	for (const { def } of COMPONENTS.values()) {
		let html = `${def.template}\n${JSON.stringify(def.props).replace(/\\[nt]/g, ' ')}`;
		try {
			html += `\n${instantiate(def, {})}`;
		} catch {
			// Vorgaben ohne gültiges Markup: dann nur aus Vorlage und Eigenschaften
		}
		/** @type {Map<string, SlotRule>} */
		const rules = new Map();
		for (const [slot, comment] of slotsIn(html))
			if (!slot.includes('{')) rules.set(slot, slotRule(def, slot, comment));
		cache.set(def.slug, rules);
	}
	return cache;
}

/**
 * Einstellung, die eine Stelle erst zeigt (section › Aktion mit headed=true, page-header › Navigation
 * mit withNavigation=true), oder leer, wenn die Stelle immer da ist.
 * @param {string} slug @param {string} slot
 */
export function slotSwitch(slug, slot) {
	const def = COMPONENTS.get(slug)?.def;
	if (!def) return '';
	const marker = `<!-- ${slot}:`;
	for (const [key, p] of Object.entries(def.props)) {
		if (p.type === 'boolean' && JSON.stringify(p.vars ?? {}).includes(marker)) {
			const [off] =
				Object.values(p.vars ?? {}).find((v) => JSON.stringify(v).includes(marker)) ?? [];
			return `${key}=${String(off).includes(marker) ? 'false' : 'true'}`;
		}
		if (p.type === 'enum') {
			const hits = Object.entries(p.options)
				.filter(([, o]) => JSON.stringify(o.vars ?? {}).includes(marker))
				.map(([o]) => o);
			if (hits.length) return `${key}=${hits.join('|')}`;
		}
	}
	return '';
}

/** Seitengerüst: der Baustein mit `<main>`; er steht nur ganz oben im Plan. @param {string} slug */
export const isFrame = (slug) => /<main\b/.test(COMPONENTS.get(slug)?.def.template ?? '');

/**
 * Bausteine, die nur in eine feste Stelle eines Layouts gehören (Kopf und Fuß der Seite: header,
 * footer, breadcrumbs) und deshalb auch in offenen Stellen gemeldet werden. Atome sind ausgenommen:
 * text-button steht in den Themen eines Abschnitts, aber auch frei in Stapeln.
 * @param {string} slug @returns {{ owner: string, slot: string }[]}
 */
export function reservedFor(slug) {
	if (COMPONENTS.get(slug)?.def.level === 'atom') return [];
	return [...slotRules()].flatMap(([owner, rules]) =>
		COMPONENTS.get(owner)?.def.level !== 'layout'
			? []
			: [...rules]
					.filter(([, r]) => !r.open && r.named.includes(slug))
					.map(([slot]) => ({ owner, slot }))
	);
}

/**
 * Erlaubte Kinder eines Bausteins in einer Zeile: „Kopf: skip-link|header, Inhalt: alle“; leer bei
 * Bausteinen ohne Stellen, mit fixedOnly auch bei Behältern, die alles nehmen (grid, stack).
 * @param {string} slug @param {{ fixedOnly?: boolean }} [opts]
 */
export function childrenText(slug, { fixedOnly = false } = {}) {
	const rules = slotRules().get(slug);
	if (!rules?.size || (fixedOnly && [...rules.values()].every((r) => r.open))) return '';
	return [...rules]
		.map(([slot, r]) => `${slot}: ${r.open ? 'alle' : r.named.join('|')}`)
		.join(', ');
}
