// @ts-check
/**
 * Programmatische API — die gemeinsame Grundlage von CLI, MCP-Server, Build
 * und Doku-Site. Was hier nicht steht, kann keine Oberfläche anbieten.
 *
 *   import { component, render, check } from '@zeitonline/zds/api';
 */
import { COMMANDS, DEFAULT_DETAIL, DETAILS, ERROR_CODES, GLOBAL_OPTIONS } from '../cli/commands.js';
import { anatomy, componentTokens } from './anatomy.js';
import { allowedClasses, checkMarkup, MARKUP_RULES, pathKey } from './check.js';
import { figmaDiff, normalizeSnapshot } from './figma.js';
import {
	guideText,
	HOOK_FILES,
	hookCommand,
	indexText,
	mergeHook,
	mergeIndex,
	setupPromptText,
	skillText
} from './guide.js';
import { STYLE_RULES } from './style-check.js';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { FIT_MIN, rankPages, suggestFor } from './suggest.js';
import {
	componentIndex,
	layoutFacts,
	outline,
	proposeSkeleton,
	skeletonLines
} from './skeleton.js';
import { findChrome, inspectPage } from './inspect.js';
import { agentFile, agentSpecs } from './agents.js';
import { ZdsError, similar } from './errors.js';
import { examples, instantiate, instantiateState, matrix, nest } from './instantiate.js';
import {
	aliasesOf,
	componentMarkdown,
	editorialSections,
	examplesFor,
	factsOf
} from './markdown.js';
import { buildSprite, ICON_GROUPS, iconMarkup } from './icons.js';
import {
	COMPONENTS,
	DOCS,
	ICONS,
	LOGOS,
	PACKAGE,
	ROOT,
	TEMPLATES,
	TOKENS,
	ZEITDE
} from './registry.js';
import { motionDeclarations } from './motion.js';
import { scaffold } from './scaffold.js';
import { tasteLines } from './taste.js';
import { blockOf, classesInCss, compareCss } from './zeitde.js';
import { durationToken, EASINGS, easingToken, PROPOSAL } from '../foundations/motion.js';

export { ZdsError };

/** zeit.de ändert sein CSS mit jedem Release; ältere Abgleiche gelten als veraltet. */
const MAX_ZEITDE_DAYS = 14;

/** @param {string} slug */
export function entry(slug) {
	const q = String(slug ?? '').toLowerCase();
	const e = COMPONENTS.get(q);
	if (!e) {
		// Heißt die Komponente anders („Notification“ → toast-message), zuerst diesen Treffer vorschlagen.
		const byAlias = [...COMPONENTS.values()]
			.filter((c) => aliasesOf(c.md).some((a) => a.toLowerCase() === q))
			.map((c) => ({ name: c.def.slug, reason: `heißt auch „${slug}“` }));
		throw new ZdsError('ERR_UNKNOWN_COMPONENT', `Keine Komponente „${slug}“.`, [
			...byAlias,
			...similar(q, [...COMPONENTS.keys()]).filter((s) => !byAlias.some((a) => a.name === s.name))
		]);
	}
	return e;
}

/** @param {string} detail */
function assertDetail(detail) {
	if (!(/** @type {readonly string[]} */ (DETAILS).includes(detail)))
		throw new ZdsError(
			'ERR_INVALID_DETAIL',
			`Detailstufe „${detail}“ gibt es nicht (${DETAILS.join(', ')}).`,
			similar(detail, DETAILS)
		);
	return /** @type {'brief'|'compact'|'full'} */ (detail);
}

export function listComponents() {
	return [...COMPONENTS.values()].map(({ def, md }) => ({
		slug: def.slug,
		name: def.name,
		category: def.category,
		status: def.status,
		summary: def.summary,
		aliases: aliasesOf(md),
		confusedWith: factsOf(md)['Nicht verwechseln mit'] ?? null,
		missingStates: Object.values(def.states)
			.filter((s) => !s.implemented)
			.map((s) => s.label)
	}));
}

/**
 * Komponente als Daten (für --json, MCP structuredContent und manifest.json). Dieselben Stufen
 * wie der Text: `guidance` sind die Abschnitte der Redaktion, die die Stufe zeigt, als
 * { title, text } (Verweise als `[Name](slug)`), nie „Entscheidungen und Verlauf“.
 * @param {string} slug
 * @param {{ detail?: string }} [opts]
 */
export function component(slug, { detail = DEFAULT_DETAIL } = {}) {
	const level = assertDetail(detail);
	const e = entry(slug);
	const { def } = e;
	/** @type {Record<string, unknown>} */
	const data = {
		slug: def.slug,
		name: def.name,
		category: def.category,
		status: def.status,
		summary: def.summary,
		props: def.props,
		files: {
			css: `dist/components/${def.slug}/${def.files.css}`,
			...(def.files.js ? { js: `dist/components/${def.slug}/${def.files.js}` } : {})
		},
		provenance: def.provenance
	};
	const { decide, guide } = editorialSections(e.md);
	const sections = level === 'brief' ? decide : [...decide, ...guide];
	data.guidance = sections.map((s) => ({
		title: s.title,
		text: s.text.replace(/^## .+\n+/, '')
	}));
	if (level === 'brief') return data;
	data.examples = examplesFor(def, level);
	data.rules = def.rules.map(({ id, level: l, text }) => ({ id, level: l, text }));
	data.a11y = def.a11y;
	data.states = def.states;
	if (level === 'compact') return data;
	return {
		...data,
		root: def.root,
		preview: def.preview ?? 'center',
		template: def.template,
		related: def.related,
		anatomy: anatomy(def, e.css),
		tokens: componentTokens(e.css),
		figma: figmaInfo(e),
		zeitde: zeitdeInfo(e),
		css: e.css
	};
}

/**
 * Abgleich mit zeit.de (null, solange nie abgerufen wurde). Das Paket ist die
 * Quelle; der Befund zeigt nur, wo das Live-CSS davon abweicht — so wie der
 * Figma-Abgleich zeigt, wo das Design abweicht.
 * @param {import('./registry.js').Entry} e
 */
export function zeitdeInfo(e) {
	const z = e.zeitde;
	if (!z) return null;
	const pulledAt = z.meta?.pulledAt ?? null;
	const ageDays = pulledAt ? Math.floor((Date.now() - Date.parse(pulledAt)) / 864e5) : Infinity;
	// Klassen, die zeit.de für die Komponente kennt, die Definition aber nicht beschreibt.
	const known = allowedClasses(e.def);
	const undocumented = [...classesInCss(z.css)]
		.filter((c) => z.blocks.includes(blockOf(c)) && !known.has(c))
		.sort();
	return {
		pulledAt,
		stale: ageDays > MAX_ZEITDE_DAYS,
		file: z.meta?.file ?? null,
		url: z.meta?.url ?? null,
		rules: z.rules,
		...compareCss(e.css, z.css),
		undocumented,
		adjustedFromOutside: z.elsewhere.reduce(
			(/** @type {number} */ n, /** @type {{ fromOutside: number }} */ x) => n + x.fromOutside,
			0
		),
		elsewhere: z.elsewhere
	};
}

/**
 * Bewegung: was zeit.de und die Komponenten heute an Dauern und Kurven nutzen,
 * und der Vorschlag für einheitliche Tokens — mit Zuordnung jedes heutigen Werts.
 */
export function motion() {
	const live = ZEITDE?.motion ?? null;
	/** @type {{ ms: number, count: number, token: string|null }[]} */
	const durations = (live?.durations ?? []).map(
		(/** @type {{ ms: number, count: number }} */ d) => ({ ...d, token: durationToken(d.ms) })
	);
	/** @type {{ value: string, count: number, token: string|null }[]} */
	const easings = (live?.easings ?? []).map(
		(/** @type {{ value: string, count: number }} */ e) => ({ ...e, token: easingToken(e.value) })
	);
	const sum = (
		/** @type {{ count: number, token: string|null }[]} */ list,
		/** @type {string} */ token
	) => list.filter((x) => x.token === token).reduce((n, x) => n + x.count, 0);
	return {
		status: 'vorschlag',
		pulledAt: ZEITDE?.meta?.pulledAt ?? null,
		zeitde: live
			? {
					declarations: live.declarations,
					distinctDurations: durations.filter((d) => d.ms > 0).length,
					distinctEasings: easings.length
				}
			: null,
		easings: EASINGS.map((e) => ({
			...e,
			zeitde: easings.find((x) => x.value === e.value)?.count ?? 0,
			token: easingToken(e.value)
		})),
		durations,
		proposal: {
			durations: PROPOSAL.durations.map((d) => ({
				...d,
				replaces: sum(durations, d.token),
				values: durations.filter((x) => x.token === d.token).map((x) => x.ms)
			})),
			easings: PROPOSAL.easings.map((e) => ({ ...e, replaces: sum(easings, e.token) })),
			timerFrom: PROPOSAL.timerFrom,
			open: PROPOSAL.open
		},
		components: [...COMPONENTS.values()].flatMap(({ def, css }) =>
			motionDeclarations(css)
				.filter((d) => d.duration !== null || d.easing)
				.map((d) => ({
					component: def.slug,
					...d,
					durationToken: d.duration === null ? null : durationToken(d.duration),
					easingToken: d.easing ? easingToken(d.easing) : null
				}))
		)
	};
}

/**
 * Bestand von zeit.de gegen das Paket: Welche z-*-Bausteine laufen live, welche
 * davon sind hier als Komponente beschrieben? (null, solange nie abgerufen wurde)
 */
export function zeitdeInventory() {
	if (!ZEITDE) return null;
	const owner = new Map(
		[...COMPONENTS.values()].flatMap(({ def }) =>
			[def.root, ...(def.extraClasses ?? [])].map((cls) => [cls, def.slug])
		)
	);
	const blocks = ZEITDE.blocks.map(
		(/** @type {{ block: string, selectors: number, files: string[] }} */ b) => ({
			block: b.block,
			component: owner.get(b.block) ?? null,
			selectors: b.selectors,
			stylesheets: b.files.length
		})
	);
	return {
		pulledAt: ZEITDE.meta?.pulledAt ?? null,
		blocks,
		missing: blocks
			.filter((/** @type {{ component: string|null }} */ b) => !b.component)
			.map((/** @type {{ block: string }} */ b) => b.block)
	};
}

/**
 * Figma-Verknüpfung samt berechnetem Abgleich (null ohne Figma-Gegenstück).
 * @param {import('./registry.js').Entry} e
 */
function figmaInfo(e) {
	const { def } = e;
	if (!def.figma) return null;
	const snapshot = e.figmaSnapshot ? normalizeSnapshot(e.figmaSnapshot) : null;
	return {
		url: def.figma.url,
		stateProp: def.figma.stateProp ?? null,
		snapshot: snapshot
			? { fetchedAt: snapshot.meta.fetchedAt ?? null, set: snapshot.set, props: snapshot.props }
			: null,
		diff: snapshot ? figmaDiff(def, snapshot) : null
	};
}

/**
 * Figma-Stand aller Komponenten auf einen Blick — Grundlage für den automatischen Abgleich.
 * `status`: 'nicht-in-figma' | 'keine-momentaufnahme' | 'deckungsgleich' | 'abweichend'
 */
export function figmaOverview() {
	return [...COMPONENTS.values()].map((e) => {
		const info = figmaInfo(e);
		const issues = info?.diff?.issues ?? [];
		return {
			slug: e.def.slug,
			name: e.def.name,
			url: info?.url ?? null,
			fetchedAt: info?.snapshot?.fetchedAt ?? null,
			status: !info
				? 'nicht-in-figma'
				: !info.diff
					? 'keine-momentaufnahme'
					: issues.length
						? 'abweichend'
						: 'deckungsgleich',
			issues
		};
	});
}

/** @param {string} slug */
export function figma(slug) {
	const e = entry(slug);
	const info = figmaInfo(e);
	if (!info)
		throw new ZdsError(
			'ERR_NO_FIGMA',
			`${e.def.name} hat kein Figma-Gegenstück (figma.url fehlt in der Definition).`
		);
	return info;
}

/**
 * @param {string} slug
 * @param {{ detail?: string }} [opts]
 */
export function componentDoc(slug, { detail = DEFAULT_DETAIL } = {}) {
	return componentMarkdown(entry(slug), assertDetail(detail));
}

/**
 * „Entscheidungen und Verlauf“ einer Komponente: Pflege-Wissen nur für die Website (unter
 * „Stand“). Agenten bekommen es über keine Stufe.
 * @param {string} slug
 */
export function componentHistory(slug) {
	return editorialSections(entry(slug).md)
		.maintenance.map((s) => s.text.replace(/^## .+\n+/, ''))
		.join('\n\n');
}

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
				typeof c === 'string' ? c : render(c.slug, c.values ?? {}, { children: c.children })
			),
			slot
		);
	}
	return html;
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
	return Object.entries(entry(slug).def.props)
		.filter(([key, p]) => p.type === 'text' && !(key in values) && String(p.default ?? '') !== '')
		.map(([key, p]) => ({ key, value: String(p.default) }));
}

