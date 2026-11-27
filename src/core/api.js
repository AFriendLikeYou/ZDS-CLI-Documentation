// @ts-check
/**
 * Programmatische API — die gemeinsame Grundlage von CLI, MCP-Server, Build
 * und Doku-Site. Was hier nicht steht, kann keine Oberfläche anbieten.
 *
 *   import { component, render, check } from '@zeitonline/zds/api';
 */
import { COMMANDS, DEFAULT_DETAIL, DETAILS, ERROR_CODES, GLOBAL_OPTIONS } from '../cli/commands.js';
import { anatomy, componentTokens } from './anatomy.js';
import { allowedClasses, checkMarkup, MARKUP_RULES } from './check.js';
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
import { suggestFor } from './suggest.js';
import { findChrome, inspectPage } from './inspect.js';
import { agentFile, agentSpecs } from './agents.js';
import { ZdsError, similar } from './errors.js';
import { examples, instantiate, instantiateState, matrix } from './instantiate.js';
import {
	aliasesOf,
	componentMarkdown,
	editorialSections,
	examplesFor,
	factsOf
} from './markdown.js';
import { buildSprite, ICON_GROUPS, iconMarkup } from './icons.js';
import { COMPONENTS, DOCS, ICONS, PACKAGE, ROOT, TEMPLATES, TOKENS, ZEITDE } from './registry.js';
import { motionDeclarations } from './motion.js';
import { scaffold } from './scaffold.js';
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
 * @param {string} slug
 * @param {Record<string, string|number|boolean>} [values]
 * @param {{ state?: string }} [opts]
 */
export function render(slug, values = {}, { state } = {}) {
	const { def } = entry(slug);
	return state
		? instantiateState(def, state, values).replace(/ zds-force-\w+/g, '')
		: instantiate(def, values);
}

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
	return suggestFor(text, [...COMPONENTS.values()], [...TEMPLATES.values()], { limit });
}

/**
 * Tokens mit Ebene und Zweck. Ebene „rolle“: nach Bedeutung benannt (Text, Fläche, Linie …) und
 * erste Wahl. Ebene „palette“: Grundfarben ohne Bedeutung, nur wenn keine Rolle passt.
 * @param {{ purpose?: string, query?: string }} [opts]
 */
export function tokens({ purpose, query } = {}) {
	const list = TOKENS.map((t) => ({ ...t, ...tokenRole(t.name) }));
	const q = String(query ?? '').toLowerCase();
	return list.filter(
		(t) =>
			(!purpose || t.purpose.toLowerCase() === String(purpose).toLowerCase()) &&
			(!q || t.name.includes(q) || t.purpose.toLowerCase().includes(q))
	);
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
		[/^border-radius-/, 'Rundung', 'rolle']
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
	if (!names?.length) return buildSprite(ICONS.icons);
	const ids = ICONS.icons.filter((i) => i.spriteId).map((i) => /** @type {string} */ (i.spriteId));
	const wanted = names.map((n) => (n.startsWith('svg-') ? n : `svg-${n}`));
	const unknown = wanted.find((id) => !ids.includes(id));
	if (unknown)
		throw new ZdsError(
			'ERR_UNKNOWN_ICON',
			`Kein Icon im Sprite: ${unknown.slice(4)}`,
			similar(
				unknown.slice(4),
				ids.map((id) => id.slice(4))
			)
		);
	return buildSprite(ICONS.icons, { only: wanted });
}
export const iconsVersion = () => ICONS.version;

export function listTemplates() {
	return [...TEMPLATES.values()].map(({ name, title, description, uses }) => ({
		name,
		title,
		description,
		uses
	}));
}

/** @param {string} name */
export function template(name) {
	const t = TEMPLATES.get(String(name ?? ''));
	if (!t)
		throw new ZdsError(
			'ERR_UNKNOWN_TEMPLATE',
			`Kein Template „${name}“.`,
			similar(String(name ?? ''), [...TEMPLATES.keys()])
		);
	const html = t.build({ render: (slug, values) => render(slug, values) });
	return { name: t.name, title: t.title, description: t.description, uses: t.uses, html };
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
		TOKENS
	);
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
 * Seite ansehen: in Chrome bei 360 und 1280 px öffnen, seitlichen Überlauf messen, fotografieren.
 * Ergänzt check um das, was nur im Browser sichtbar wird. Paketpfade zeigen auf dieses dist/.
 * @param {string} html  ganze Seite oder Ausschnitt
 * @param {{ baseDir?: string, widths?: number[] }} [opts]  baseDir: Ordner für relative Pfade
 */
export function inspect(html, { baseDir = process.cwd(), widths = [360, 1280] } = {}) {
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
