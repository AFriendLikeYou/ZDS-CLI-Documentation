// @ts-check
// Bauplan vor dem Rendern prüfen (checkPlan): Welcher Baustein darf in welche Stelle, welche Werte
// fehlen oder gelten nicht. Die Regeln stehen nirgends von Hand, sie entstehen aus den Definitionen
// (slot-rules.js). Idee aus Googles A2UI: Katalog mit erlaubten Kindern, Prüfung vor dem Rendern.
import { ZdsError, similar } from './errors.js';
import { valueFindings } from './grammar.js';
import { instantiate, normalizeValues } from './instantiate.js';
import { withPlaceholders } from './plan.js';
import { COMPONENTS } from './registry.js';
import { renderWarnings } from './render.js';
import { isFrame, reservedFor, slotRules, slotSwitch, slotsIn } from './slot-rules.js';

/**
 * Befund wie bei check (rule, level, line, message, suggestion), dazu Pfad und Slug im Plan.
 * @typedef {{ rule: string, level: 'error' | 'warn', line: number, path: string, slug: string,
 *   message: string, suggestion: string }} PlanFinding
 * @typedef {{ slug: string, slot: string }} Place
 */

/** Erster Satz einer Beschreibung. @param {string} text */
const firstSentence = (text) => String(text).split(/(?<=\.)\s/)[0];

/**
 * Eigenschaft des Behälters, die den Baustein schon abbildet (teaser.bookmark statt eines Bookmark
 * im Teaser): gleicher Name, ein Schalter mit dem Namen des Bausteins in der Beschreibung oder
 * gleicher Wortanfang (followLabel zu follow-button). Nur Schalter und Texte, keine Auswahl: Die
 * Beschreibung von teaser.layout nennt viele Bausteine, ersetzt aber keinen.
 * @param {string} parent @param {string} child
 * @returns {[string, import('./types.js').PropDef] | null}
 */