/** @param {string} slug */
export function variantMatrix(slug) {
	return matrix(entry(slug).def);
}

/**
 * @param {string} query
 * @param {{ limit?: number }} [opts]
 */
export function search(query, { limit = 10 } = {}) {
	const q = String(query ?? '')
		.toLowerCase()
		.trim();
	if (!q) throw new ZdsError('ERR_NO_INPUT', 'Suchbegriff fehlt.');
	/** @param {string} text @param {number} weight */
	const hit = (text, weight) => (text.toLowerCase().includes(q) ? weight : 0);
	const results = [];
	for (const { def, md } of COMPONENTS.values()) {
		// Test-Komponenten zeigen nur den Aufbau; wer sucht, soll sie nicht als Lösung finden.
		if (def.status === 'test') continue;
		// „### Andere Namen“ im Steckbrief zählt fast wie der Name; Pflege-Wissen wird nicht durchsucht.
		const { decide, guide } = editorialSections(md);
		const facts = factsOf(md)['Andere Namen'] ?? '';
		const text = [...decide, ...guide].map((s) => s.text).join('\n');
		const score =
			(def.slug === q || def.name.toLowerCase() === q ? 100 : 0) +
			hit(def.name, 50) +
			hit(def.category, 15) +
			hit(def.summary, 20) +
			hit(Object.keys(def.props).join(' '), 15) +
			hit(
				JSON.stringify(
					Object.values(def.props).map((p) => (p.type === 'enum' ? Object.keys(p.options) : []))
				),
				15
			) +
			hit(def.rules.map((r) => r.text).join(' '), 10) +
			hit(facts, 40) +
			hit(text, 5);
		if (score)
			results.push({
				kind: 'component',
				name: def.slug,
				title: def.name,
				summary: def.summary,
				score
			});
	}
	for (const d of DOCS.values()) {
		const score = (d.slug === q ? 100 : 0) + hit(d.title, 50) + hit(d.summary, 20) + hit(d.body, 5);
		if (score)
			results.push({ kind: 'doc', name: d.slug, title: d.title, summary: d.summary, score });
	}
	for (const i of ICONS.icons) {
		const score = (i.name === q ? 60 : 0) + hit(i.name, 25) + hit(i.title, 15);
		if (score)
			results.push({
				kind: 'icon',
				name: i.name,
				title: i.title,
				summary: `Icon ${i.group}`,
				score
			});
	}
	for (const t of TEMPLATES.values()) {
		const score =
			(t.name === q ? 100 : 0) +
			hit(t.title, 50) +
			hit(t.description, 20) +
			hit(t.uses.join(' '), 10);
		if (score)
			results.push({
				kind: 'template',
				name: t.name,
				title: t.title,
				summary: t.description,
				score
			});
	}
	return results.sort((a, b) => b.score - a.score).slice(0, Math.max(1, Math.min(50, limit)));
}

/**
 * Vorauswahl für ein beschriebenes Element: passende Komponenten und Vorlagen aus dem Katalog,
 * mit Treffern, Begründung und Warnhinweisen aus „Wann nicht“. Grundlage des Vorschlags-Agenten.
 * @param {string} text
 * @param {{ limit?: number }} [opts]
 */
export function suggest(text, { limit = 3 } = {}) {
	if (!String(text ?? '').trim())
		throw new ZdsError(
			'ERR_NO_INPUT',
			'Beschreibung des Elements fehlt, z. B. „Meldung nach dem Speichern“.'
		);
	return suggestFor(text, [...COMPONENTS.values()], listTemplates(), { limit });
}

/**
 * Tokens mit Ebene und Zweck. Ebene „rolle“: nach Bedeutung benannt (Text, Fläche, Linie …) und
 * erste Wahl. Ebene „palette“: Grundfarben ohne Bedeutung, nur wenn keine Rolle passt.
 * @param {{ purpose?: string, query?: string }} [opts]
 */
