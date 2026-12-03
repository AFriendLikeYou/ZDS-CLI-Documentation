// @ts-check
// Baupläne: templatePlan, renderPlan, Legende, Titel, Wiederholen und Platzhalter, Warnungen zum Plan.
// Keine Seitenplanung aus einer Idee (build.js) und keine Vorlagen-Auskunft (templates.js).
import { ZdsError, similar } from './errors.js';
import { conditionText, onlyWithMet } from './instantiate.js';
import { COMPONENTS, TEMPLATES } from './registry.js';
import { render, renderWarnings } from './render.js';
import { childrenText } from './slot-rules.js';

/**
 * Anzahl gleicher Bausteine in einem Bauplan ändern: In der ersten Liste, die den Baustein mehrfach
 * enthält, werden Einträge am Ende gestrichen oder kopiert, bis es `count` sind. Ziel wählbar:
 * `teaser@2` meint die zweite solche Liste, `teaser@all` alle. Kopiert wird im Muster der Liste:
 * Wechseln sich Formen ab (Themenseite: zwei Standard, ein breiter), setzt die Kopie den Wechsel fort,
 * sonst wird der letzte Eintrag kopiert. Zahlen in den Platzhaltern der Kopien zählen weiter
 * („[Titel 5]“ → „[Titel 6]“).
 * @param {any} plan @param {string} target  Slug, wahlweise mit `@<n>` oder `@all`
 * @param {number} count
 * @returns {boolean}  ob eine Liste gefunden und angepasst wurde
 */
export function repeatInPlan(plan, target, count) {
	const [slug, which = '1'] = String(target).split('@');
	const lists = /** @type {any[][]} */ ([]);
	const walk = (/** @type {any} */ node) => {
		if (!node || typeof node !== 'object') return;
		if (Array.isArray(node)) {
			lists.push(node);
			node.forEach(walk);
			return;
		}
		for (const list of Object.values(node.children ?? {})) walk(list);
		if (Array.isArray(node.nodes)) walk(node.nodes);
	};
	walk(plan);
	const matching = lists.filter((l) => l.filter((n) => n?.slug === slug).length >= 2);
	const chosen = which === 'all' ? matching : [matching[Number(which) - 1]];
	if (!chosen.length || chosen.some((l) => !l) || !(count >= 1)) return false;
	for (const list of chosen) resizeList(list, slug, count);
	return true;
}

/** Letzte Zahl in einem Platzhalter „[…]“: Gruppe 1 davor, Gruppe 2 die Zahl. */
const LAST_NUMBER = /(\[[^\]"]*?)(\d+)(?=[^\]\d"]*\])/g;