function propFor(parent, child) {
	const def = COMPONENTS.get(parent)?.def;
	if (!def) return null;
	const escape = (/** @type {string} */ s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	const name = COMPONENTS.get(child)?.def.name ?? child;
	// „Follow Button“ in der Beschreibung meint nicht Button: längere Namen vorher streichen.
	const longer = [...COMPONENTS.values()]
		.map((c) => c.def.name)
		.filter((n) => n !== name && n.toLowerCase().includes(name.toLowerCase()));
	const mentions = (/** @type {string} */ text) =>
		new RegExp(`\\b${escape(name)}\\b`, 'i').test(
			longer.reduce((t, n) => t.replace(new RegExp(escape(n), 'gi'), ''), text)
		);
	const camel = child.replace(/-(\w)/g, (_, c) => c.toUpperCase());
	const word = camel.replace(/[A-Z].*$/, '');
	const props = Object.entries(def.props).filter(([, p]) => p.type !== 'enum');
	return (
		props.find(([key]) => key === camel) ??
		props.find(([, p]) => p.type === 'boolean' && mentions(p.description)) ??
		props.find(([key]) => word.length > 3 && key.startsWith(word)) ??
		null
	);
}

/**
 * Feste Stellen der Seite, in die der Baustein gehört (footer → page › Fuß), aus reservedFor.
 * @param {string} slug
 */
const homesOf = (slug) => reservedFor(slug).map((r) => `${r.owner} › ${r.slot}`);

/** Liste der obersten Ebene in jeder angenommenen Form des Plans. @param {unknown} plan */
function topNodes(plan) {
	const p = /** @type {any} */ (plan);
	if (Array.isArray(p)) return p;
	if (p && typeof p === 'object') return Array.isArray(p.nodes) ? p.nodes : [p];
	if (typeof p === 'string') return [p];
	throw new ZdsError(
		'ERR_NO_INPUT',
		'Der Bauplan ist weder eine Liste von Bausteinen noch {"title": "…", "nodes": [ … ]}.',
		[{ name: 'zds template <name> --plan', reason: 'gültigen Plan holen' }]
	);
}

/**
 * Einen Bauplan vor dem Rendern prüfen. Je Baustein: unbekannter Slug, Kind in einer Stelle, die es
 * nicht gibt oder die es nicht nimmt (Regeln aus slot-rules.js), Seitengerüst nicht ganz oben,
 * ungültige oder unbekannte Werte (instantiate), Werte ohne Wirkung (renderWarnings) und fehlende
 * Inhalte: Texte mit Beispiel-Vorgabe, die eine Vorlage als Platzhalter setzen würde
 * (withPlaceholders) – sonst stünde „Anna Beispiel“ auf der Seite. Befunde im Format von check
 * (line 1), dazu der Pfad im Plan („page > Inhalt[2] > section > Inhalt[0] > teaser“).
 * @param {unknown} plan  Liste, einzelner Baustein oder `{ title, nodes }`
 * @returns {{ ok: boolean, findings: PlanFinding[] }}
 */
export function checkPlan(plan) {
	/** @type {PlanFinding[]} */
	const findings = [];
	/**
	 * @param {string} rule @param {'error'|'warn'} level @param {string} path @param {string} slug
	 * @param {string} message @param {string} suggestion
	 */
	const add = (rule, level, path, slug, message, suggestion) =>
		findings.push({ rule, level, line: 1, path, slug, message: `${path}: ${message}`, suggestion });

	/**
	 * Darf der Baustein in diese Stelle? Feste Stellen nehmen nur Genanntes; Kopf- und Fußbausteine
	 * der Seite gehören auch aus offenen Stellen heraus an ihren Platz.
	 * @param {import('./types.js').ComponentDef} def @param {string} path @param {Place} parent
	 */
	const placement = (def, path, parent) => {
		const at = `${parent.slug} › ${parent.slot}`;
		if (isFrame(def.slug)) {
			add(
				'plan/not-allowed-child',
				'error',
				path,
				def.slug,
				`${def.name} ist das Seitengerüst (mit <main>) und steht nur ganz oben im Plan, nicht in ${at}.`,
				`Die Bausteine aus ${def.slug} › Inhalt direkt hier einsetzen, ohne zweites ${def.slug}.`
			);
			return;
		}
		const rule = slotRules().get(parent.slug)?.get(parent.slot);
		if (rule && !rule.open && !rule.named.includes(def.slug)) {
			const homes = homesOf(def.slug);
			add(
				'plan/not-allowed-child',
				'warn',
				path,
				def.slug,
				`${at} nimmt ${rule.named.join(', ')}, nicht ${def.slug} (Stelle: „${rule.comment}“).`,
				homes.length
					? `${def.name} gehört in ${homes.join(' oder ')}.`
					: `${def.name} in eine offene Stelle setzen (etwa section › Inhalt); in ${at} nur ${rule.named.join(', ')}.`
			);
			return;
		}
		const reserved = homesOf(def.slug);
		if (rule?.open && reserved.length && !reserved.includes(at))
			add(
				'plan/not-allowed-child',
				'warn',
				path,
				def.slug,
				`${def.name} gehört in ${reserved.join(' oder ')}, nicht in ${at}.`,
				`In ${reserved.join(' oder ')} verschieben.`
			);
	};

	/**
	 * Kinder in einer Stelle, die es bei diesem Baustein (mit diesen Werten) nicht gibt. render bricht
	 * dort ab (ERR_NO_SLOT), deshalb Fehler.
	 * @param {import('./types.js').ComponentDef} def @param {string} slot @param {any[]} list
	 * @param {string} here @param {Map<string, string>} present @param {Place | null} parent
	 */
	const slotMissing = (def, slot, list, here, present, parent) => {
		const all = slotRules().get(def.slug) ?? new Map();
		list.forEach((child, i) => {
			const childSlug = typeof child === 'string' ? '' : String(child?.slug ?? '');
			const path = `${here} > ${slot}[${i}]${childSlug ? ` > ${childSlug}` : ''}`;
			const childName = COMPONENTS.get(childSlug)?.def.name ?? (childSlug || 'Markup');
			if (!all.size) {
				const prop = childSlug ? propFor(def.slug, childSlug) : null;
				const homes = childSlug ? homesOf(childSlug) : [];
				add(
					'plan/not-allowed-child',
					'error',
					path,
					childSlug,
					`${def.name} (${def.level}) ist kein Behälter und nimmt keine Kinder; ${childName} kann nicht in ${def.slug} stehen.`,
					prop
						? `${def.name} hat dafür die Eigenschaft ${prop[0]}: ${firstSentence(prop[1].description)} Das Kind weglassen und ${prop[0]} in values setzen.`
						: homes.length
							? `${childName} gehört in ${homes.join(' oder ')}.`
							: `${childName} neben ${def.slug} setzen${parent ? ` (in ${parent.slug} › ${parent.slot})` : ''}, nicht hinein.`
				);
				return;
			}
			const now = [...present.keys()].join(', ') || 'keine';
			const needs = all.has(slot) ? slotSwitch(def.slug, slot) : '';
			add(
				'plan/no-slot',
				'error',
				path,
				childSlug,
				all.has(slot)
					? `${def.slug} zeigt die Stelle „${slot}“ nur mit ${needs || 'anderen Werten'}.`
					: `${def.slug} hat keine Stelle „${slot}“.`,
				all.has(slot)
					? `${needs ? `${needs} in values setzen` : `Werte ändern (zds_component ${def.slug})`} oder eine dieser Stellen nehmen: ${now}.`
					: `Stellen von ${def.slug}: ${now}${[...all.keys()].some((s) => !present.has(s)) ? ` (mit anderen Werten auch ${[...all.keys()].filter((s) => !present.has(s)).join(', ')})` : ''}.`
			);
		});
	};

	/** @param {any} node @param {string} path @param {Place | null} parent */
	const visit = (node, path, parent) => {
		if (typeof node === 'string') return;
		if (!node || typeof node !== 'object' || typeof node.slug !== 'string') {
			add(
				'plan/invalid-node',
				'error',
				path || 'Plan',
				'',
				'Eintrag ist weder ein Baustein ({ slug, values, children }) noch rohes Markup.',
				'Jeder Eintrag braucht einen slug, etwa { "slug": "teaser", "values": { … } }.'
			);
			return;
		}
		const { slug } = node;
		const here = path ? `${path} > ${slug}` : slug;
		const def = COMPONENTS.get(slug)?.def;
		if (!def) {
			const near = similar(slug, [...COMPONENTS.keys()]).map((s) => s.name);
			add(
				'plan/unknown-component',
				'error',
				here,
				slug,
				`Keine Komponente „${slug}“.`,
				near.length
					? `Gemeint ist vermutlich ${near.join(' oder ')}.`
					: 'Bausteine nachschlagen mit zds_search oder zds_component.'
			);
			return;
		}
		if (parent) placement(def, here, parent);

		const values = node.values && typeof node.values === 'object' ? node.values : {};
		let html = '';
		try {
			html = instantiate(def, values);
		} catch (e) {
			const err = /** @type {any} */ (e);
			add(
				err?.code === 'ERR_UNKNOWN_PROP' ? 'plan/unknown-value' : 'plan/invalid-value',
				'error',
				here,
				slug,
				String(err?.message ?? e),
				err?.suggestions?.length
					? `Gemeint ist vermutlich ${err.suggestions.map((/** @type {any} */ s) => s.name).join(' oder ')}.`
					: `Erlaubte Werte: allowed im Plan (zds_template mit plan) oder zds_component ${slug} mit detail props.`
			);
		}
		// Abhängigkeiten zwischen Eigenschaften (required ⇒ errorText, linkText ⇒ href), grammar.js.
		for (const f of valueFindings(slug, values))
			add(f.rule, f.level, here, slug, f.message, f.suggestion);
		if (html) {
			for (const w of renderWarnings(slug, values))
				add(
					'plan/ignored-value',
					'warn',
					here,
					slug,
					w.message,
					w.kind === 'renamed'
						? 'Den heutigen Namen verwenden.'
						: `Entweder ${w.condition} setzen oder ${w.key} weglassen.`
				);
			const given = normalizeValues(def, values).values;
			const missing = Object.keys(withPlaceholders(slug, given)).filter((key) => !(key in given));
			if (missing.length)
				add(
					'plan/missing-value',
					'warn',
					here,
					slug,
					`Ohne ${missing.join(', ')} zeigt ${def.name} Beispielinhalt der Vorgabe (${missing
						.slice(0, 2)
						.map((k) => `${k}: „${String(def.props[k].default).slice(0, 40)}“`)
						.join(', ')}${missing.length > 2 ? ', …' : ''}).`,
					missing.length === 1
						? `${missing[0]} in values setzen: ${firstSentence(def.props[missing[0]].description)}`
						: `In values setzen: ${missing.join(', ')} (für eine Skizze genügen Platzhalter wie „[Titel]“; Bedeutung: zds_component ${slug} mit detail props).`
				);
		}

		const kids = node.children;
		if (kids === undefined || kids === null) return;
		if (typeof kids !== 'object') {
			add(
				'plan/invalid-node',
				'error',
				here,
				slug,
				'children ist weder eine Liste noch ein Objekt Stelle → Liste.',
				'children als Liste (Stelle Inhalt) oder als { "Inhalt": [ … ] } schreiben.'
			);
			return;
		}
		const present = html ? slotsIn(html) : (slotRules().get(slug) ?? new Map());
		for (const [slot, list] of Object.entries(Array.isArray(kids) ? { Inhalt: kids } : kids)) {
			if (!Array.isArray(list) || !list.length) continue;
			if (!present.has(slot)) slotMissing(def, slot, list, here, present, parent);
			else list.forEach((child, i) => visit(child, `${here} > ${slot}[${i}]`, { slug, slot }));
		}
	};

	const top = topNodes(plan);
	top.forEach((node, i) => visit(node, top.length > 1 ? `[${i}]` : '', null));
	return { ok: !findings.some((f) => f.level === 'error'), findings };
}

/**
 * Kopie des Plans ohne das, woran render abbräche: unbekannte Bausteine, ungültige Werte, Kinder in
 * Stellen, die es nicht gibt, ein Seitengerüst tiefer im Plan. Für die Vorschau, die trotz Befunden
 * aus checkPlan zeigt, was geht.
 * @param {unknown} plan @returns {unknown[]}
 */
export function renderablePlan(plan) {
	/** @param {any} node @param {boolean} nested @returns {any} */
	const clean = (node, nested) => {
		if (typeof node === 'string') return node;
		const def = COMPONENTS.get(node?.slug)?.def;
		if (!def || (nested && isFrame(node.slug))) return null;
		const values = node.values && typeof node.values === 'object' ? node.values : {};
		let html;
		try {
			html = instantiate(def, values);
		} catch {
			return null;
		}
		const kids = node.children;
		if (!kids || typeof kids !== 'object') return { slug: node.slug, values };
		const present = slotsIn(html);
		/** @type {Record<string, any[]>} */
		const children = {};
		for (const [slot, list] of Object.entries(Array.isArray(kids) ? { Inhalt: kids } : kids))
			if (present.has(slot) && Array.isArray(list))
				children[slot] = list.map((c) => clean(c, true)).filter((c) => c !== null);
		return { slug: node.slug, values, children };
	};
	return topNodes(plan)
		.map((/** @type {any} */ n) => clean(n, false))
		.filter((/** @type {any} */ n) => n !== null);
}