export function tokens({ purpose, query } = {}) {
	const usage = tokenUsage();
	const list = TOKENS.map((t) => {
		const role = tokenRole(t.name);
		// Stellen, die zum Zweck passen, zuerst: bei Text-Tokens die Schriftfarbe, nicht die Fläche.
		const fits = { Text: /^color$/, Fläche: /^background/, Linie: /^(border|outline)/ }[
			role.purpose
		];
		const uses = [...(usage.get(t.name) ?? [])].sort(
			(a, b) => Number(!!fits?.test(b.property)) - Number(!!fits?.test(a.property))
		);
		return {
			...t,
			...role,
			...(TOKEN_USE[t.name] ? { use: TOKEN_USE[t.name] } : {}),
			// Wo das Paket den Token schon nutzt, aus dem CSS gelesen: der beste Hinweis, wofür er gedacht ist.
			// Je Komponente die erste (passendste) Stelle, damit vier Einträge vier Komponenten zeigen.
			usedIn: uses
				.filter((u, i) => uses.findIndex((v) => v.component === u.component) === i)
				.slice(0, 4)
				.map((u) => `${u.component}: ${u.selector} (${u.property})`),
			usedCount: uses.length
		};
	});
	const q = String(query ?? '').toLowerCase();
	return list.filter(
		(t) =>
			(!purpose || t.purpose.toLowerCase() === String(purpose).toLowerCase()) &&
			(!q || t.name.includes(q) || t.purpose.toLowerCase().includes(q))
	);
}

/**
 * Wofür die Rollen-Stufen gedacht sind (Krehel: primary/secondary/tertiary-foreground). Die Namen
 * kommen von zeit.de und bleiben; der Zweck ist aus den Stellen abgeleitet, an denen das Paket die
 * Tokens nutzt (usedIn), und steht deshalb hier, nicht an zweiter Stelle im CSS.
 */
const TOKEN_USE = {
	'--z-ds-color-text-100': 'Haupttext: Fließtext, Überschriften, Titel; erste Wahl für Schrift.',
	'--z-ds-color-text-70': 'Nebentext: Einleitung, Beschriftungen von Feldern, leise Symbole.',
	'--z-ds-color-text-55':
		'Metadaten und Zurückhaltendes: Datum, Zähler, Platzhalter, inaktive Einträge.',
	'--z-ds-color-text-40':
		'Deaktiviert: Schrift und Ränder von Elementen, die gerade nicht bedienbar sind.',
	'--z-ds-color-background-0': 'Seitengrund und Flächen, die auf dem Grund liegen (Dialog, Kopf).',
	'--z-ds-color-background-10': 'Getönte Fläche: Box, Knopf in Ruhe, Hover auf hellem Grund.',
	'--z-ds-color-background-20': 'Stärker getönt: Hover auf getönter Fläche, Bildplatzhalter.',
	'--z-ds-color-border-70': 'Trennlinie: zwischen Abschnitten, unter Kopf und Listeneinträgen.',
	'--z-ds-color-border-100':
		'Rand von Eingaben: Feld, Häkchen, Auswahl; deutlich genug für Bedienelemente.',
	'--z-ds-color-accent-100': 'Markenrot: Kicker, Hervorhebung, Hover von Links im Text; sparsam.'
};

/** @type {Map<string, { component: string, selector: string, property: string }[]> | undefined} */
let usageCache;
/**
 * Jede Stelle im Komponenten-CSS, an der ein Token steht (Komponente, Selektor, Eigenschaft).
 * Gelesen, nicht eingetragen, wie die Token-Doku bei Astryx aus dem Code entsteht.
 */
function tokenUsage() {
	if (usageCache) return usageCache;
	/** @type {Map<string, { component: string, selector: string, property: string }[]>} */
	const map = new Map();
	for (const { def, css } of COMPONENTS.values()) {
		if (def.status === 'test') continue;
		const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
		for (const [, selector, body] of plain.matchAll(/([^{}@]+)\{([^{}]*)\}/g))
			for (const [, property, value] of body.matchAll(/([a-z-]+)\s*:\s*([^;]+)/g))
				for (const [, name] of value.matchAll(/var\((--z-[\w-]+)/g)) {
					const list = map.get(name) ?? [];
					const sel = selector.trim().split(/\s*,\s*/)[0];
					if (!list.some((u) => u.component === def.slug && u.property === property))
						list.push({ component: def.slug, selector: sel, property });
					map.set(name, list);
				}
	}
	return (usageCache = map);
}

/** Ebene und Zweck aus dem Namen eines Tokens. @param {string} name */
function tokenRole(name) {
	const n = name.replace(/^--z-ds-/, '');
	const rules = /** @type {[RegExp, string, "rolle" | "palette"][]} */ ([
		[/^color-general-/, 'Grundfarbe', 'palette'],
		[/^color-background-/, 'Fläche', 'rolle'],
		[/^color-text-/, 'Text', 'rolle'],
		[/^color-border-/, 'Linie', 'rolle'],
		[/^color-focus-/, 'Fokus', 'rolle'],
		[/^color-(error|success|warning)/, 'Status', 'rolle'],
		[/^color-/, 'Farbe', 'rolle'],
		[/^space-/, 'Abstand', 'rolle'],
		[/^fontsize-/, 'Schriftgröße', 'rolle'],
		[/^lineheight-/, 'Zeilenhöhe', 'rolle'],
		[/^border-radius-/, 'Rundung', 'rolle'],
		[/^(content|page)-width$|^--z-gap$/, 'Layout', 'rolle']
	]);
	const [, purpose, tier] = rules.find(([re]) => re.test(n)) ?? [null, 'Sonstiges', 'rolle'];
	return { purpose, tier };
}

/** Leitfäden — redaktionelle Seiten, die nicht an einer Komponente hängen (wie `astryx docs`). */
export function listDocs() {
	return [...DOCS.values()].map(({ body, ...meta }) => meta);
}

/** @param {string} slug */
export function docs(slug) {
	const d = DOCS.get(String(slug ?? ''));
	if (!d)
		throw new ZdsError(
			'ERR_UNKNOWN_DOC',
			`Kein Leitfaden „${slug}“.`,
			similar(String(slug ?? ''), [...DOCS.keys()])
		);
	return d;
}

/**
 * Icons aus @zeitonline/icons.
 * @param {{ group?: string, query?: string }} [opts]
 */
export function listIcons({ group, query } = {}) {
	const q = String(query ?? '')
		.toLowerCase()
		.trim();
	return ICONS.icons
		.filter((i) => !group || i.group === group)
		.filter((i) => !q || i.name.includes(q) || i.title.toLowerCase().includes(q))
		.map(({ svg, ...meta }) => meta);
}

/**
 * Ein Icon mit fertigem Markup (wie auf zeit.de) und der SVG-Datei.
 * @param {string} name
 * @param {{ group?: string, label?: string }} [opts]
 */
export function icon(name, { group, label } = {}) {
	const n = String(name ?? '')
		.toLowerCase()
		.trim();
	const hits = ICONS.icons.filter((i) => i.name === n && (!group || i.group === group));
	if (!hits.length)
		throw new ZdsError(
			'ERR_UNKNOWN_ICON',
			`Kein Icon „${name}“${group ? ` in ${group}` : ''}.`,
			similar(n, [...new Set(ICONS.icons.map((i) => i.name))])
		);
	const [hit] = hits;
	return {
		...hit,
		markup: iconMarkup(hit, { label }),
		alternatives: hits.slice(1).map((i) => i.group)
	};
}

export const iconGroups = () => ICON_GROUPS;
/**
 * Icon-Sprite für die Seite. Mit names nur diese Icons (klein genug zum Einfügen), sonst alle.
 * @param {{ names?: string[] }} [opts]  Namen wie „bookmark“ oder Sprite-ids wie „svg-bookmark“
 */
export function iconSprite({ names } = {}) {
	// Voll: alle Icons und das ZEIT-Logo; Partnerlogos (academics, HeyStudium …) nur auf Nachfrage per names.
	if (!names?.length) return withLogo(buildSprite(ICONS.icons), ['svg-logo-zeit']);
	const ids = ICONS.icons.filter((i) => i.spriteId).map((i) => /** @type {string} */ (i.spriteId));
	const all = names.map((n) => (n.startsWith('svg-') ? n : `svg-${n}`));
	// Logos sind keine Icons aus @zeitonline/icons; sie kommen aus src/foundations dazu.
	const logos = all.filter((id) => id in LOGOS);
	const wanted = all.filter((id) => !(id in LOGOS));
	if (!wanted.length) return withLogo(buildSprite([]), logos);
	const unknown = wanted.find((id) => !ids.includes(id));
	if (unknown)
		throw new ZdsError(
			'ERR_UNKNOWN_ICON',
			`Kein Icon im Sprite: ${unknown.slice(4)}`,
			similar(
				unknown.slice(4),
				[...ids, ...Object.keys(LOGOS)].map((id) => id.slice(4))
			)
		);
	const sprite = buildSprite(ICONS.icons, { only: wanted });
	return logos.length ? withLogo(sprite, logos) : sprite;
}

/** Hängt Logos als Symbole an ein Sprite an, ohne Auswahl alle. @param {string} sprite @param {string[]} [ids] */
function withLogo(sprite, ids = Object.keys(LOGOS)) {
	const symbols = ids
		.map((id) => {
			const svg = LOGOS[id];
			const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1] ?? '0 0 224 34';
			const inner = svg
				.replace(/^[\s\S]*?<svg[^>]*>/, '')
				.replace(/<\/svg>\s*$/, '')
				.trim();
			return `<symbol id="${id}" viewBox="${viewBox}">${inner}</symbol>`;
		})
		.join('');
	return sprite.replace(/<\/svg>$/, `${symbols}</svg>`);
}
export const iconsVersion = () => ICONS.version;