/** Form eines Eintrags ohne Platzhalter-Zahlen: „[Titel 3]“ und „[Titel 4]“ gelten als gleich. */
const entryShape = (/** @type {any} */ node) =>
	JSON.stringify(node).replace(/(\[[^\]"]*?)\d+(?:\.\d+)?/g, '$1#');

/**
 * Eine Liste auf `count` Einträge eines Slugs bringen (siehe repeatInPlan).
 * @param {any[]} list @param {string} slug @param {number} count
 */
function resizeList(list, slug, count) {
	const at = () => list.map((n, i) => (n?.slug === slug ? i : -1)).filter((i) => i >= 0);
	// Kürzeste Periode der Formen: 1 bei gleichen Einträgen, 3 bei „Standard, Standard, Breit“.
	const shapes = at().map((i) => entryShape(list[i]));
	const period =
		[...Array(shapes.length).keys()]
			.map((p) => p + 1)
			.find((p) => p < shapes.length && shapes.every((s, i) => i < p || s === shapes[i - p])) ?? 1;
	while (at().length > count) list.splice(/** @type {number} */ (at().pop()), 1);
	while (at().length < count) {
		const positions = at();
		const length = positions.length;
		// Vorbild ist der Eintrag eine Periode zurück; seine Zahlen rücken um die Periode weiter.
		const source = list[positions[Math.max(0, length - period)]];
		const last = list[positions[length - 1]];
		// Gezählt wird die letzte Zahl in einem Platzhalter („[Titel von Video 2.5 …]“ → 5). Beim letzten
		// Eintrag ist sie meist seine Position, bei „[Name 6]“ als viertem Eintrag versetzt; die des
		// Vorbilds liegt eine Periode darunter.
		const numbers = [...JSON.stringify(last).matchAll(LAST_NUMBER)].map((m) => Number(m[2]));
		const lastNumber = numbers.includes(length) ? length : Math.max(length, ...numbers);
		const from = lastNumber - Math.min(period, length) + 1;
		const copy = JSON.parse(
			JSON.stringify(source).replace(LAST_NUMBER, (m, head, n) =>
				Number(n) === from ? `${head}${lastNumber + 1}` : m
			)
		);
		list.splice(positions[length - 1] + 1, 0, copy);
	}
}

/**
 * Dasselbe für einen ganzen Bauplan (Gegenstück zu renderPlan).
 * @param {unknown} plan
 */
export function planWarnings(plan) {
	return planNodes(plan).flatMap((item) =>
		typeof item === 'string' || !COMPONENTS.has(item?.slug)
			? []
			: renderWarnings(item.slug, item.values ?? {}, item.children)
	);
}

/**
 * Listen-Eigenschaften eines neu eingesetzten Bausteins mit Platzhaltern in der richtigen Form füllen
 * ([["[Spitzmarke 1]", "[Titel 1]", "/adresse-1"], …]): Das Format steht sonst nur in allowed, und in
 * Runde 9 brauchte es dafür doch wieder einen Nachschlage-Aufruf.
 * @param {string} slug @param {Record<string, unknown>} values @param {number} [count]
 */
export function withListPlaceholders(slug, values, count = 3) {
	const def = COMPONENTS.get(slug)?.def;
	if (!def) return values;
	const out = { ...values };
	for (const [key, p] of Object.entries(def.props)) {
		const fields = /** @type {any} */ (p).list;
		if (
			!Array.isArray(fields) ||
			!fields.length ||
			!onlyWithMet(def, key, /** @type {any} */ (out))
		)
			continue;
		// Eine gefüllte Liste der Vorlage bleibt; ersetzt wird nur die Vorgabe des Bausteins.
		if (
			key in out &&
			!(typeof out[key] === 'string' && out[key] === /** @type {any} */ (p).default)
		)
			continue;
		const cell = (/** @type {string} */ f, /** @type {number} */ i) =>
			/adresse|href|url|ziel/i.test(f)
				? `/adresse-${i}`
				: /^wert$/i.test(f)
					? `wert-${i}`
					: `[${f} ${i}]`;
		out[key] = Array.from({ length: Math.max(2, Math.min(count, 8)) }, (_, i) =>
			fields.length === 1 ? cell(fields[0], i + 1) : fields.map((f) => cell(f, i + 1))
		);
	}
	return out;
}

/**
 * @typedef {{ slug: string, values: Record<string, unknown>, children?: Record<string, PlanItem[]> }} PlanNode
 * @typedef {PlanNode | string} PlanItem  Baustein oder rohes Markup der Vorlage (Hülle, Skript)
 */

/**
 * Bauplan einer Vorlage: dieselbe Vorlage als Baum aus Bausteinen mit Werten, statt als HTML. Ein Agent
 * ändert darin Texte und Werte und baut die Seite mit render (bei Seiten mit document: true). Messung
 * 29.11.: Ressortseite 277 statt 8.103 Tokens (HTML) oder 18.520 (Dokument), gleiches Ergebnis.
 *
 * Der Plan entsteht aus build() der Vorlage selbst: render, nest und block zeichnen auf, statt Markup zu
 * erzeugen. So kann er nicht von der Vorlage abweichen. Rohes Markup zwischen den Bausteinen bleibt als
 * Text im Plan stehen.
 * @param {string} name
 * @param {{ state?: string, knobs?: Record<string, number> }} [opts]  state: Zustand einer Vorlage mit
 *   Vertrag (contract.states); knobs: Anzahl je Stelle innerhalb von min und max (contractKnobs)
 * @returns {PlanItem[]}
 */
export function templatePlan(name, { state, knobs } = {}) {
	return recordPlan(name, state, knobs);
}

/**
 * Reglerwerte einer Vorlage auf ihren Vertrag begrenzen: je Stelle eine Zahl zwischen min und max,
 * Unbekanntes fällt weg. So kann kein Regler den Vertrag brechen.
 * @param {import('./types.js').TemplateDef} t @param {Record<string, unknown>} [knobs]
 * @returns {Record<string, number>}
 */
export function templateKnobs(t, knobs = {}) {
	/** @type {Record<string, number>} */
	const out = {};
	for (const [name, slot] of Object.entries(t.contract?.slots ?? {})) {
		const value = Number(knobs?.[name]);
		if (slot.count !== undefined || !Number.isFinite(value)) continue;
		out[name] = Math.min(slot.max ?? value, Math.max(slot.min ?? 0, Math.round(value)));
	}
	return out;
}

/**
 * Zustand einer Vorlage prüfen: ohne Angabe der erste aus dem Vertrag (oder keiner), ein unbekannter
 * ist ein Fehler mit den gültigen Namen.
 * @param {import('./types.js').TemplateDef} t @param {string | undefined} state
 */
export function templateState(t, state) {
	const states = t.contract?.states ?? [];
	if (state === undefined || state === null || state === '') return states[0];
	if (!states.includes(state))
		throw new ZdsError(
			'ERR_INVALID_VALUE',
			states.length
				? `Vorlage „${t.name}“ hat keinen Zustand „${state}“.`
				: `Vorlage „${t.name}“ hat keine Zustände.`,
			states.map((name) => ({
				name,
				reason: t.contract?.stateInfo?.[name]?.note ?? 'Zustand der Vorlage'
			}))
		);
	return state;
}

/**
 * @param {string} name @param {string} [state] @param {Record<string, number>} [knobs]
 * @returns {PlanItem[]}
 */
function recordPlan(name, state, knobs) {
	const t = TEMPLATES.get(String(name ?? ''));
	if (!t)
		throw new ZdsError(
			'ERR_UNKNOWN_TEMPLATE',
			`Kein Template „${name}“.`,
			similar(String(name ?? ''), [...TEMPLATES.keys()])
		);
	/** @type {PlanNode[]} */
	const nodes = [];
	const mark = (/** @type {number} */ i) => `\u0000${i}\u0000`;
	/** Text mit Marken in Teile zerlegen: Marken werden Knoten, der Rest bleibt rohes Markup. */
	const items = (/** @type {string} */ text) =>
		String(text)
			.split(/(\u0000\d+\u0000)/)
			.map((part) => {
				const m = /^\u0000(\d+)\u0000$/.exec(part);
				return m ? nodes[Number(m[1])] : part.trim();
			})
			.filter((part) => part !== '');
	const recorder = {
		render: (/** @type {string} */ slug, /** @type {Record<string, unknown>} */ values) => {
			nodes.push({ slug, values: withPlaceholders(slug, values ?? {}) });
			return mark(nodes.length - 1);
		},
		nest: (
			/** @type {string} */ outer,
			/** @type {string | string[]} */ inner,
			/** @type {string} */ slot = 'Inhalt'
		) => {
			const m = /^\u0000(\d+)\u0000$/.exec(String(outer).trim());
			if (!m) throw new ZdsError('ERR_INTERNAL', `Bauplan „${name}“: Behälter ist kein Baustein.`);
			const node = nodes[Number(m[1])];
			node.children ??= {};
			for (const part of Array.isArray(inner) ? inner : [inner])
				(node.children[slot] ??= []).push(...items(part));
			return outer;
		},
		block: (/** @type {string} */ other) => {
			const b = TEMPLATES.get(other);
			if (!b) throw new ZdsError('ERR_UNKNOWN_TEMPLATE', `Kein Template „${other}“.`);
			return b.build(recorder);
		}
	};
	return items(
		t.build(recorder, { state: templateState(t, state), knobs: templateKnobs(t, knobs) })
	);
}

/**
 * Einen Bauplan (oder einen Teil davon) zu Markup machen; das Gegenstück zu templatePlan. Neben der
 * Liste gilt auch `{ "title": "…", "nodes": [ … ] }`: So behält ein neu gebauter Plan seinen
 * Seitentitel (render --document liest ihn mit planTitle).
 * @param {PlanItem[] | PlanItem | { title?: string, nodes: PlanItem[] }} plan
 */
export const renderPlan = (plan) =>
	planNodes(plan)
		.map((item) =>
			typeof item === 'string'
				? item
				: render(item.slug, item.values ?? {}, { children: item.children })
		)
		.join('\n');

/**
 * Erlaubte Werte je Baustein eines Plans, knapp: Auswahl mit allen Werten (Vorgabe mit *), Schalter,
 * Texte mit Namen, bei Behältern mit festen Stellen die erlaubten Kinder (slot-rules.js). Steht mit
 * im Plan (`{ "allowed": …, "nodes": … }`), damit niemand je Baustein einzeln nachschlagen muss: In
 * den Runden 7 und 8 waren 5 bis 9 von 16 bis 26 Aufrufen solche Nachschlage-Aufrufe
 * (`component <slug> --props`).
 * @param {unknown} plan
 * @returns {Record<string, string>}
 */
export function planLegend(plan) {
	/** @type {Set<string>} */
	const slugs = new Set();
	eachPlanNode(plan, (n) => {
		if (n.slug) slugs.add(n.slug);
	});
	/** @type {Record<string, string>} */
	const out = {};
	for (const slug of slugs) {
		const def = COMPONENTS.get(slug)?.def;
		if (!def) continue;
		const parts = Object.entries(def.props).map(([key, p]) => {
			const prop = /** @type {any} */ (p);
			const only = conditionText(prop, def);
			const tail = only ? ` (nur mit ${only})` : '';
			if (prop.type === 'enum')
				return `${key}: ${Object.keys(prop.options)
					.map((o) => (o === prop.default ? `${o}*` : o))
					.join('|')}${tail}`;
			if (prop.type === 'boolean')
				return `${key}: ${prop.default ? 'true*|false' : 'true|false*'}${tail}`;
			if (prop.list) return `${key}: [[${prop.list.join(', ')}], …]${tail}`;
			return `${key}${tail}`;
		});
		// Behälter mit festen Stellen nennen ihre erlaubten Kinder (page › Kopf nur skip-link|header).
		const children = childrenText(slug, { fixedOnly: true });
		if (children) parts.push(`children: ${children}`);
		if (parts.length) out[slug] = parts.join('; ');
	}
	return out;
}

/**
 * Bausteine eines Bauplans in jeder angenommenen Form: Liste, einzelner Baustein oder Objekt mit
 * `nodes` (und `title`).
 * @param {unknown} plan @returns {PlanItem[]}
 */
function planNodes(plan) {
	if (Array.isArray(plan)) return plan;
	const p = /** @type {any} */ (plan);
	if (p && typeof p === 'object' && Array.isArray(p.nodes)) return p.nodes;
	if (typeof p === 'string' || typeof p?.slug === 'string') return [p];
	throw new ZdsError(
		'ERR_NO_INPUT',
		'Der Bauplan ist weder eine Liste von Bausteinen noch {"title": "…", "nodes": [ … ]}.',
		[{ name: 'zds template <name> --plan', reason: 'gültigen Plan holen' }]
	);
}

/**
 * Bauplan mit Legende, wie CLI und MCP ihn ausgeben: `{ allowed, nodes }`, mit `title`, wenn der Plan
 * einen hat. So muss niemand je Baustein die erlaubten Werte einzeln nachschlagen.
 * @param {unknown} plan
 * @returns {{ title?: string, allowed: Record<string, string>, nodes: PlanItem[] }}
 */
export function planWithLegend(plan) {
	const nodes = planNodes(plan);
	const title = /** @type {any} */ (plan)?.title;
	return {
		...(!Array.isArray(plan) && title !== undefined ? { title } : {}),
		allowed: planLegend(nodes),
		nodes
	};
}

/**
 * Einen Block-Plan in einen Seiten-Plan setzen: in den Inhalt der Seite (page → Inhalt; ohne page in die
 * oberste Liste), ans Ende oder an eine genannte Stelle. Die Stelle nennt einen Baustein der obersten
 * Ebene: seinen Slug („filter-chips“), den Titel eines Abschnitts („Meistgelesen“) oder seine Nummer
 * (1 = erster). Steht der Slug oder Titel nur tiefer (ein pager in einem Abschnitt), kommt der Block dort daneben. Der Seiten-Plan wird nicht verändert; zurück kommt der neue Plan mit erlaubten Werten.
 * @param {unknown} pagePlan  Plan der Seite (Liste oder { title, nodes })
 * @param {unknown} blockPlan  Plan des Blocks oder einzelner Bausteine
 * @param {{ after?: string | number, before?: string | number }} [place]
 * @returns {{ plan: ReturnType<typeof planWithLegend>, at: number, count: number, where: string }}
 */
export function insertIntoPlan(pagePlan, blockPlan, { after, before } = {}) {
	const page = structuredClone(planWithLegend(pagePlan));
	const added = structuredClone(planNodes(blockPlan));
	const host = /** @type {any} */ (
		page.nodes.find((n) => typeof n !== 'string' && n.slug === 'page')
	);
	if (host) host.children = { ...host.children, Inhalt: host.children?.Inhalt ?? [] };
	/** @type {any[]} */
	const top = host ? host.children.Inhalt : page.nodes;
	const target = after ?? before;
	let list = top;
	let at = top.length;
	if (target !== undefined && target !== '') {
		const text = String(target).trim();
		const same = (/** @type {unknown} */ v) =>
			String(v ?? '')
				.trim()
				.toLowerCase() === text.toLowerCase();
		const named = (/** @type {any} */ n) =>
			typeof n !== 'string' && (same(n.slug) || same(n.values?.title));
		/** Erste Liste, die den Baustein enthält: erst die oberste Ebene, dann die Kinder der Reihe nach. */
		const find = (/** @type {any[]} */ nodes) => {
			const index = nodes.findIndex(named);
			if (index >= 0) return { list: nodes, index };
			for (const n of nodes)
				for (const kids of Object.values((typeof n === 'string' ? null : n.children) ?? {})) {
					const hit = find(/** @type {any[]} */ (kids));
					if (hit) return hit;
				}
			return null;
		};
		const number = /^\d+$/.test(text) ? Number(text) - 1 : -1;
		const found = number >= 0 && number < top.length ? { list: top, index: number } : find(top);
		if (!found)
			throw new ZdsError(
				'ERR_INVALID_VALUE',
				`Stelle „${text}“ steht nicht im Plan.`,
				top.slice(0, 12).map((n, k) => ({
					name: typeof n === 'string' ? String(k + 1) : String(n.values?.title ?? n.slug),
					reason: `${k + 1}. im Inhalt${typeof n === 'string' ? ' (rohes Markup, nur über die Nummer)' : `: ${n.slug}`}`
				}))
			);
		list = found.list;
		at = after !== undefined ? found.index + 1 : found.index;
	}
	list.splice(at, 0, ...added);
	const side = after !== undefined ? 'hinter' : 'vor';
	const where =
		target !== undefined && target !== ''
			? `${side} „${String(target).trim()}“`
			: 'am Ende des Inhalts';
	return {
		plan: planWithLegend(
			page.title !== undefined ? { title: page.title, nodes: page.nodes } : page.nodes
		),
		at,
		count: added.length,
		where
	};
}

/**
 * Liste der Bausteine im Inhalt der Seite (page → Inhalt), ohne page die oberste Liste des Plans.
 * @param {unknown} plan @returns {any[]}
 */
export function planContent(plan) {
	const nodes = planNodes(plan);
	const host = /** @type {any} */ (nodes.find((n) => typeof n !== 'string' && n.slug === 'page'));
	return host ? (host.children?.Inhalt ?? []) : nodes;
}

/**
 * Nur diese Abschnitte im Inhalt behalten, in der Reihenfolge der Vorlage: je Angabe die Nummer (1 =
 * erster), der Slug oder der Titel eines Bausteins der obersten Ebene. Für kleine Seiten aus einer
 * großen Vorlage (die Startseite hat 15 Abschnitte). Verändert den Plan.
 * @param {PlanItem[]} plan @param {(string | number)[]} targets
 * @returns {{ kept: number, total: number }}
 */
export function keepInPlan(plan, targets) {
	const list = planContent(plan);
	const total = list.length;
	/** @type {Set<number>} */
	const keep = new Set();
	for (const target of targets) {
		const text = String(target).trim().toLowerCase();
		const same = (/** @type {unknown} */ v) =>
			String(v ?? '')
				.trim()
				.toLowerCase() === text;
		const hits = /^\d+$/.test(text)
			? Number(text) >= 1 && Number(text) <= total
				? [Number(text) - 1]
				: []
			: list.flatMap((n, i) =>
					typeof n !== 'string' && (same(n.slug) || same(n.values?.title)) ? [i] : []
				);
		if (!hits.length)
			throw new ZdsError(
				'ERR_INVALID_VALUE',
				`Abschnitt „${target}“ steht nicht im Inhalt des Plans.`,
				list.slice(0, 16).map((n, i) => ({
					name: typeof n === 'string' ? String(i + 1) : String(n.values?.title ?? n.slug),
					reason: `${i + 1}. im Inhalt${typeof n === 'string' ? '' : `: ${n.slug}`}`
				}))
			);
		for (const i of hits) keep.add(i);
	}
	const kept = list.filter((_, i) => keep.has(i));
	list.splice(0, list.length, ...kept);
	return { kept: kept.length, total };
}

/**
 * Jeden Baustein eines Bauplans besuchen, auch die in children, in der Reihenfolge des Plans (erst der
 * Baustein, dann seine Kinder). Rohes Markup zählt nicht.
 * @param {unknown} plan @param {(node: any) => void} fn
 */
export function eachPlanNode(plan, fn) {
	const visit = (/** @type {any} */ n) => {
		if (!n || typeof n === 'string') return;
		fn(n);
		for (const list of Object.values(n.children ?? {})) /** @type {any[]} */ (list).forEach(visit);
	};
	planNodes(plan).forEach(visit);
}

/** Seitentitel aus einem Bauplan der Form `{ "title": "…", "nodes": [ … ] }`. @param {unknown} plan */
export function planTitle(plan) {
	const title = Array.isArray(plan) ? undefined : /** @type {any} */ (plan)?.title;
	return typeof title === 'string' && title.trim() ? title : undefined;
}

/** Deutsche Wörter für die Platzhalter der häufigsten Beispiel-Eigenschaften; sonst der Name der Eigenschaft. */
export const PLACEHOLDER_WORDS = {
	topicLinks: 'Thema',
	liveblog: 'Liveblog',
	kicker: 'Kicker',
	title: 'Titel',
	summary: 'Anriss',
	summaryText: 'Zusammenfassung',
	author: 'Autorin',
	date: 'Datum',
	published: 'Veröffentlicht am',
	time: 'Uhrzeit',
	commentCount: 'Anzahl',
	audioDuration: 'Dauer',
	readAloudDuration: 'Dauer',
	videoDuration: 'Dauer',
	caption: 'Bildunterschrift',
	copyright: 'Fotografin',
	text: 'Text',
	content: 'Inhalt',
	name: 'Name',
	introText: 'Einleitung',
	extract: 'Auszug',
	info: 'Angaben',
	current: 'Aktuelle Seite',
	subtitle: 'Untertitel',
	magazineTitle: 'Titel des Magazins',
	alt: 'Bildbeschreibung',
	imageAlt: 'Bildbeschreibung',
	duration: 'Dauer',
	section: 'Ressort',
	topic: 'Thema',
	issue: 'Ausgabe',
	hits: 'Anzahl',
	query: 'Suchbegriff'
};

/** Vorgaben, die in Attributen landen: Adresse, URL-kodierte Adresse, Farbe, Datum (ISO). */
const ATTRIBUTE_VALUE = /^(?:https?:|https?%3A|\/|#[0-9a-f]{3,8}$|\d{4}-\d\d-\d\d)/i;

/**
 * In Vorlagen stehen Beispiel-Vorgaben (example: true) als eckige Platzhalter: „[Autorin]“ statt
 * „Anna Beispiel“. Sonst übernehmen Agenten die Beispieltexte mit der Vorlage; auf 25 von 30
 * gebauten Seiten standen sie noch. Gesetzte Werte bleiben, Listen wie topicLinks auch.
 * @param {string} slug @param {Record<string, unknown>} [values]
 */
export function withPlaceholders(slug, values = {}) {
	const def = COMPONENTS.get(slug)?.def;
	if (!def) return values;
	const out = { ...values };
	for (const [key, p] of Object.entries(def.props))
		if (p.type === 'text' && p.example && !(key in out)) {
			// Ist die Bedingung (onlyWith) nicht erfüllt, zeigt das Markup die Eigenschaft nicht: kein Platzhalter.
			if (!onlyWithMet(def, key, /** @type {any} */ (out))) continue;
			// Adressen, Farben und Zeitstempel stehen in Attributen (href, style, datetime): „[href]“ wäre
			// dort ein kaputter Wert. Dafür neutrale Werte statt der Vorgabe: Echte Artikeladressen und Zeitstempel blieben sonst
			// auf fertigen Seiten stehen (check meldet sie als zds/default-text). /adresse-1 und ein reines
			// Datum meldet check nicht. Farben bleiben.
			const given = String(p.default);
			if (ATTRIBUTE_VALUE.test(given)) {
				if (/^\d{4}-\d\d-\d\dT/.test(given)) out[key] = given.slice(0, 10);
				// Überall dieselbe: Vorlage und Bauplan (templatePlan) ergeben so dasselbe Markup.
				else if (/^https?%3A/i.test(given)) out[key] = '%2Fadresse-1';
				else if (/^(?:https?:|\/)/i.test(given)) out[key] = '/adresse-1';
				continue;
			}
			const word = PLACEHOLDER_WORDS[/** @type {keyof typeof PLACEHOLDER_WORDS} */ (key)] ?? key;
			// Listen „Name|Adresse; …“ (Themenleiste im Seitenkopf): je Eintrag ein Platzhalter mit Anker.
			// Sonst blieben echte Themen von zeit.de (Liveblog, Personen) auf jeder Seite aus einer Vorlage
			// stehen (A/B-Test 30.11.2026: als Fremdkörper bewertet).
			const pairs = String(p.default).includes('|') ? String(p.default).split(';').length : 0;
			out[key] = pairs
				? Array.from(
						{ length: pairs },
						(_, i) => `[${word}${pairs > 1 ? ` ${i + 1}` : ''}]|/${word.toLowerCase()}-${i + 1}`
					).join('; ')
				: `[${word}]`;
		}
	// Platzhalter so lang wie echter Text (Entscheidung Sören 30.11.2026): Wo eine Eigenschaft ihre
	// übliche Länge kennt (length.typical, gezählt an zeit.de), füllt der Platzhalter diese Länge.
	// „[Titel 1]“ zeigt sonst nicht, wie viel Platz ein Titel braucht.
	for (const [key, p] of Object.entries(def.props)) {
		const typical = p.type === 'text' ? p.length?.typical : undefined;
		const value = out[key];
		if (typical && typeof value === 'string') out[key] = longPlaceholder(value, typical);
	}
	return out;
}

/** Füllwörter für lange Platzhalter; lesbar, damit niemand sie für Inhalt hält. */
const FILLER =
	'so lang wie üblich, ersetzen durch echten Text, der hier stehen soll, in der Länge, die zeit.de an dieser Stelle zeigt, also etwa so viele Zeichen wie dieser Platzhalter hat';

/**
 * „[Titel 1]“ → „[Titel 1: so lang wie üblich, …]“ mit genau der üblichen Länge. Nur für kurze
 * Platzhalter in eckigen Klammern; alles andere bleibt, wie es ist.
 * @param {string} value @param {number} typical
 */
export function longPlaceholder(value, typical) {
	const m = /^\[([^\]|]+)\]$/.exec(value);
	// Kurze Stellen (Spitzmarke, Bereichstitel) bleiben: Dort wäre der Zusatz länger als der Text.
	if (!m || typical < 40 || value.length >= typical * 0.8) return value;
	const room = typical - m[1].length - 4;
	if (room < 8) return value;
	const fill = FILLER.slice(0, room).replace(/[\s,]+\S*$/, '');
	return `[${m[1]}: ${fill}]`;
}