/** Layout-Grundbausteine: Sie stehen in jeder Seite und zählen bei build nicht als Fund. */
const FOUNDATION = ['page', 'page-header', 'section', 'grid', 'stack', 'icon'];

/**
 * Ergänzungen, die zeit.de-Seiten tragen, aber nicht brauchen: build schlägt sie vor, wenn die
 * Start-Vorlage sie hat und die Idee sie nicht nennt. Das Gerüst der Vorlage (Artikel, Teaser …) zählt nicht.
 */
const EXTRAS = [
	'breadcrumbs',
	'newsletter-signup',
	'topicbox',
	'article-tags',
	'pager',
	'search-counter'
];

/** Ablauf und Regeln, die build ohne Idee ausgibt (wie Astryx' Playbook). */
const PLAYBOOK = {
	title: 'Eine Seite mit dem ZEIT-Designsystem bauen',
	steps: [
		{
			title: 'Startpunkt finden',
			command: 'zds build "<was du baust, Teile mit Komma oder Zeilen>"'
		},
		{
			title: 'Vorlage übernehmen',
			command: 'zds template <seite>',
			text: 'Rahmen, Reihenfolge und Abstände der Abschnitte behalten; Inhalte und ganze Abschnitte ersetzen (aus Blocks) oder weglassen.'
		},
		{
			title: 'Fehlende Teile ergänzen',
			command: 'zds template <block>, zds render <komponente>',
			text: 'Blocks in einen Abschnitt setzen (zds render section) und ihren Aufbau behalten; einzelne Bausteine nur aus render.'
		},
		{
			title: 'Prüfen und ansehen',
			command: 'zds check <datei>, zds inspect <datei>',
			text: 'Befunde beheben, die Bilder bei 320 und 1280 px wirklich ansehen.'
		}
	],
	rules: [
		'Jede Seite beginnt mit einer Seiten-Vorlage; passt keine, mit zds render page und je Abschnitt zds render section. Nie eine Seite frei auslegen.',
		'Rahmen, Reihenfolge und Abstände der Abschnitte behalten; Inhalte und ganze Abschnitte ersetzen (aus Blocks) oder weglassen.',
		'Kein eigenes Raster, kein eigener Container, kein eigener Stapel: grid, section und stack.',
		'Kein style-Attribut und keine festen Werte; eigenes CSS nur zum Platzieren, mit Tokens.',
		'Passt nichts, die Lücke nennen statt nachbauen; Platzhalter ersetzen oder im Bericht nennen.'
	]
};

/** Wörter, die auf ein Formular deuten; ohne sie sind Name, Datum, Ort Inhalt einer Seite. */
const FORM_TEXT =
	/formular|feld|eingabe|eingeben|ausfüll|eintrag|registrier|login|passwort|anmeld|bestell|ändern/i;

/**
 * Ein Satz, warum der Seitenrahmen der Start ist.
 * @param {import('./suggest.js').PagePlan} plan
 */
function fallbackReason(plan) {
	const best = plan.ranked[0];
	if (plan.intent === 'part')
		return 'Ein Teil, keine ganze Seite: im Seitenrahmen bauen oder in die Seite setzen, auf der er stehen soll.';
	if (plan.intent === 'edit')
		return 'Eine Änderung ohne genannte Seite: die bestehende Seite behalten und nur den Teil ergänzen.';
	return best
		? `Keine Vorlage passt klar (Passung ${plan.fit} unter ${FIT_MIN}); am nächsten ${best.title} wegen ${best.evidence
				.slice(0, 2)
				.map((e) => `„${e.word}“`)
				.join(', ')}.`
		: 'Kein Wort der Idee trifft eine Seiten-Vorlage.';
}

/** Ab dieser Punktzahl trifft ein Kandidat mit Sicherheit „mittel“ oder „hoch“ (suggest.js). */
const GOOD_SCORE = 30;

/**
 * @typedef {{ part: string, query: string, result: string, candidates: any[], knownGaps: { source: string, text: string }[], viaPage?: boolean }} PartResult
 */

/**
 * Teilt einen Teil an „und“, wenn beide Seiten je eine andere Komponente sicher treffen und der
 * beste Kandidat des Ganzen nicht auf beiden Seiten Kandidat ist: „Aufmacher und Artikel“ sind zwei
 * Teile, „Fragen und Antworten“ (FAQ) oder „Plus und Minus“ (Stepper) einer.
 * @param {string} part @param {(part: string) => PartResult} ask
 * @returns {PartResult[]}
 */
function splitAnd(part, ask) {
	const whole = ask(part);
	const pieces = part.split(/\s+und\s+/i);
	if (pieces.length < 2) return [whole];
	const covers = (/** @type {any} */ c, /** @type {PartResult} */ side) =>
		side.candidates.some((x) => x.slug === c.slug);
	for (let i = 1; i < pieces.length; i++) {
		const left = ask(pieces.slice(0, i).join(' und '));
		const right = ask(pieces.slice(i).join(' und '));
		const [a, b] = [left.candidates[0], right.candidates[0]];
		if (!a || !b || a.slug === b.slug || a.score < GOOD_SCORE || b.score < GOOD_SCORE) continue;
		const top = whole.candidates[0];
		if (top && top.score >= GOOD_SCORE && covers(top, left) && covers(top, right)) return [whole];
		return [...splitAnd(left.part, ask), ...splitAnd(right.part, ask)];
	}
	return [whole];
}

/**
 * Keine Lücke, wo eine Seiten-Vorlage das Wort trägt: „Videos“ trifft den Satz „Für Videos: dafür
 * gibt es noch keine Komponente“ des Audio Players, aber es gibt die Vorlage video (und ihre
 * Teaser). Dann ist der Teil ein Hinweis auf diese Seite, keine Lücke.
 * Nennt der Teil die Start-Vorlage selbst („Titelgeschichte“ auf der Ausgabe), steckt er schon darin.
 * @param {PartResult} p @param {any[]} pages @param {string} start
 * @returns {PartResult}
 */
function withoutFalseGap(p, pages, start) {
	if (p.result !== 'keine') return p;
	const page = suggestFor(p.query, [], pages, { limit: 1 }).candidates[0];
	if (!page || page.score < GOOD_SCORE) return p;
	if (page.slug === start) return { ...p, result: 'vorlage', candidates: [], knownGaps: [] };
	return { ...p, result: 'unsicher', candidates: [page], knownGaps: [], viaPage: true };
}

/**
 * Ohne Start-Vorlage fehlt der Zusammenhang, in dem allgemeine Wörter tragen („neueste Artikel“ auf
 * einer Übersicht sind Teaser untereinander). Findet ein Teil gar nichts und benennt die Redaktion
 * keine Lücke, wird er noch einmal im Zusammenhang aller Seiten-Vorlagen gesucht; zählt nur, wenn
 * dabei ein Block sicher trifft, denn Blocks sind an zeit.de gemessene Kombinationen.
 * @param {PartResult} p @param {any[]} blocks @param {any[]} entries @param {any[]} pages
 * @returns {PartResult}
 */
function withOverviewBlock(p, blocks, entries, pages) {
	if (p.result !== 'keine' || p.knownGaps.length) return p;
	const uses = [...new Set(pages.flatMap((t) => t.uses))];
	const s = suggestFor(p.query, entries, blocks, { limit: 3, context: { uses } });
	const top = s.candidates[0];
	return top?.kind === 'block' && top.score >= GOOD_SCORE
		? { ...p, result: s.result, candidates: s.candidates }
		: p;
}

/** Wort, mit dem ein Teil den Aufmacher nennt: das erste Wort der Eigenschaft lead des Teasers. */
const leadWord = () =>
	(COMPONENTS.get('teaser')?.def.props.lead?.description ?? '').split(/\s/)[0].toLowerCase();

/**
 * Kurzname eines Abschnitts der Vorlage für „ergänzen nach …“; ohne Überschrift mit seiner Stelle.
 * @param {import('./skeleton.js').SkeletonNode} n @param {number} [i]
 */
const regionName = (n, i = 0) =>
	n.heading
		? `${n.slug} „${n.heading}“`
		: `${i + 1}. im Inhalt: ${[n.slug, ...(n.vars ?? [])].join(' ')}`;

/**
 * Gerüst im Bausatz. Mit klarer Vorlage ihr Gerüst und je Teil, wo er hingehört; ohne Vorlage oder
 * bei schwacher Passung (`closest`) ein Vorschlag aus den Teilen nach den Entscheidungen der
 * Vorlagen. Ein einzelner Teil (intent part) ist keine Seite und bekommt keins.
 * @param {{ intent: string, head: string, start: { name: string, basis: string }, perPart: PartResult[] }} input
 * @returns {{ basis: 'template' | 'proposal', name: string, lines: string[], notes: { part: string, note: string }[] } | null}
 */
function kitSkeleton({ intent, head, start, perPart }) {
	if (intent === 'part') return null;
	const { outlines, facts } = skeletons();
	const top = (/** @type {PartResult} */ p) => p.candidates[0];
	if (start.basis === 'direct' || intent === 'edit') {
		const nodes = outlines.get(start.name) ?? [];
		const main =
			nodes.find((n) => n.slug === 'page')?.children?.filter((n) => n.slot === 'Inhalt') ?? nodes;
		const slugsIn = (/** @type {import('./skeleton.js').SkeletonNode} */ n) => {
			/** @type {Set<string>} */
			const out = new Set();
			const visit = (/** @type {any} */ x) => {
				if (x.slug) out.add(x.slug);
				(x.children ?? []).forEach(visit);
			};
			visit(n);
			return out;
		};
		const all = slugsIn({ children: nodes });
		/** Abschnitt, der alle diese Bausteine enthält, als Name. @param {string[]} slugs */
		const region = (slugs) => {
			const i = main.findIndex((n) => slugs.every((s) => slugsIn(n).has(s)));
			return i >= 0 ? regionName(main[i], i) : '';
		};
		const before = [...main]
			.reverse()
			.find((n) => ![...slugsIn(n)].some((s) => facts.last.includes(s)));
		const notes = perPart.map((p) => {
			const c = top(p);
			if (p.result === 'keine') return { part: p.part, note: 'Lücke' };
			if (p.result === 'vorlage' || !c) return { part: p.part, note: 'steckt in der Vorlage' };
			const inside =
				c.kind === 'template'
					? c.slug === start.name
					: c.kind === 'block'
						? [...slugsIn({ children: outlines.get(c.slug) ?? [] })].every((s) => all.has(s))
						: all.has(c.slug);
			if (inside) {
				const at = region(
					c.kind === 'block'
						? [...slugsIn({ children: outlines.get(c.slug) ?? [] })].filter((x) => x !== 'section')
						: [c.slug]
				);
				return { part: p.part, note: `steckt in der Vorlage${at ? ` (${at})` : ''}` };
			}
			// Der Baustein steht schon im Ergebnis des Teils; nur eine Seite als Teil braucht ein Wort dazu.
			const what = c.kind === 'template' ? `, als Teaser wie Vorlage ${c.slug}` : '';
			return {
				part: p.part,
				note: `ergänzen${before ? ` nach ${regionName(before, main.indexOf(before))}` : ''}${what}`
			};
		});
		return { basis: 'template', name: start.name, lines: skeletonLines(nodes), notes };
	}
	const lead = leadWord();
	const { nodes, notes } = proposeSkeleton({
		title: head.replace(/\s+mit$/i, '').trim() || 'Seitentitel',
		parts: perPart.map((p) => ({
			part: p.part,
			slug: top(p)?.slug,
			kind: top(p)?.kind,
			gap: p.result === 'keine',
			lead: Boolean(lead) && p.part.toLowerCase().includes(lead)
		})),
		facts,
		defs: new Map([...COMPONENTS].map(([slug, e]) => [slug, e.def])),
		outlineOf: (name) => outlines.get(name) ?? []
	});
	return { basis: 'proposal', name: start.name, lines: skeletonLines(nodes), notes };
}

/**
 * Bausatz für eine Seite (wie Astryx' build): genau ein Startpunkt, bis zu zwei Alternativen, bis
 * zu fünf Blocks und sechs Komponenten, je Teil der Idee das Ergebnis der Vorauswahl. Ohne Idee
 * der Ablauf mit den Regeln. Fest und ohne KI, aus denselben Daten wie suggest.
 *
 * Der Startpunkt kommt aus rankPages (suggest.js): Lage im Satz, Feld und Seltenheit der Wörter,
 * dazu die Absicht (`intent`: ganze Seite, ein Teil oder eine Änderung). `start.fit` ist die
 * Passung von 0 bis 1; unter FIT_MIN ist keine Vorlage eine klare Wahl und der Start der
 * Seitenrahmen (`basis: 'fallback'`), denn ein falscher Rahmen ist schlimmer als keiner.
 * `start.reason` sagt in einem Satz, warum. Die Teile werden im Zusammenhang der Start-Vorlage
 * gesucht: Was sie enthält, zählt mehr; ohne Formular ist „Name“ Inhalt, kein Eingabefeld.
 * @param {string} [idea]  was gebaut werden soll; Teile durch Zeilen, Kommas oder Semikolons getrennt
 */
export function build(idea) {
	const text = String(idea ?? '').trim();
	if (!text) return { type: 'playbook', ...PLAYBOOK };
	const templates = listTemplates();
	const pages = templates.filter((t) => t.kind === 'page');
	const blocks = templates.filter((t) => t.kind === 'block');
	const entries = [...COMPONENTS.values()];
	const command = (/** @type {string} */ name) => `zds template ${name}`;

	// Seite: die ganze Idee gegen die Seiten-Vorlagen.
	const plan = rankPages(text, pages, { blocks, entries });
	const chosen = plan.start;
	const startTemplate = chosen ? pages.find((p) => p.name === chosen.name) : undefined;
	const start = chosen
		? {
				name: chosen.name,
				title: startTemplate?.title ?? chosen.name,
				basis: chosen.basis,
				fit: chosen.fit,
				reason: chosen.reason,
				command: command(chosen.name),
				description: startTemplate?.description ?? ''
			}
		: {
				name: 'page',
				title: 'Seitenrahmen',
				basis: 'fallback',
				fit: plan.fit,
				reason: fallbackReason(plan),
				command:
					'zds render page, darin zds render page-header und je Abschnitt zds render section',
				description:
					'Keine Seiten-Vorlage passt. Mit dem Rahmen beginnen und die Abschnitte aus Blocks füllen.'
			};
	const alternatives = plan.ranked
		.filter((h) => h.name !== start.name)
		.slice(0, 2)
		.map((h) => ({ name: h.name, title: h.title, command: command(h.name) }));

	// Teile: je Zeile, Komma oder Semikolon eine eigene Vorauswahl über Komponenten und Blocks, im
	// Zusammenhang der Start-Vorlage. Wörter, die nur die Seite nennen, zählen dabei nicht.
	const context = {
		uses: startTemplate?.uses ?? [],
		// Was fast jede Seite hat (Seitenkopf, Fuß, Sprunglink …), sagt nichts über die Vorlage.
		common: [...COMPONENTS.keys()].filter(
			(slug) => pages.filter((p) => p.uses.includes(slug)).length >= pages.length * 0.75
		),
		describes: startTemplate
			? `${startTemplate.description} ${startTemplate.keywords.join(' ')}`
			: '',
		form:
			FORM_TEXT.test(text) ||
			Boolean(
				startTemplate?.uses.some((slug) => COMPONENTS.get(slug)?.def.category === 'Formular')
			),
		terms: plan.intent === 'page' ? plan.idea.headTerms : []
	};
	const pageWords = new Set(plan.intent === 'page' ? [] : (plan.namedWords[start.name] ?? []));
	/** @param {string} part */
	const ask = (part) => {
		const query = part
			.split(/([^A-Za-zÄÖÜäöüß0-9]+)/)
			.filter((w) => !pageWords.has(w.toLowerCase()))
			.join('');
		const s = suggestFor(query, entries, blocks, { limit: 3, context });
		return { part, query, result: s.result, candidates: s.candidates, knownGaps: s.knownGaps };
	};
	const perPart = (plan.parts.length ? plan.parts : [text])
		.flatMap((part) => splitAnd(part, ask))
		.map((p) => withoutFalseGap(p, pages, start.name))
		.map((p) => (startTemplate ? p : withOverviewBlock(p, blocks, entries, pages)));
	/** @param {(c: any) => boolean} pick @param {number} max */
	const collect = (pick, max) => {
		/** @type {Map<string, any>} */
		const best = new Map();
		for (const p of perPart)
			for (const c of p.candidates.filter(pick))
				if (!best.has(c.slug) || best.get(c.slug).score < c.score)
					best.set(c.slug, { ...c, forPart: p.part });
		return [...best.values()].sort((a, b) => b.score - a.score).slice(0, max);
	};
	const foundBlocks = collect((c) => c.kind === 'block', 5).map((c) => ({
		name: c.slug,
		title: c.name,
		forPart: c.forPart,
		command: command(c.slug)
	}));
	const components = collect((c) => c.kind === 'component' && !FOUNDATION.includes(c.slug), 6).map(
		(c) => ({
			slug: c.slug,
			name: c.name,
			status: c.status,
			forPart: c.forPart,
			command: `zds component ${c.slug} --detail brief`
		})
	);
	// Was die Start-Vorlage selbst beschreibt (Seitenkopf, Bild, Autorin), ist keine Lücke: Es steckt
	// schon drin. Nur wenn die Vorauswahl nichts fand und die Redaktion keine Lücke dazu benennt.
	const startText = (() => {
		const t = pages.find((p) => p.name === start.name);
		return t ? `${t.title} ${t.description} ${t.keywords.join(' ')}`.toLowerCase() : '';
	})();
	for (const p of perPart) {
		if (p.result !== 'keine' || p.knownGaps.length || !startText) continue;
		const words = p.part.toLowerCase().match(/[a-zäöüß]{4,}/g) ?? [];
		const stem = (/** @type {string} */ w) => w.replace(/(innen|in|en|er|e|n|s)$/, '');
		if (words.length && words.every((w) => startText.includes(stem(w)))) p.result = 'vorlage';
	}
	const gaps = perPart
		.filter((p) => p.result === 'keine')
		.map((p) => ({ part: p.part, known: p.knownGaps.map((g) => g.text) }));
	// Vorschläge: was die Start-Vorlage (eine an zeit.de gemessene Seite) enthält, die Idee aber nicht
	// nennt. Nur als Frage an die Person, nie stillschweigend einbauen.
	const covered = new Set([
		...components.map((c) => c.slug),
		...perPart.flatMap((p) => p.candidates.slice(0, 1).map((c) => c.slug))
	]);
	const ideas = (startTemplate?.uses ?? [])
		.filter((slug) => EXTRAS.includes(slug) && !covered.has(slug))
		.slice(0, 4)
		.map((slug) => ({
			slug,
			name: COMPONENTS.get(slug)?.def.name ?? slug,
			reason: `steht auf der Vorlage „${start.title}“ (wie auf zeit.de), in der Idee nicht genannt`
		}));
	const thin = plan.ranked.length + foundBlocks.length + components.length < 3;
	return {
		type: 'kit',
		query: text,
		intent: plan.intent,
		start,
		alternatives,
		blocks: foundBlocks,
		components,
		parts: perPart.map((p) => ({
			part: p.part,
			result: p.result,
			top: p.candidates[0]
				? `${p.candidates[0].kind === 'component' ? '' : `${p.candidates[0].kind} `}${p.candidates[0].slug}`
				: null
		})),
		gaps,
		ideas,
		foundation: FOUNDATION.filter((f) => f !== 'icon'),
		hint: thin
			? 'Wenig gefunden. Das ist eine Wortsuche, keine Deutung: andere Wörter versuchen (zds list, zds template --list) oder die Teile einzeln beschreiben.'
			: null,
		skeleton: kitSkeleton({ intent: plan.intent, head: plan.idea.head, start, perPart }),
		next: 'Mit dem Startpunkt beginnen, Blocks in Abschnitte setzen, Lücken nennen statt nachbauen; dann zds check und zds inspect.'
	};
}

/**
 * Steckbrief einer Vorlage, wie CLI, MCP und Kurzverzeichnis ihn zeigen.
 * @param {import('./types.js').TemplateDef} t
 */
const templateInfo = (t) => ({
	name: t.name,
	title: t.title,
	kind: t.kind ?? (t.uses.includes('page') ? 'page' : 'block'),
	category: t.category ?? '',
	status: t.status ?? 'draft',
	keywords: t.keywords ?? [],
	description: t.description,
	uses: t.uses
});

/** @param {{ kind?: 'page' | 'block' }} [opts] */
export function listTemplates({ kind } = {}) {
	return [...TEMPLATES.values()].map(templateInfo).filter((t) => !kind || t.kind === kind);
}

/**
 * Gerüste aller Vorlagen und die Entscheidungen daraus, einmal je Prozess: Die Vorlagen ändern sich
 * zur Laufzeit nicht.
 * @type {{ index: Map<string, any>, outlines: Map<string, import('./skeleton.js').SkeletonNode[]>, facts: import('./skeleton.js').LayoutFacts } | null}
 */
let skeletonData = null;
function skeletons() {
	if (skeletonData) return skeletonData;
	const index = componentIndex([...COMPONENTS.values()].map((e) => e.def));
	const all = listTemplates();
	const outlines = new Map(all.map((t) => [t.name, outline(template(t.name).html, index)]));
	const facts = layoutFacts(all.map((t) => ({ ...t, nodes: outlines.get(t.name) ?? [] })));
	skeletonData = { index, outlines, facts };
	return skeletonData;
}

/**
 * Entscheidungen, die build für Seiten ohne Vorlage aus den Seiten-Vorlagen liest (Rahmen,
 * Aufmacher, Behälter je Zahl, Section-Varianten je Inhalt, Karussells, was am Ende steht).
 */
export const layoutDecisions = () => skeletons().facts;

/**
 * @param {string} name
 * @param {{ document?: boolean, skeleton?: boolean }} [opts]  skeleton: dazu das Gerüst als Zeilen
 *   (Bausteine mit Varianten, Stellen, Zähler; höchstens etwa 35 Zeilen)
 */
export function template(name, { document: asDocument = false, skeleton = false } = {}) {
	const t = TEMPLATES.get(String(name ?? ''));
	if (!t)
		throw new ZdsError(
			'ERR_UNKNOWN_TEMPLATE',
			`Kein Template „${name}“.`,
			similar(String(name ?? ''), [...TEMPLATES.keys()])
		);
	// block(name): eine andere Vorlage (meist ein Block) einsetzen, damit es jede Kombination nur einmal gibt.
	const html = t.build({
		render: (slug, values) => render(slug, withPlaceholders(slug, values)),
		nest,
		block: (/** @type {string} */ other) => template(other).html
	});
	return {
		...templateInfo(t),
		html,
		// Die häufigste Stolperfalle beim Umbauen einer Vorlage steht gleich dabei.
		notes: html.includes('<h1 class="z-header__area')
			? [
					'Die h1 dieser Seite ist das Logo im Seitenkopf. Kommt ein sichtbarer Seitentitel dazu (page-header, article-header), den Seitenkopf mit logoHeading=false rendern: im Markup <h1 class="z-header__area z-header__area--logo"> … </h1> zu <div> machen.'
				]
			: [],
		...(asDocument ? { document: pageDocument(html, { title: t.title }) } : {}),
		...(skeleton ? { skeleton: skeletonLines(skeletons().outlines.get(t.name) ?? []) } : {})
	};
}

/** Deutsche Wörter für die Platzhalter der häufigsten Beispiel-Eigenschaften; sonst der Name der Eigenschaft. */
const PLACEHOLDER_WORDS = {
	kicker: 'Kicker',
	title: 'Titel',
	summary: 'Anriss',
	summaryText: 'Zusammenfassung',
	author: 'Autorin',
	date: 'Datum',
	published: 'Veröffentlicht am',
	time: 'Uhrzeit',
	commentCount: 'Anzahl',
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
	magazinTitle: 'Titel des Magazins'
};

/**
 * In Vorlagen stehen Beispiel-Vorgaben (example: true) als eckige Platzhalter: „[Autorin]“ statt
 * „Anna Beispiel“. Sonst übernehmen Agenten die Beispieltexte mit der Vorlage; auf 25 von 30
 * gebauten Seiten standen sie noch. Gesetzte Werte bleiben, Listen wie topicLinks auch.
 * @param {string} slug @param {Record<string, unknown>} [values]
 */
function withPlaceholders(slug, values = {}) {
	const def = COMPONENTS.get(slug)?.def;
	if (!def) return values;
	const out = { ...values };
	for (const [key, p] of Object.entries(def.props))
		if (p.type === 'text' && p.example && !(key in out) && !String(p.default).includes('|'))
			out[key] =
				`[${PLACEHOLDER_WORDS[/** @type {keyof typeof PLACEHOLDER_WORDS} */ (key)] ?? key}]`;
	return out;
}

/**
 * Ganzes HTML-Dokument um ein Markup: <head> mit Hausschriften, Tokens und Stylesheet, das Skript für das Verhalten
 * und ein Sprite mit genau den Icons, die das Markup nutzt. Agenten setzen das sonst von Hand
 * zusammen und vergessen ein Teil oder schneiden das Sprite ab. Das Sprite steht am Ende von <body>,
 * damit der Skip Link das Erste bleibt.
 * @param {string} html @param {{ title?: string, base?: string }} [opts]  base: Pfad zu dist/, relativ zur Seite
 */
export function pageDocument(
	html,
	{ title = '[Seitentitel]', base = 'node_modules/@zeitonline/zds/dist' } = {}
) {
	const names = [...new Set([...html.matchAll(/href="#svg-([\w-]+)"/g)].map((m) => m[1]))];
	return [
		'<!doctype html>',
		'<html lang="de">',
		'<head>',
		'\t<meta charset="utf-8">',
		'\t<meta name="viewport" content="width=device-width, initial-scale=1">',
		`\t<title>${title}</title>`,
		`\t<link rel="stylesheet" href="${base}/fonts.css">`,
		`\t<link rel="stylesheet" href="${base}/tokens.css">`,
		`\t<link rel="stylesheet" href="${base}/zds.css">`,
		`\t<script type="module" src="${base}/behaviors.js"></script>`,
		'</head>',
		'<body>',
		html,
		names.length ? iconSprite({ names }) : '',
		'</body>',
		'</html>'
	]
		.filter((l) => l !== '')
		.join('\n');
}

/**
 * Vorlage für eine neue Komponente (schreibt nichts — das tut `zds new`).
 * @param {string} slug  Kleinbuchstaben mit Bindestrich, z. B. 'fact-box'
 * @param {{ name?: string, category?: string }} [opts]
 */
export function newComponent(slug, { name, category } = {}) {
	const s = String(slug ?? '').trim();
	if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(s))
		throw new ZdsError(
			'ERR_INVALID_SLUG',
			`„${s}“ geht nicht als Name: nur Kleinbuchstaben, Ziffern und Bindestriche, z. B. fact-box.`
		);
	if (COMPONENTS.has(s))
		throw new ZdsError(
			'ERR_COMPONENT_EXISTS',
			`Die Komponente „${s}“ gibt es schon. Bestehende ergänzen oder einen anderen Namen wählen.`
		);
	return {
		slug: s,
		dir: `src/components/${s}`,
		files: scaffold({ slug: s, name, category, date: new Date().toISOString().slice(0, 10) })
	};
}

/**
 * @param {string} html  HTML; reines CSS geht auch (wird wie ein <style>-Block geprüft)
 * @param {{ type?: 'html' | 'css' }} [opts]  Dateiart; ohne Angabe geraten
 */
export function check(html, { type } = {}) {
	const text = String(html ?? '');
	// CSS ohne Zeilenumbruch einwickeln, damit Zeilen stimmen. Ohne Angabe gilt als CSS, was
	// Regeln, aber kein Tag enthält.
	const css = type ? type === 'css' : !text.includes('<') && text.includes('{');
	const input = css ? `<style>${text}</style>` : text;
	return checkMarkup(
		input,
		[...COMPONENTS.values()].map((e) => e.def),
		TOKENS,
		privateVars(),
		new Map(listIcons().map((i) => [i.name, i.kind])),
		iconPaths()
	);
}

/** @type {Set<string> | undefined} */
let iconPathCache;
/** Pfade aller Icons des Pakets: Daran erkennt check ein Icon, das als ganzes SVG eingefügt ist. */
function iconPaths() {
	if (iconPathCache) return iconPathCache;
	iconPathCache = new Set(
		listIcons().flatMap((i) =>
			[...icon(i.name, { group: i.group }).svg.matchAll(/\sd="([^"]+)"/g)].map((m) => pathKey(m[1]))
		)
	);
	return iconPathCache;
}

/** @type {Map<string, string> | undefined} */
let privateCache;
/** Eigene Variablen der Komponenten ohne --z- vorn: interne Werte, nicht zum Überschreiben. */
function privateVars() {
	if (privateCache) return privateCache;
	privateCache = new Map();
	for (const { def, css } of COMPONENTS.values())
		for (const [, name] of css
			.replace(/\/\*[\s\S]*?\*\//g, '')
			.matchAll(/(?:^|[;{\s])(--(?!z-)[\w-]+)\s*:/g))
			if (!privateCache.has(name)) privateCache.set(name, def.name);
	return privateCache;
}

/**
 * Anleitung für KI-Assistenten (`zds guide`, dist/AGENTS.md).
 * @param {{ run?: string }} [opts]  run: Aufruf der CLI in diesem Projekt
 */
export function guide({ run = 'npx zds' } = {}) {
	return guideText({
		run,
		name: PACKAGE.name,
		version: PACKAGE.version,
		components: usableComponents(),
		templates: listTemplates(),
		docs: listDocs(),
		rules: [
			...[...COMPONENTS.values()]
				.filter(({ def }) => def.status !== 'test')
				.flatMap(({ def }) => def.rules),
			...MARKUP_RULES
		],
		styleRules: STYLE_RULES,
		colorTokens: colorTokenUsage(),
		tokenCount: TOKENS.length
	});
}

/** Komponenten für Anleitung und Index: ohne Test-Komponenten, die nur den Aufbau zeigen. */
const usableComponents = () => listComponents().filter((c) => c.status !== 'test');

/**
 * Wofür die Komponenten jeden Farb-Token nutzen (Eigenschaften im CSS) — gelesen, nicht
 * eingetragen. So sieht ein Agent, dass text-100 Schrift färbt, ohne den Wert zu kennen.
 */
function colorTokenUsage() {
	/** @type {Map<string, Set<string>>} */
	const used = new Map();
	for (const { def, css } of COMPONENTS.values()) {
		if (def.status === 'test') continue;
		for (const group of componentTokens(css))
			for (const t of group.tokens)
				if (t.name.startsWith('--z-ds-color-'))
					for (const p of t.properties) used.set(t.name, (used.get(t.name) ?? new Set()).add(p));
	}
	return [...used]
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([name, props]) => ({ name, properties: [...props].sort() }));
}

/**
 * Kurzverzeichnis für die AGENTS.md eines Projekts (`zds index`); mit `existing` gleich in den
 * bisherigen Inhalt der Datei eingesetzt.
 * @param {{ run?: string, existing?: string }} [opts]
 */
export function index({ run = 'npx zds', existing } = {}) {
	const block = indexText({ run, components: usableComponents(), templates: listTemplates() });
	return existing === undefined ? block : mergeIndex(existing, block);
}

/**
 * Hook für Claude Code (`zds hook`): Befehl und die Einstellungen, in die er eingesetzt wird.
 * @param {{ run?: string, settings?: Record<string, any> }} [opts]
 */
export function hook({ run = 'npx zds', settings = {} } = {}) {
	const command = hookCommand({ run });
	return { command, ...mergeHook(settings, command) };
}

/**
 * Seite ansehen: in Chrome bei 320 und 1280 px öffnen, seitlichen Überlauf messen, fotografieren.
 * Ergänzt check um das, was nur im Browser sichtbar wird. Paketpfade zeigen auf dieses dist/.
 * @param {string} html  ganze Seite oder Ausschnitt
 * @param {{ baseDir?: string, widths?: number[] }} [opts]  baseDir: Ordner für relative Pfade
 */
export function inspect(html, { baseDir = process.cwd(), widths = [320, 1280] } = {}) {
	const chrome = findChrome();
	if (!chrome)
		throw new ZdsError(
			'ERR_NO_BROWSER',
			'Zum Ansehen braucht es Chrome oder Chromium. Pfad mit der Umgebungsvariable CHROME setzen.'
		);
	const dist = join(ROOT, 'dist');
	if (!existsSync(join(dist, 'zds.css')))
		throw new ZdsError('ERR_NOT_BUILT', 'dist/ fehlt: erst npm run build.');
	const { outDir, views } = inspectPage({
		html: String(html ?? ''),
		baseDir,
		dist,
		widths,
		chrome
	});
	/** @type {import('./types.js').Finding[]} */
	const findings = views
		.filter((v) => v.overflow)
		.map((v) => ({
			rule: 'view/overflow',
			level: 'error',
			message: `Bei ${v.width} px läuft die Seite seitlich über (${v.pageWidth} px breit).`,
			suggestion: v.causes.length
				? `${v.start.length ? `Beginnt in ${v.start[0].parent} (display: ${v.start[0].display}): ${v.start.map((c) => `${c.element} (${c.width} px)`).join(', ')} sind zu breit${/grid/.test(v.start[0].display) ? '; Spalten mit minmax(0, 1fr) statt 1fr' : ''}. ` : ''}Zu breit darin: ${v.causes.map((c) => `${c.element} (${c.width} px)`).join(', ')}. Bilder mit max-width: 100%, Grid- und Flex-Kinder mit min-width: 0, keine festen Breiten.`
				: 'Feste Breiten suchen; Bilder mit max-width: 100%, Grid- und Flex-Kinder mit min-width: 0.'
		}));
	const fonts = [...new Set(views.flatMap((v) => v.fonts))];
	return { ok: findings.length === 0, findings, views, outDir, houseFonts: fonts.length > 0 };
}

/** Inhalt in das Gerüst eines Layout-Bausteins setzen; Markup entsteht in instantiate.js. */
export { nest };

/** Dateien, die check lesen kann (Hook und Ordner-Prüfung). */
export { HOOK_FILES };

/** Dateiart nach Endung: .css ist CSS, alles andere Markup. @param {string} file */
export const typeOf = (file) => (/\.css$/i.test(file) ? 'css' : 'html');

/**
 * Prüfung für den Hook: Aus der Meldung von Claude Code (JSON auf stdin) die bearbeitete Datei
 * nehmen. null, wenn es keine Datei ist, die `check` lesen kann.
 * @param {string} input  JSON des Hooks
 * @param {(file: string) => string} read
 */
export function hookCheck(input, read) {
	let file;
	try {
		file = JSON.parse(input)?.tool_input?.file_path;
	} catch {
		return null;
	}
	if (typeof file !== 'string' || !HOOK_FILES.test(file)) return null;
	return { file, ...check(read(file), { type: typeOf(file) }) };
}

/**
 * Die mitgelieferten Agenten (Kontroll-Agent, Vorschlags-Agent): Auftrag als Text und als Datei
 * für Claude Code (.claude/agents/<name>.md).
 * @param {{ run?: string }} [opts]
 */
export function agents({ run = 'npx zds' } = {}) {
	return agentSpecs({ run }).map((spec) => ({
		...spec,
		file: `${spec.name}.md`,
		content: agentFile(spec)
	}));
}

/**
 * Eintrag für die Liste der Lücken (Elemente ohne passenden Baustein), mit den nächstliegenden
 * Kandidaten aus der Vorauswahl. Schreibt nichts, das tut `zds gap` auf Wunsch der Person.
 * @param {string} element
 * @param {{ context?: string, date?: string }} [opts]
 */
export function gapEntry(
	element,
	{ context = '', date = new Date().toISOString().slice(0, 10) } = {}
) {
	const text = String(element ?? '').trim();
	if (!text)
		throw new ZdsError('ERR_NO_INPUT', 'Element fehlt, z. B. zds gap "Karussell mit Bildern".');
	const s = suggest(`${text} ${context}`);
	const nearest = s.candidates.length
		? s.candidates.map((c) => `\`${c.slug}\` (${c.confidence})`).join(', ')
		: 'keiner';
	const markdown = [
		`## ${text}`,
		'',
		`- Datum: ${date}`,
		context ? `- Wo und wofür: ${context}` : null,
		`- Nächste Kandidaten: ${nearest}`,
		...s.knownGaps.map((g) => `- Schon bekannt (aus \`${g.source}\`): ${g.text}`),
		'- Entscheidung: offen (Wunsch an das Designsystem, vorhandenen Baustein anpassen oder bewusst eigene Lösung)',
		''
	]
		.filter((l) => l !== null)
		.join('\n');
	return { element: text, context, nearest: s.candidates.map((c) => c.slug), markdown };
}

/** Regeln, die jeder Entwurf aus imagine einhält; check prüft die mit Klammer-Kürzel. */
const DRAFT_RULES = [
	'Name englisch in Kleinbuchstaben mit Bindestrich (stock-ticker), keine bestehende Komponente.',
	'Wurzel mit class="z-<name>" und data-zds-draft="<name>"; Teile als z-<name>__teil, Varianten als z-<name>--wert (zds/draft).',
	'Zuerst aus vorhandenen Bausteinen zusammensetzen (Markup aus render); Neues nur für das, was es nicht gibt.',
	'Nur Tokens, keine festen Farben, Abstände oder Schriftgrößen; Rollen-Tokens vor Grundfarben (style/…).',
	'Bedeutung nie nur über Farbe (steigend/fallend auch als Pfeil oder Wort); Kontrast aus den Rollen-Tokens.',
	'Bedienbar mit Tastatur, sichtbarer Fokus; Bewegung pausierbar und bei prefers-reduced-motion aus.',
	'Sichtbar Deutsch, Bezeichner englisch. Im Bericht als Entwurf nennen; ins System erst nach Freigabe durch das Team.'
];

/**
 * Bauauftrag für ein Element, das es im System nicht gibt (Entscheidung Sören 28.11.2026): Das
 * Paket entwirft nicht selbst, es gibt dem Assistenten die Grenzen vor. Bausteine zum
 * Zusammensetzen, passende Tokens, Regeln und die Kennzeichnung; check erkennt den Entwurf
 * (data-zds-draft) und meldet ihn immer.
 * @param {string} idea  was das Element können soll
 */
export function imagine(idea) {
	const text = String(idea ?? '').trim();
	if (!text)
		throw new ZdsError(
			'ERR_NO_INPUT',
			'Beschreibung fehlt, z. B. zds imagine "Börsenticker: Kurse mit Veränderung als laufendes Band".'
		);
	const s = suggest(text);
	// Gibt es die Komponente schon eindeutig, ist kein Entwurf nötig.
	if (s.result === 'eindeutig')
		return {
			type: 'exists',
			idea: text,
			component: s.candidates[0].slug,
			text: `Dafür gibt es schon eine Komponente: ${s.candidates[0].slug}. Keinen Entwurf bauen, zds component ${s.candidates[0].slug} lesen.`
		};
	const parts = text
		.split(/:|,|;| mit | und /)
		.map((p) => p.trim())
		.filter((p) => p.length > 2);
	/** @type {Map<string, { slug: string, name: string, forPart: string }>} */
	const compose = new Map();
	for (const part of parts.length ? parts : [text])
		for (const c of suggestFor(part, [...COMPONENTS.values()], [], { limit: 2 }).candidates)
			if (c.kind === 'component' && !compose.has(c.slug))
				compose.set(c.slug, { slug: c.slug, name: c.name, forPart: part });
	const roleTokens = tokens().filter((t) => t.tier === 'rolle' && !t.name.endsWith('--rgb'));
	const group = (/** @type {RegExp} */ re) =>
		roleTokens
			.filter((t) => re.test(t.name))
			.map((t) => ({ name: t.name, use: t.use ?? t.purpose ?? '' }));
	return {
		type: 'draft-brief',
		idea: text,
		knownGaps: s.knownGaps.map((g) => g.text),
		// Erst prüfen, ob eine davon passt; ein Entwurf nur, wenn keine es tut.
		existing: s.candidates.map((c) => ({ slug: c.slug, confidence: c.confidence })),
		basics: 'icon (Pfeile, Symbole), text-button, button; zum Anordnen section, stack, grid',
		compose: [...compose.values()].slice(0, 6),
		tokens: {
			text: group(/color-text-/),
			surface: group(/color-background-/),
			border: group(/color-border-/),
			space: group(/-space-(x*s|m|x*l)$/),
			type: group(/fontsize-(12|14|16|18|20|22)$|lineheight/)
		},
		rules: DRAFT_RULES,
		// Wie es aussehen soll: der Geschmack von zeit.de (taste.js), mit den Prüfungen dazu.
		taste: tasteLines(),
		markup:
			'<div class="z-<name>" data-zds-draft="<name>" role="…" aria-label="…">…</div> (Teile aus render einsetzen, eigenes CSS in <style> nur mit Tokens)',
		next: 'Entwurf bauen, dann zds check (meldet den Entwurf, prüft Tokens und Barrierefreiheit) und zds inspect; im Bericht als Entwurf mit Vorschlag nennen. Auf Wunsch der Person mit zds gap festhalten.'
	};
}

/** Skill-Datei (SKILL.md) als Text. @param {{ run?: string }} [opts] */
export const skill = ({ run = 'npx zds' } = {}) => skillText({ run });

/** Auftrag zum Kopieren, mit dem ein Assistent das Designsystem einrichtet (Startseite der Doku). */
export const setupPrompt = () => setupPromptText({ name: PACKAGE.name });

export function manifest() {
	return {
		apiVersion: 1,
		name: 'zds',
		package: PACKAGE.name,
		version: PACKAGE.version,
		description:
			'CLI des ZEIT-Designsystems. Jede Ausgabe gibt es mit --json als { type, data }; Fehler als { error, code, suggestions }.',
		globalOptions: GLOBAL_OPTIONS,
		commands: COMMANDS,
		errorCodes: ERROR_CODES,
		responseTypes: [...new Set(COMMANDS.map((c) => c.responseType).filter(Boolean))]
	};
}

/** Komponenten, deren Klassen im Standard-Markup einer Komponente stecken (für Einbinden und add). */
export { requiredComponents } from './markdown.js';
