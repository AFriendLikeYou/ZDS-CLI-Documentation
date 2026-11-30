// @ts-check
/**
 * Programmatische API — die gemeinsame Grundlage von CLI, MCP-Server, Build
 * und Doku-Site. Was hier nicht steht, kann keine Oberfläche anbieten.
 *
 *   import { component, render, check } from '@zeitonline/zds/api';
 */
import { RECIPES, recipeForTemplate } from '../templates/recipes.js';
import { COMMANDS, DEFAULT_DETAIL, DETAILS, ERROR_CODES, GLOBAL_OPTIONS } from '../cli/commands.js';
import { anatomy, componentTokens } from './anatomy.js';
import { missingAssets } from './assets-check.js';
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
import { parse as parseHtml } from 'node-html-parser';
import { join } from 'node:path';
import { FIT_MIN, queryTerms, rankPages, stemsOf, suggestFor } from './suggest.js';
import {
	componentIndex,
	layoutFacts,
	outline,
	proposeSkeleton,
	skeletonLines,
	formFields as formSkeleton,
	flowControl,
	skeletonPlan,
	countOf
} from './skeleton.js';
import { DEFAULT_WIDTHS, findChrome, inspectPage, inspectPageAsync } from './inspect.js';
import { agentFile, agentSpecs } from './agents.js';
import { ZdsError, similar } from './errors.js';
import {
	conditionText,
	examples,
	ignoredValues,
	instantiate,
	instantiateState,
	matrix,
	nest,
	normalizeValues,
	onlyWithMet
} from './instantiate.js';
import {
	aliasesOf,
	componentMarkdown,
	editorialSections,
	examplesFor,
	factsOf
} from './markdown.js';
import { shortenPath, buildSprite, ICON_GROUPS, iconMarkup } from './icons.js';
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
import { themeContract as buildContract, themeContractDoc } from './theme-contract.js';
import { usageOf, usageText } from './usage.js';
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
		level: def.level,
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
		level: def.level,
		status: def.status,
		// Doc Spec: Veraltetes nennt seinen Nachfolger.
		...(def.replacedBy ? { replacedBy: def.replacedBy } : {}),
		// Entwürfe ohne Figma-Vorlage (29.11.): sichtbar markiert, mit Erinnerung.
		...(def.proposal ? { proposal: def.proposal } : {}),
		summary: def.summary,
		props: def.props,
		files: {
			css: `dist/components/${def.slug}/${def.files.css}`,
			...(def.files.js ? { js: `dist/components/${def.slug}/${def.files.js}` } : {})
		},
		provenance: def.provenance
	};
	// Bedienung in einer Zeile auf jeder Stufe: ob ein Knopf etwas tut, steht so schon in brief.
	const note = behaviorNote(def.slug);
	if (note) data.behaviorNote = note;
	const { decide, guide } = editorialSections(e.md);
	const sections = level === 'brief' ? decide : [...decide, ...guide];
	data.guidance = sections.map((s) => ({
		title: s.title,
		text: s.text.replace(/^## .+\n+/, '')
	}));
	if (level === 'brief') return data;
	data.examples = examplesFor(def, level);
	// Doc Spec: je Regel, ob zds check sie prüft oder ob der Agent selbst darauf achten muss.
	data.rules = def.rules.map(({ id, level: l, text, check }) => ({
		id,
		level: l,
		text,
		checkedBy: check ? 'zds check' : 'selbst beachten'
	}));
	data.a11y = def.a11y;
	data.states = def.states;
	// Was Klick und Tasten bewirken (source: paket, zeit.de oder beides), belegt im Skript.
	if (def.behavior) data.behavior = def.behavior;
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
/**
 * Nur die Bedienung eines Bausteins, kurz: was Klick und Taste im Paket bewirken, was fehlt.
 * Für Berichte („Bedienung“) und zum schnellen Nachsehen, ohne die ganze Doku zu laden.
 * @param {string} slug
 */
export function behaviorDoc(slug) {
	const data = component(slug, { detail: 'compact' });
	const behavior = /** @type {any} */ (data).behavior;
	if (!behavior)
		return `${data.slug}: keine Bedienung beschrieben (kein Skript im Paket; es gilt das Verhalten des Browsers für Links, Knöpfe und Felder).`;
	const own = behavior.entries.filter((/** @type {any} */ e) => e.source !== 'zeit.de');
	const missing = behavior.entries.filter((/** @type {any} */ e) => e.source === 'zeit.de');
	return [
		`${data.slug}: Bedienung`,
		...own.map(
			(/** @type {any} */ e) =>
				`- ${e.trigger} → ${e.effect}${e.keys?.length ? ` (Tasten: ${e.keys.map((/** @type {string} */ k) => (k === ' ' ? 'Leertaste' : k)).join(', ')})` : ''}`
		),
		...(own.length ? [] : ['- Das Paket bringt kein Skript mit.']),
		...(missing.length
			? [
					'Nur auf zeit.de, im Paket nicht:',
					...missing.map((/** @type {any} */ e) => `- ${e.trigger} → ${e.effect}`)
				]
			: []),
		...(behavior.notHandled?.length
			? ['Nicht abgedeckt:', ...behavior.notHandled.map((/** @type {string} */ n) => `- ${n}`)]
			: [])
	].join('\n');
}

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

/** Bausteine mit eigenem Skript (Wurzelklasse → Definition), für eingebettete Bausteine. */
const scriptedRoots = () =>
	[...COMPONENTS.values()].filter((c) => c.def.files.js).map((c) => c.def);

/**
 * Bedienung in einer Zeile, für brief und --props: ob ein Skript dabei ist und was die Seite selbst
 * verdrahten muss. null, wenn der Baustein nichts zu bedienen hat (nur Links und Felder des Browsers).
 * @param {string} slug
 * @returns {string | null}
 */
export function behaviorNote(slug) {
	const { def } = entry(slug);
	const own = (def.behavior?.entries ?? []).filter((b) => b.source !== 'zeit.de');
	const open = (def.behavior?.notHandled ?? []).map((n) =>
		n.replace(/^Kein Skript im Paket:\s*/i, '')
	);
	// Bausteine mit Skript im Markup (teaser enthält follow-button, podcast-player den Audio Player).
	const html = render(slug);
	const inner = scriptedRoots()
		.filter((d) => d.slug !== slug && new RegExp(`class="${d.root}[ "]`).test(html))
		.map((d) => d.name);
	const more = (/** @type {string[]} */ list) =>
		list.length > 1 ? ` (dazu ${list.length - 1} weitere: zds component ${slug} --behavior)` : '';
	if (def.files.js || own.length) {
		const first = own[0] ? `${own[0].trigger} → ${own[0].effect}` : 'siehe --behavior';
		return `Skript dabei (dist/behaviors.js): ${first}${more(own)}.${open.length ? ` Selbst verdrahten: ${open[0]}${more(open)}.` : ''}`;
	}
	if (open.length)
		return `Kein Skript: ${open[0]}${more(open)}.${inner.length ? ` Skript dabei für ${inner.join(', ')}.` : ''}`;
	if (inner.length) return `Skript dabei für ${inner.join(', ')} (dist/behaviors.js).`;
	return null;
}

/** Erster Satz einer Beschreibung, höchstens 80 Zeichen. „z. B.“ und „etwa“ beenden keinen Satz. */
function firstSentence(/** @type {string} */ text) {
	const m = /^.*?[^A-Zz]\.(?=\s+[A-ZÄÖÜ„(])|^.*?[!?](?=\s)/.exec(text);
	let s = (m ? m[0] : text).trim();
	// Lange Sätze bis zum ersten Semikolon: Die Hauptsache steht davor, der Zusatz in der Beschreibung.
	const head = /^(.{24,}?);\s/.exec(s);
	if (s.length > 80 && head) s = `${head[1]}.`;
	return s.length > 80 ? `${s.slice(0, 78).replace(/\s+\S*$/, '')} …` : s;
}

/**
 * Form einer Liste für --props: im Bauplan als Array, als Text mit „;“ und „|“ (listEntries).
 * @param {string[]} fields  Namen der Felder je Eintrag
 */
export const listShape = (fields) =>
	fields.length > 1
		? `[["${fields.join('", "')}"], …] oder als Text „${fields.join('|')}; …“`
		: `["${fields[0]}", …] oder als Text „${fields[0]}; …“`;

/**
 * Werte für einen Bauplan, je Eigenschaft eine Zeile: Name, erlaubte Werte (Auswahl mit ihrem
 * Etikett), Vorgabe, Bedingung (onlyWith), Beispielhinweis und der erste Satz der Beschreibung.
 * Dazu die Bedienung in einer Zeile. Quelle für `zds component <slug> --props` und MCP detail props.
 * @param {string} slug
 */
export function propsDoc(slug) {
	const { def } = entry(slug);
	const short = (/** @type {unknown} */ v) => {
		const t = String(v ?? '');
		return t.length > 48 ? `${t.slice(0, 45)} …` : t;
	};
	// Auch technische Werte (id, href): Im Playground haben sie keinen Regler, im Bauplan braucht man sie.
	// In Runde 7 änderte ein Agent ein Link-Ziel im HTML, weil die Liste href verschwieg.
	const props = Object.entries(def.props).map(([name, p]) => {
		const condition = conditionText(p, def);
		const values =
			p.type === 'enum'
				? Object.entries(p.options)
						.map(
							([o, opt]) =>
								// Etikett nur, wenn es mehr sagt als der Wert (nicht „H2“ zu h2, „Default“ zu default).
								`${o}${o === p.default ? '*' : ''}${opt.label && opt.label.toLowerCase() !== o.toLowerCase() ? ` (${opt.label})` : ''}`
						)
						.join(' | ')
				: p.type === 'boolean'
					? `true | false (Vorgabe ${p.default})`
					: p.type === 'text' && p.list
						? `Liste ${listShape(p.list)}${p.example ? ' (Beispiel, ersetzen)' : ''}`
						: `Text${p.length ? `, bis ${p.length.max} Zeichen` : ''}${p.default ? `, z. B. „${short(p.default)}“` : ''}${p.example ? ' (Beispiel, ersetzen)' : ''}`;
		const line = `${name}: ${values}${condition ? ` (nur mit ${condition})` : ''} — ${firstSentence(p.description)}`;
		return {
			name,
			type: p.type,
			default: p.default,
			...(p.type === 'enum' ? { values: Object.keys(p.options) } : {}),
			...(p.type === 'text' && p.list ? { list: p.list } : {}),
			...(condition ? { onlyWith: condition } : {}),
			...(p.type === 'text' && p.example ? { example: true } : {}),
			summary: firstSentence(p.description),
			line
		};
	});
	const behavior = behaviorNote(slug);
	const text = [
		`${def.slug} — Werte für values (* = Vorgabe):`,
		...props.map((p) => p.line),
		...(behavior ? [`Bedienung: ${behavior}`] : [])
	].join('\n');
	return { slug: def.slug, behavior, props, text };
}

export function componentDoc(slug, { detail = DEFAULT_DETAIL } = {}) {
	const e = entry(slug);
	const level = assertDetail(detail);
	const md = componentMarkdown(e, level);
	const behavior = e.def.behavior;
	// brief: Bedienung als eine Zeile unter dem Status, damit vor dem Bauen klar ist, ob ein Knopf
	// etwas tut (Gutachten 30.11.: bookmark, stepper, modal, box sahen nur nach Bedienung aus).
	if (level === 'brief') {
		const note = behaviorNote(slug);
		return note ? md.replace(/^(Status: .*)$/m, (line) => `${line}\n\nBedienung: ${note}`) : md;
	}
	if (!behavior) return md;
	// Bedienung vor der Barrierefreiheit: welche Taste was tut und was die Seite selbst verdrahten muss.
	const source = { paket: 'Paket', 'zeit.de': 'nur zeit.de', beides: 'Paket und zeit.de' };
	const lines = ['## Bedienung', ''];
	if (behavior.entries.length)
		lines.push(
			'Quelle „Paket“: tut das Skript des Pakets (dist/behaviors.js). „nur zeit.de“: fehlt im Paket.',
			'',
			'| Auslöser | Wirkung | Tasten | Quelle |',
			'|---|---|---|---|',
			...behavior.entries.map(
				(b) =>
					`| ${b.trigger} | ${b.effect} | ${(b.keys ?? []).map((k) => (k === ' ' ? 'Leertaste' : k)).join(', ')} | ${source[b.source]} |`
			),
			''
		);
	if (behavior.notHandled?.length)
		lines.push('Nicht abgedeckt:', '', ...behavior.notHandled.map((n) => `- ${n}`), '');
	return md.replace(/^## Barrierefreiheit$/m, () => `${lines.join('\n')}\n## Barrierefreiheit`);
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

/** @param {string} slug @param {object} [values] Werte für alle Zellen, etwa die Beschriftung */
export function variantMatrix(slug, values = {}) {
	return matrix(entry(slug).def, values);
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
	return headFirst(
		String(text),
		suggestFor(text, [...COMPONENTS.values()], listTemplates(), { limit }),
		limit
	);
}

/**
 * Nennt das Kopfwort einen Baustein eindeutig („Karussell“ in „Karussell mit Folgen“), steht er vorn:
 * Was nach „mit“, „für“, „zum“ folgt, sagt nur, was drin ist. Sonst gewann der Inhalt („Folgen“ →
 * Teaser) gegen den Behälter, den die Person beim Namen nennt.
 * @template {{ result: string, candidates: any[] }} T
 * @param {string} text @param {T} found @param {number} limit @returns {T}
 */
function headFirst(text, found, limit) {
	const head = text.split(/\s(?:mit|für|zum|zur|zu|von|vom|aus|als)\s/i)[0].trim();
	if (!head || head === text.trim() || head.split(/\s+/).length > 3) return found;
	const alone = suggestFor(head, [...COMPONENTS.values()], listTemplates(), { limit });
	const named = alone.candidates[0];
	if (!named || named.kind !== 'component') return found;
	// Mit dem Zusatz nichts gefunden, das Kopfwort allein schon („Teaser mit Bild“): dessen Ergebnis.
	if (!found.candidates.length) return { ...found, ...alone };
	if (found.candidates[0].slug === named.slug) return found;
	// Steht der Baustein des Kopfworts schon in der Auswahl, rückt er nach vorn („Hinweis zur Wahl“ ist
	// ein Hinweis, kein Auswahlfeld); sonst nur, wenn das Kopfwort ihn eindeutig nennt.
	const listed = found.candidates.some((c) => c.slug === named.slug);
	if (!listed && !(alone.result === 'eindeutig' && named.confidence === 'hoch')) return found;
	return {
		...found,
		candidates: [named, ...found.candidates.filter((c) => c.slug !== named.slug)].slice(0, limit)
	};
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
	const q = String(query ?? '')
		.toLowerCase()
		.trim();
	// Auch nach dem Wert suchen: Ein Agent hat oft „24px“ oder „#e3e3e3“ aus einem Entwurf und sucht
	// den Token dazu. In Runde 21 fand „24“ nichts. Zahlen in px oder rem gelten als gleich (1rem = 16px).
	const px = (/** @type {string} */ v) => {
		const m = /^(-?[\d.]+)(px|rem)?$/.exec(String(v ?? '').trim());
		return m ? Number(m[1]) * (m[2] === 'rem' ? 16 : 1) : null;
	};
	const wanted = px(q);
	const byValue = (/** @type {any} */ t) =>
		wanted !== null
			? px(t.light) === wanted
			: q.startsWith('#') && String(t.light).toLowerCase() === q;
	return list.filter(
		(t) =>
			(!purpose || t.purpose.toLowerCase() === String(purpose).toLowerCase()) &&
			(!q ||
				t.name.includes(q) ||
				t.purpose.toLowerCase().includes(q) ||
				String(t.use ?? '')
					.toLowerCase()
					.includes(q) ||
				byValue(t))
	);
}

/**
 * Theme-Vertrag: welche Tokens ein Entwurf nutzen darf, wofür und in welchen Stufen (theme-contract.js).
 * Dieselben Stufen nutzt das Bedienfeld der Vorschau.
 */
export function themeContract() {
	const contract = buildContract(tokens({}));
	return { ...contract, text: themeContractDoc(contract) };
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
	'--z-ds-color-accent-100': 'Markenrot: Kicker, Hervorhebung, Hover von Links im Text; sparsam.',
	'--z-ds-color-data-ground':
		'ENTWURF, in Figma anlegen: Grund einer Grafik (warmes Weiß). Aus den ZDS-Tokens v3 (viz/ground).',
	'--z-ds-color-data-track':
		'ENTWURF, in Figma anlegen: Spur hinter einem Balken, inaktiver Balken (viz/bar-idle).',
	'--z-ds-color-data-bar': 'ENTWURF, in Figma anlegen: Balken, Linie oder Wert, der zählt.',
	'--z-ds-color-data-label':
		'ENTWURF, in Figma anlegen: Beschriftung und Achsen in Grafiken (viz/label, 4,6:1 auf ground).',
	'--z-ds-color-data-marker':
		'ENTWURF, in Figma anlegen: eine Hervorhebung je Grafik (aktueller Wert, Markierung). Parteifarben fehlen: als Lücke nennen.'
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
		[/^color-data-/, 'Grafik', 'rolle'],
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
			// Pfade auf zwei Nachkommastellen (shortenPath): Das Logo allein hatte rund 40.000 Zeichen.
			const short = inner.replace(/\sd="([^"]+)"/g, (_, d) => ` d="${shortenPath(d)}"`);
			return `<symbol id="${id}" viewBox="${viewBox}">${short}</symbol>`;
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
			text: 'Befunde beheben, die Bilder bei 320, 768 und 1280 px wirklich ansehen.'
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
	if (plan.flow.length)
		return `Ein Ablauf („${plan.flow.join(' ')}“), für den es keine Seiten-Vorlage gibt: Start ist der Seitenrahmen, darin das Formular nach dem Rezept form.`;
	if (plan.unknown.length)
		return `Keine Seiten-Vorlage kennt eine Seite „${plan.unknown.join(' ')}“ (Passung ${plan.fit}): Start ist der leere Seitenrahmen, die Abschnitte kommen aus Blocks und Komponenten.`;
	return best
		? `Keine Vorlage passt klar (Passung ${plan.fit} unter ${FIT_MIN}); am nächsten ${best.title} wegen ${best.evidence
				.slice(0, 2)
				.map((e) => `„${e.word}“`)
				.join(', ')}.`
		: 'Kein Wort der Idee trifft eine Seiten-Vorlage.';
}

/** Ab dieser Punktzahl trifft ein Kandidat mit Sicherheit „mittel“ oder „hoch“ (suggest.js). */
const GOOD_SCORE = 30;

/** Anteil der gefundenen Teile, den eine Vorlage enthalten muss, um nach den Teilen Start zu sein. */
const PART_SHARE = 0.6;

/**
 * @typedef {{ part: string, query: string, result: string, candidates: any[], knownGaps: { source: string, text: string }[], viaPage?: boolean, frame?: string[] | null, field?: boolean, host?: string }} PartResult
 */

/** Mengen sagen nichts über den Baustein. */
const QUANTITY_WORD =
	/^(?:\d+|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|mehrere|viele|einige)$/;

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
		const top = whole.candidates[0];
		// Findet die rechte Seite nichts und erklärt der Kandidat des Ganzen keins ihrer Wörter
		// („Newsletter-Anmeldung und drei weiterführende Artikel“), ist sie ein eigener Teil: sonst
		// verschwände sie hinter der linken.
		const orphan =
			a &&
			!b &&
			a.score >= GOOD_SCORE &&
			a.slug === top?.slug &&
			!right.knownGaps.length &&
			queryTerms(right.part).some((t) => !QUANTITY_WORD.test(t) && !top.matched.includes(t));
		if (orphan) return [...splitAnd(left.part, ask), right];
		if (!a || !b || a.slug === b.slug || a.score < GOOD_SCORE || b.score < GOOD_SCORE) continue;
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
 * @param {PartResult} p @param {any[]} pages @param {string} start @param {string[]} [topic]
 * @returns {PartResult}
 */
function withoutFalseGap(p, pages, start, topic = []) {
	if (p.result !== 'keine') return p;
	const page = suggestFor(p.query, [], pages, { limit: 1, focus: { topic } }).candidates[0];
	if (!page || page.score < GOOD_SCORE) return p;
	if (page.slug === start) {
		// Nur wenn die Vorlage jedes Wort des Teils trägt: „Tabs für Profil und Abo“ trifft die Konto-Seite
		// über Profil und Abo, Tabs hat sie nicht. Das bleibt eine Lücke.
		const own = pages.find((x) => x.name === start);
		const text = own
			? `${own.title} ${own.description} ${(own.keywords ?? []).join(' ')}`.toLowerCase()
			: '';
		const words = p.part.toLowerCase().match(/[a-zäöüß]{4,}/g) ?? [];
		const stem = (/** @type {string} */ w) => w.replace(/(innen|in|en|er|e|n|s)$/, '');
		if (!words.every((w) => text.includes(stem(w)))) return p;
		return { ...p, result: 'vorlage', candidates: [], knownGaps: [] };
	}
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

/**
 * Felder eines Formulars als eine Zeile: „grid halves (input Vorname, input Nachname), input E-Mail, …“.
 * @param {import('./skeleton.js').SkeletonNode[]} fields
 */
const formLine = (fields) =>
	`${fields
		.map((f) => {
			const name = (/** @type {import('./skeleton.js').SkeletonNode} */ n) =>
				`${n.slug}${(n.vars ?? []).find((v) => v.startsWith('label='))?.replace('label=', ' ') ?? ''}`;
			return f.slug === 'grid'
				? `grid halves (${(f.children ?? []).map(name).join(', ')})`
				: name(f);
		})
		.join(
			', '
		)}; alles in einem stack, im Bauplan von den rohen Zeilen "<form>" und "</form>" umschlossen (Rezept form)`;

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
 * @param {{ intent: string, head: string, query?: string, start: { name: string, basis: string }, perPart: PartResult[] }} input
 * @returns {{ basis: 'template' | 'proposal', name: string, lines: string[], notes: { part: string, note: string }[] } | null}
 */
function kitSkeleton({ intent, head, query = '', start, perPart }) {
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
		const uses = new Set(listTemplates({ kind: 'page' }).find((t) => t.name === start.name)?.uses);
		const has = (/** @type {string} */ s) => all.has(s) || uses.has(s);
		const notes = perPart.map((p) => {
			const c = top(p);
			if (p.result === 'rahmen') return { part: p.part, note: frameNote(p) };
			if (p.result === 'keine') return { part: p.part, note: 'Lücke' };
			if (p.result === 'vorlage' || !c)
				return {
					part: p.part,
					note: `steckt in der Vorlage ${start.name}${p.host ? ` (in ${p.host})` : ''}`
				};
			const inside =
				c.kind === 'template'
					? c.slug === start.name
					: c.kind === 'block'
						? [...slugsIn({ children: outlines.get(c.slug) ?? [] })].every((s) => has(s))
						: has(c.slug);
			if (inside) {
				const at = region(
					c.kind === 'block'
						? [...slugsIn({ children: outlines.get(c.slug) ?? [] })].filter((x) => x !== 'section')
						: [c.slug]
				);
				return { part: p.part, note: `steckt in der Vorlage ${start.name}${at ? ` (${at})` : ''}` };
			}
			// Ein Baustein der Vorlage kann den Teil selbst tragen: „großes Bild mit Bildunterschrift“
			// ist im Artikel das Bild im Artikelkopf (Eigenschaften image und caption).
			const host = [...all].find((slug) => coversPart(slug, p.part));
			if (host) return { part: p.part, note: `steckt in der Vorlage ${start.name} (in ${host})` };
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
	// Überschriften aus Bruchstücken der Idee („Seite Abo verwalten“, „Hinweis Abo endet“) landeten
	// wörtlich auf den Seiten. Neutral „[Titel]“; nur ein Name in Anführungszeichen gilt als Titel.
	const quoted = /[„“"»«‚](.{2,60}?)[“”"«»‘]/.exec(query)?.[1]?.trim();
	const { nodes, notes } = proposeSkeleton({
		title: quoted ?? 'Titel',
		parts: perPart
			.filter((p) => p.result !== 'rahmen' && !headerPart(p))
			.map((p) => ({
				part: p.part,
				slug: top(p)?.slug,
				kind: top(p)?.kind,
				gap: p.result === 'keine',
				control: Boolean(/** @type {any} */ (p).flowNote),
				note: /** @type {any} */ (p).flowNote,
				lead: Boolean(lead) && p.part.toLowerCase().includes(lead)
			})),
		facts,
		defs: new Map([...COMPONENTS].map(([slug, e]) => [slug, e.def])),
		outlineOf: (name) => outlines.get(name) ?? []
	});
	neutralHeadings(nodes, perPart, quoted);
	// Der Vorschlag setzt den Page Header schon oben aus dem Kopf der Idee; ein Teil, der ihn nennt
	// („Seitenkopf mit Titel und kurzem Text“), ist dieser und kein zweiter.
	const frameNotes = perPart
		.filter((p) => p.result === 'rahmen' || headerPart(p))
		.map((p) => ({
			part: p.part,
			note: p.result === 'rahmen' ? frameNote(p) : 'steckt im page-header oben (Titel und Text)'
		}));
	return {
		basis: 'proposal',
		name: start.name,
		lines: skeletonLines(nodes),
		nodes,
		notes: [...notes, ...frameNotes]
	};
}

/**
 * Gerüst-Vorschlag ohne Wörter der Idee als Überschrift: Abschnitte heißen „[Titel]“ und nennen
 * ihren Teil dahinter; ein Abschnitt nur um eine Lücke fällt weg (die Lücke bleibt an ihrer Stelle).
 * @param {import('./skeleton.js').SkeletonNode[]} nodes @param {PartResult[]} perPart
 * @param {string | undefined} quoted  Seitentitel aus der Idee, ohne Klammern
 */
function neutralHeadings(nodes, perPart, quoted) {
	const fromPart = new Map(
		perPart.map((p) => [p.part.charAt(0).toUpperCase() + p.part.slice(1), p.part])
	);
	const visit = (/** @type {import('./skeleton.js').SkeletonNode[]} */ list) =>
		list.forEach((n, i) => {
			if (n.h1 && quoted) n.heading = quoted;
			const part = n.slug === 'section' && n.heading ? fromPart.get(n.heading) : undefined;
			if (part && n.children?.length === 1 && n.children[0].gap)
				list[i] = { ...n.children[0], slot: n.slot };
			else if (part) Object.assign(n, { heading: '[Titel]', note: `für „${part}“` });
			if (list[i].children) visit(/** @type {any} */ (list[i].children));
		});
	visit(nodes);
}

/** @param {PartResult} p */
const headerPart = (p) => p.candidates[0]?.slug === 'page-header';

/** @param {PartResult} p */
const frameNote = (p) =>
	`steckt im Seitenrahmen (${(p.frame ?? []).join(', ')}), in jeder Vorlage und in zds render page schon enthalten`;

/**
 * Trägt die Komponente `slug` den Teil mit ihren Eigenschaften? Mindestens zwei Wörter und zwei
 * Drittel der Wörter des Teils stehen in ihrem Namen, Zweck oder ihren Eigenschaften.
 * @param {string} slug @param {string} part
 */
function coversPart(slug, part) {
	const e = COMPONENTS.get(slug);
	if (!e || FOUNDATION.includes(slug)) return false;
	const own = candidateWords({ kind: 'component', slug }, []);
	const terms = queryTerms(part).filter((t) => t.length >= 4 && !QUANTITY_WORD.test(t));
	const covered = terms.filter((t) =>
		own.some((w) => w === t || (t.length >= 5 && w.startsWith(t.slice(0, 5))))
	);
	return covered.length >= 2 && covered.length * 3 >= terms.length * 2;
}

/** Wörter aus Ideen für Stücke eines Kopfs, die in keiner Definition stehen. */
const PART_SYNONYMS = /** @type {Record<string, string>} */ ({
	vorspann: 'anriss',
	teaser: 'anriss',
	unterzeile: 'anriss',
	autor: 'autorin',
	autorinnen: 'autorin',
	autoren: 'autorin',
	autorenzeile: 'autorin',
	uberschrift: 'titel',
	headline: 'titel',
	dachzeile: 'kicker',
	spitzmarke: 'kicker',
	erscheinungsdatum: 'datum',
	// Autoren- und Serienkopf (Runde 4, 30.11.2026): build meldete Lücken für Angaben, die der Kopf hat.
	biografie: 'bio',
	vita: 'bio',
	kurzvita: 'bio',
	schwerpunkte: 'topics',
	funktion: 'role',
	position: 'role',
	folgen: 'follow',
	bluesky: 'contacts',
	instagram: 'contacts',
	facebook: 'contacts',
	plattformen: 'contacts',
	kontakt: 'contacts',
	kontakte: 'contacts',
	wochentlich: 'frequency',
	erscheint: 'frequency',
	erscheinungsweise: 'frequency',
	montags: 'frequency',
	dienstags: 'frequency',
	mittwochs: 'frequency',
	donnerstags: 'frequency',
	freitags: 'frequency'
});

/**
 * Nennt der Teil nur Stücke eines Kopfs (Komponente `slug` mit h1, etwa article-header)? Jedes Wort
 * des Teils ist der Name einer Eigenschaft (englisch oder als Platzhalter-Wort), eines Teils der
 * Anatomie oder ein anderer Name der Komponente. Anders als coversPart reicht ein Wort: „Titel“.
 * @param {string} slug @param {string} part
 */
function namesPart(slug, part) {
	const e = COMPONENTS.get(slug);
	if (!e || !/-header$/.test(slug) || !(e.def.props.title || e.def.props.name)) return false;
	const names = new Set(
		queryTerms(
			[
				...Object.keys(e.def.props).flatMap((k) => [
					k,
					PLACEHOLDER_WORDS[/** @type {keyof typeof PLACEHOLDER_WORDS} */ (k)] ?? ''
				]),
				...(e.def.anatomy?.parts ?? []).map((/** @type {any} */ a) => a.label ?? ''),
				...aliasesOf(e.md)
			].join(' ')
		)
	);
	const terms = queryTerms(part).filter((t) => !QUANTITY_WORD.test(t));
	return (
		terms.length > 0 &&
		terms.length <= 3 &&
		terms.every((t) => names.has(t) || names.has(PART_SYNONYMS[t] ?? ''))
	);
}

/** Bausteine, die fast jede Seiten-Vorlage hat (Seitenkopf, Fuß, Sprunglink …). @param {any[]} pages */
const commonSlugs = (pages) =>
	[...COMPONENTS.keys()].filter(
		(slug) => pages.filter((p) => p.uses.includes(slug)).length >= pages.length * 0.75
	);

/**
 * Wörter, mit denen ein Baustein sich beschreibt: Namen, Zweck, Eigenschaften (Komponente) oder
 * Titel, Schlüsselwörter und Beschreibung (Block). Für die Frage, ob ein Teil nur ein Stück davon
 * nennt („Kopf mit Spitzmarke, Titel, Autorin“: Titel und Autorin gehören zum Artikelkopf).
 * @param {any} c  Kandidat
 * @param {any[]} blocks
 */
function candidateWords(c, blocks) {
	const e = c.kind === 'component' ? COMPONENTS.get(c.slug) : null;
	if (e)
		return queryTerms(
			[
				e.def.slug,
				e.def.name,
				e.def.summary,
				...aliasesOf(e.md),
				...Object.entries(e.def.props).flatMap(([k, p]) => [k, p.description ?? ''])
			].join(' ')
		);
	const b = blocks.find((t) => t.name === c.slug);
	return b ? queryTerms(`${b.title} ${b.description} ${(b.keywords ?? []).join(' ')}`) : [];
}

/**
 * Bausteine eines Kandidaten ohne Gerüst (section, stack, grid) und ohne, was jede Seite hat.
 * @param {any} c @param {any[]} blocks @param {Set<string>} common
 */
function slugsOf(c, blocks, common) {
	const own = c.kind === 'block' ? (blocks.find((t) => t.name === c.slug)?.uses ?? []) : [c.slug];
	return own.filter((s) => !['section', 'stack', 'grid'].includes(s) && !common.has(s));
}

/**
 * Teile einer Idee in der Reihenfolge der Idee, je mit dem Ergebnis der Vorauswahl im Zusammenhang
 * der Vorlage `startTemplate` (ohne: ohne Vorlage).
 * - Teile, die nur den Seitenrahmen nennen, sind `rahmen`: Kopf, Fuß und Sprunglink stecken in
 *   jeder Vorlage und in zds render page.
 * - Zählt ein Teil nach „mit“ auf („Kopf mit Spitzmarke, Titel, Autorin und Datum“), gehören die
 *   folgenden Teile desselben Abschnitts (bis zum Semikolon) dazu, solange sie nur Stücke des
 *   gefundenen Bausteins nennen oder allein nichts finden.
 * - Ein Formular mit Feldern in Klammern („Anrede als Auswahl, Anmerkung mehrzeilig“) bekommt die
 *   Felder, die einen anderen Formular-Baustein brauchen, als eigene Teile dahinter.
 * @param {import('./suggest.js').PagePlan} plan
 * @param {any} startTemplate
 * @param {{ pages: any[], blocks: any[], entries: any[] }} catalog
 * @returns {PartResult[]}
 */
function resolveParts(plan, startTemplate, { pages, blocks, entries }) {
	const text = plan.idea.parts.join(', ');
	const startName = startTemplate?.name ?? 'page';
	const context = {
		uses: startTemplate?.uses ?? [],
		common: commonSlugs(pages),
		describes: startTemplate
			? `${startTemplate.description} ${startTemplate.keywords.join(' ')}`
			: '',
		form:
			FORM_TEXT.test(text) ||
			Boolean(
				startTemplate?.uses.some(
					(/** @type {string} */ slug) => COMPONENTS.get(slug)?.def.category === 'Formular'
				)
			),
		terms: plan.intent === 'page' ? plan.idea.headTerms : [],
		topic:
			plan.intent === 'page'
				? plan.idea.terms.filter((wt) => wt.position === 'core').map((wt) => wt.term)
				: []
	};
	const pageWords = new Set(plan.intent === 'page' ? [] : (plan.namedWords[startName] ?? []));
	/** @type {Map<string, PartResult>} */
	const asked = new Map();
	/** @param {string} part @returns {PartResult} */
	const ask = (part) => {
		const known = asked.get(part);
		if (known) return known;
		const query = part
			.split(/([^A-Za-zÄÖÜäöüß0-9]+)/)
			.filter((w) => !pageWords.has(w.toLowerCase()))
			.join('');
		// Das Thema zählt schwach nur in den übrigen Teilen, nicht im Kopf der Idee selbst.
		const own =
			plan.idea.head && part.includes(plan.idea.head) ? { ...context, topic: [] } : context;
		const s = suggestFor(query, entries, blocks, { limit: 3, context: own });
		// Plan und Vorauswahl sollen dasselbe sagen (Runde 21/22: „Themen-Links in einer Reihe“ ergab in
		// suggest topic-row, im Plan carousel, weil die Start-Vorlage carousel nutzt). Ist die Vorauswahl
		// ohne Seitenbezug eindeutig oder sicherer, gewinnt sie; der Kandidat der Vorlage bleibt dahinter.
		const plain = suggestFor(query, entries, blocks, {
			limit: 3,
			focus: { topic: own.topic, common: context.common, uses: context.uses }
		});
		const rank = (/** @type {any} */ c) => ({ hoch: 3, mittel: 2, niedrig: 1 })[c?.confidence] ?? 0;
		// Die Vorauswahl ganz ohne Seitenbezug, wie `zds suggest` sie gibt: Ist sie eindeutig und sicher
		// (ein Name fällt wörtlich: „Kasten Mehr zum Thema“ → topicbox), gilt sie auch im Plan (Runde 8).
		const pure = suggestFor(query, entries, blocks, { limit: 3 });
		// Wörtlich heißt: Eine Wendung in Anführungszeichen aus dem Zweck des Bausteins („Mehr zum Thema“)
		// steht so im Teil. „Box mit den wichtigsten Themen“ ist kein Name und bleibt beim Seitenbezug.
		const quotedIn = (/** @type {any} */ c) =>
			[...String(c?.reasons?.[0] ?? '').matchAll(/„([^“]+\s[^“]+)“/g)].some((m) =>
				part.toLowerCase().includes(m[1].toLowerCase())
			);
		const literal =
			pure.result === 'eindeutig' &&
			pure.candidates[0]?.confidence === 'hoch' &&
			quotedIn(pure.candidates[0])
				? pure.candidates[0]
				: null;
		// Eine Anzahl ab zwei („zwölf Folgen“) meint nie einen Baustein, den es je Seite nur einmal gibt
		// (Regel …/one: Seitenkopf, Autorenkopf). Runde 8: „zwölf Folgen“ ergab zwölf Seitenköpfe.
		const many = (countOf(part) ?? 0) >= 2;
		const single = (/** @type {any} */ c) =>
			c?.kind === 'component' &&
			(COMPONENTS.get(c.slug)?.def.rules ?? []).some((/** @type {any} */ r) =>
				/\/one(?:-h1)?$/.test(r.id)
			);
		if (many) {
			s.candidates = s.candidates.filter((c) => !single(c));
			plain.candidates = plain.candidates.filter((c) => !single(c));
		}
		// Eine Anzahl auf einer Seite ohne Formular zählt Inhalte („Auswahl der Redaktion mit drei
		// Beiträgen“), keine Felder: Formular-Bausteine fallen dort heraus.
		const field = (/** @type {any} */ c) =>
			c?.kind === 'component' && COMPONENTS.get(c.slug)?.def.category === 'Formular';
		if (many && !context.form) {
			s.candidates = s.candidates.filter((c) => !field(c));
			plain.candidates = plain.candidates.filter((c) => !field(c));
			pure.candidates = pure.candidates.filter((c) => !field(c));
			if (!s.candidates.length) s.result = 'keine';
		}
		// „Auswahl Sortieren“, „Land auswählen“, „Dropdown …“ nennt das Auswahlmenü beim Namen. Der
		// Search Counter trägt die Sortierung nur über Suchtreffern (Runde 8: Sortieren auf einer Serienseite).
		const menu =
			(/dropdown|auswahlmen(?:ü|ue)|ausw(?:ä|ae)hlen/i.test(part) ||
				(/(?:^|\s)auswahl(?:\s|$)/i.test(part) && part.trim().split(/\s+/).length <= 3)) &&
			COMPONENTS.has('select')
				? (pure.candidates.find((c) => c.slug === 'select') ?? {
						kind: 'component',
						slug: 'select',
						name: COMPONENTS.get('select')?.def.name,
						status: COMPONENTS.get('select')?.def.status,
						score: 1,
						confidence: 'mittel'
					})
				: null;
		if (menu) {
			const rest = [...plain.candidates, ...s.candidates].filter(
				(c, i, all) => c.slug !== 'select' && all.findIndex((x) => x.slug === c.slug) === i
			);
			const result = {
				part,
				query,
				result: 'mehrere',
				candidates: [menu, ...rest].slice(0, 3),
				knownGaps: s.knownGaps
			};
			asked.set(part, result);
			return result;
		}
		// Ein Teil ist nie die Seite selbst: Trifft er nur über Wörter der Start-Vorlage („Tabs für Profil
		// und Abo“ auf der Konto-Seite), ist die Vorlage kein Kandidat. Sonst verschwindet eine echte Lücke
		// hinter „steckt in der Vorlage“.
		const self = (/** @type {any} */ c) => c?.kind === 'template' && c.slug === startName;
		if (s.candidates.some(self) || plain.candidates.some(self)) {
			s.candidates = s.candidates.filter((c) => !self(c));
			plain.candidates = plain.candidates.filter((c) => !self(c));
			if (!s.candidates.length) s.result = 'keine';
			if (!plain.candidates.length) plain.result = 'keine';
		}
		const top = literal && !(many && single(literal)) ? literal : plain.candidates[0];
		if (literal && top === literal) plain.result = 'eindeutig';
		// Ausnahme: Formular-Bausteine auf Seiten ohne Formular („Name“ der Autorin ist Inhalt, kein Feld).
		const formOnly =
			top?.kind === 'component' && COMPONENTS.get(top.slug)?.def.category === 'Formular';
		/** @type {PartResult} */
		const result =
			top &&
			!(formOnly && !context.form) &&
			top.slug !== s.candidates[0]?.slug &&
			(plain.result === 'eindeutig' || rank(top) > rank(s.candidates[0]))
				? {
						part,
						query,
						result: plain.result,
						candidates: [top, ...s.candidates.filter((c) => c.slug !== top.slug)].slice(0, 3),
						knownGaps: s.knownGaps
					}
				: { part, query, result: s.result, candidates: s.candidates, knownGaps: s.knownGaps };
		asked.set(part, result);
		return result;
	};
	const sources = plan.parts.length ? plan.parts : [plan.idea.parts.length ? text : ''];
	/** @type {PartResult[]} */
	const out = [];
	for (let i = 0; i < sources.length; i++) {
		const part = sources[i];
		const frame = plan.frame[i];
		if (frame) {
			out.push({ part, query: part, result: 'rahmen', candidates: [], knownGaps: [], frame });
			continue;
		}
		const head = ask(part);
		const c = head.candidates[0];
		// Aufzählung nach „mit“: Folgeteile desselben Abschnitts gehören dazu, solange sie nur Stücke
		// des Bausteins nennen.
		// „jede mit Bild, Name …“ beschreibt die Stücke des Teils davor, bis zum Ende des Abschnitts.
		let joined = part;
		let each = false;
		const same = () =>
			i + 1 < sources.length && plan.groups[i + 1] === plan.groups[i] && !plan.frame[i + 1];
		if (
			(c && c.score >= GOOD_SCORE && /\smit\s/i.test(part)) ||
			(same() && EACH.test(sources[i + 1]))
		) {
			const own = new Set(c ? candidateWords(c, blocks) : []);
			while (same()) {
				const next = sources[i + 1];
				each ||= EACH.test(next);
				const r = ask(next);
				const terms = queryTerms(next);
				const covered = terms.filter((t) =>
					[...own].some((w) => w === t || (t.length >= 5 && w.startsWith(t.slice(0, 5))))
				);
				const belongs =
					each ||
					(!r.candidates.length && terms.length <= 2) ||
					(Boolean(c) && r.candidates[0]?.slug === c?.slug) ||
					(terms.length > 0 && covered.length * 2 >= terms.length);
				if (!belongs) break;
				joined += `, ${next}`;
				i++;
			}
		}
		const pieces =
			joined === part ? splitAnd(part, ask) : [{ ...head, part: joined, query: joined }];
		for (const p of pieces) {
			out.push(p);
			out.push(...formFields(p, ask));
		}
	}
	return out
		.map((p) => withoutFalseGap(p, pages, startName, context.topic))
		.map((p) => (startTemplate ? p : withOverviewBlock(p, blocks, entries, pages)));
}

/** Ein Teil, der die Stücke des vorigen beschreibt: „jede mit Bild“, „je mit Datum“. */
const EACH = /^(?:je|jede|jeder|jedes|jeweils)\s/i;

/**
 * Felder in Klammern hinter einem Formular („Formular (Anrede als Auswahl, Vorname, Anmerkung
 * mehrzeilig)“), die einen anderen Formular-Baustein brauchen als das Formular selbst: als eigene
 * Teile direkt dahinter.
 * @param {PartResult} p @param {(part: string) => PartResult} ask
 * @returns {PartResult[]}
 */
function formFields(p, ask) {
	const top = p.candidates[0];
	const isForm = (/** @type {any} */ c) =>
		c?.kind === 'component' && COMPONENTS.get(c.slug)?.def.category === 'Formular';
	const inner = p.part.match(/\(([^)]*)\)/)?.[1];
	if (!inner || !isForm(top)) return [];
	/** @type {Set<string>} */
	const seen = new Set([top.slug]);
	return inner
		.split(',')
		.map((f) => f.trim())
		.filter((f) => f.length > 2)
		.map((f) => ask(f))
		.filter((r) => {
			const c = r.candidates[0];
			// Im Formular reicht ein schwächerer Treffer: Das Feld steht schon im Zusammenhang.
			if (!isForm(c) || seen.has(c.slug) || c.score < GOOD_SCORE / 2) return false;
			seen.add(c.slug);
			return true;
		})
		.map((r) => ({ ...r, field: true }));
}

/**
 * Startpunkt nach den Teilen: die Seiten-Vorlage, die die meisten gefundenen Bausteine enthält.
 * Nur bei mindestens vier gefundenen Teilen, wenn sie mehr davon enthält als der Start nach den
 * Wörtern, mindestens PART_SHARE aller, und mindestens zwei, die nur sie enthält, mehr als
 * umgekehrt (sonst entscheidet ein einzelnes Karussell gegen die Wörter).
 * @param {import('./suggest.js').PagePlan} plan @param {PartResult[]} parts @param {any[]} pages
 * @returns {import('./suggest.js').PagePlan['start']}
 */
function startByParts(plan, parts, pages) {
	const common = new Set(commonSlugs(pages));
	const blocks = listTemplates({ kind: 'block' });
	const found = parts
		// Felder eines Formulars zählen mit dem Formular, nicht einzeln.
		.filter(
			(p) => !['keine', 'rahmen', 'vorlage'].includes(p.result) && p.candidates[0] && !p.field
		)
		.map((p) => ({ part: p.part, slugs: slugsOf(p.candidates[0], blocks, common) }))
		.filter((p) => p.slugs.length);
	if (!found.length || !plan.start) return null;
	const score = (/** @type {any} */ t) =>
		found.filter((p) => p.slugs.every((s) => t.uses.includes(s)));
	const current = pages.find((t) => t.name === plan.start?.name);
	const mineParts = current ? score(current) : [];
	const mine = mineParts.length;
	const [best] = pages
		.filter((t) => plan.ranked.some((h) => h.name === t.name))
		.map((t) => ({ t, inside: score(t) }))
		.sort((x, y) => y.inside.length - x.inside.length);
	if (!best || best.t.name === current?.name) return null;
	const onlyBest = best.inside.filter((p) => !mineParts.includes(p)).length;
	const onlyMine = mineParts.filter((p) => !best.inside.includes(p)).length;
	if (
		found.length < 4 ||
		best.inside.length <= mine ||
		best.inside.length < found.length * PART_SHARE ||
		onlyBest < 2 ||
		onlyBest <= onlyMine
	)
		return null;
	const fit = Math.round((best.inside.length / found.length) * 100) / 100;
	return {
		name: best.t.name,
		basis: 'closest',
		fit,
		reason: `${best.t.title} passt wegen der Teile: ${best.inside.length} von ${found.length} stecken in der Vorlage (${[...new Set(best.inside.flatMap((p) => p.slugs))].join(', ')}); nach den Wörtern allein wäre es ${current?.title ?? plan.start.name} (${mine} von ${found.length}).`
	};
}

/**
 * Startpunkt unter FIT_MIN: Die Wörter allein reichen nicht, die nächste Vorlage (`plan.near`) ist
 * nur Start, wenn die Teile sie tragen. Die Teile werden dafür im Zusammenhang dieser Vorlage
 * gesucht (wie nach der Wahl); mindestens drei müssen etwas finden, davon mindestens PART_SHARE
 * und mindestens zwei in der Vorlage. So kommt ein Interview mit Bild und Schlagwörtern in den
 * Artikel, ein Kontaktformular aber nicht auf die Newsletter-Übersicht, nur weil beide „E-Mail“ sagen.
 * @param {import('./suggest.js').PagePlan} plan
 * @param {{ pages: any[], blocks: any[], entries: any[] }} catalog
 * @returns {import('./suggest.js').PagePlan['start']}
 */
function startByNear(plan, catalog) {
	const common = new Set(commonSlugs(catalog.pages));
	const tried = plan.near
		.map((n) => {
			const t = catalog.pages.find((p) => p.name === n.name);
			if (!t) return null;
			const found = resolveParts(plan, t, catalog)
				.filter(
					(p) => !['keine', 'rahmen', 'vorlage'].includes(p.result) && p.candidates[0] && !p.field
				)
				.map((p) => slugsOf(p.candidates[0], catalog.blocks, common))
				.filter((slugs) => slugs.length);
			const inside = found.filter((slugs) => slugs.every((slug) => t.uses.includes(slug)));
			return { n, t, found, inside };
		})
		.filter(
			(x) =>
				x !== null &&
				x.found.length >= 3 &&
				x.inside.length >= 2 &&
				x.inside.length >= x.found.length * PART_SHARE
		);
	// Bei Gleichstand bleibt die Reihenfolge nach den Wörtern.
	const best = tried.sort((a, b) => (b?.inside.length ?? 0) - (a?.inside.length ?? 0))[0];
	if (!best) return null;
	return {
		...best.n,
		reason: `${best.t.title} passt nach den Wörtern nur knapp (Passung ${plan.fit} unter ${FIT_MIN}), aber die Teile tragen sie: ${best.inside.length} von ${best.found.length} stecken in der Vorlage (${[...new Set(best.inside.flat())].join(', ')}).`
	};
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
	// Passt eine Vorlage nach den Wörtern nur ungefähr, entscheiden die Teile: Die Vorlage, die die
	// gefundenen Bausteine enthält, schlägt die, die nur ein Wort teilt („Abo verwalten“ mit Hinweis,
	// Schaltern und Kündigen ist ein Konto, keine Bestellung).
	const byParts =
		plan.intent === 'page' && plan.start?.basis === 'closest'
			? startByParts(plan, resolveParts(plan, undefined, { pages, blocks, entries }), pages)
			: plan.intent === 'page' && !plan.start && plan.near.length
				? startByNear(plan, { pages, blocks, entries })
				: null;
	const chosen = byParts ?? plan.start;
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
	// Kennt keine Vorlage die Art der Seite, sind Treffer über einzelne Wörter keine Alternative.
	const alternatives = (plan.unknown.length && !chosen ? [] : plan.ranked)
		.filter((h) => h.name !== start.name)
		.slice(0, 2)
		.map((h) => ({ name: h.name, title: h.title, command: command(h.name) }));

	const perPart = resolveParts(plan, startTemplate, { pages, blocks, entries });
	// Teile, die nur ein Stück des Kopfs der Vorlage nennen („Titel“, „Autorin“, „Vorspann“), trägt
	// dieser Kopf: keine anderen Kandidaten (page-header, author-header, centerpage-header), keine Lücke. Lücken der
	// Redaktion treffen hier nur über ein Wort („Autor:innen“ beim Search Counter).
	for (const p of perPart) {
		if (p.result === 'rahmen' || !(start.basis === 'direct' || plan.intent === 'edit')) continue;
		const host = (startTemplate?.uses ?? []).find((/** @type {string} */ s) =>
			namesPart(s, p.part)
		);
		if (host) Object.assign(p, { result: 'vorlage', candidates: [], knownGaps: [], host });
	}
	// Ablauf ohne Vorlage (Rezept form): Kurze Teile meinen Felder, Hinweis oder Aktion. Der Baustein
	// kommt aus dem Wortschatz der Formulare und steht vorn; was die Suche sonst fand, bleibt dahinter,
	// soweit es ein Formular-Baustein ist.
	if (start.name === 'page' && plan.flow.length) {
		// Ein Teil, der mehrere Felder aufzählt („Name und E-Mail“, „Einwilligung …, Knopf … und Link
		// zurück“), zerfällt in seine Stücke, wenn jedes für sich ein Formular-Baustein ist (Runde 8).
		for (let i = perPart.length - 1; i >= 0; i--) {
			const p = perPart[i];
			if (p.result === 'rahmen') continue;
			const chunks = p.part
				.split(/\s*,\s*|\s+(?:und|sowie)\s+/)
				// „Formular mit Name“ nennt das Feld Name, nicht ein Feld „Formular mit Name“.
				.map((s) => s.trim().replace(/^(?:ein\s+|das\s+)?formular\s+(?:mit|für)\s+/i, ''))
				.filter(Boolean);
			if (chunks.length < 2 || !chunks.every((c) => flowControl(c))) continue;
			perPart.splice(i, 1, ...chunks.map((c) => ({ ...p, part: c, query: c })));
		}
		for (const p of perPart) {
			const control = p.result === 'rahmen' ? null : flowControl(p.part);
			if (!control) continue;
			if (!control.slug) {
				Object.assign(p, {
					result: 'keine',
					candidates: [],
					knownGaps: [{ source: 'form', text: control.note }],
					flowNote: control.note
				});
				continue;
			}
			const entry = COMPONENTS.get(control.slug);
			if (!entry) continue;
			const rest = p.candidates.filter(
				(c) =>
					c.slug !== control.slug &&
					c.kind === 'component' &&
					COMPONENTS.get(c.slug)?.def.category === entry.def.category
			);
			const same = p.candidates.find((c) => c.slug === control.slug);
			Object.assign(p, {
				result: 'formular',
				candidates: [
					same ?? {
						kind: 'component',
						slug: control.slug,
						name: entry.def.name,
						status: entry.def.status,
						score: 1
					},
					...rest
				],
				flowNote: control.note
			});
		}
	}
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
			// Nennt der Teil Felder, ist er ein Formular: Die Felder stehen fertig geordnet dabei, damit
			// niemand aus dem einen Kandidaten („input“) den Rest erraten muss (Runde 6, 30.11.2026).
			...(formSkeleton(p.part).length ? { form: formLine(formSkeleton(p.part)) } : {}),
			.../** @type {any} */ (p.flowNote ? { note: /** @type {any} */ (p).flowNote } : {}),
			...(repeatHint(p, start) ? { repeat: repeatHint(p, start) } : {}),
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
		skeleton: kitSkeleton({
			intent: plan.intent,
			head: plan.idea.head,
			query: text,
			start,
			perPart
		}),
		...(recipesOn() && recipeForKit(start.name, plan, text)
			? {
					recipe: recipeBrief(/** @type {any} */ (recipeForKit(start.name, plan, text)))
				}
			: {}),
		next:
			recipesOn() && recipeForKit(start.name, plan, text)
				? 'Bauplan dazu: dieselbe Idee mit --plan --out plan.json. Mit dem Startpunkt beginnen und das Rezept einhalten (Stellen in dieser Reihenfolge, Bausteine unter „never“ nicht verwenden), Blocks in Abschnitte setzen, Lücken nennen statt nachbauen; dann zds check und zds inspect.'
				: 'Bauplan dazu: dieselbe Idee mit --plan --out plan.json. Mit dem Startpunkt beginnen, Blocks in Abschnitte setzen, Lücken nennen statt nachbauen; dann zds check und zds inspect.'
	};
}

/**
 * Nennt ein Teil eine Anzahl („neun Beiträge“, „sechs Bilder“) und hat die Vorlage den Baustein in
 * anderer Zahl, sagt der Bausatz, wie man sie ändert. Runde 7: Die Vorlage hatte acht Teaser,
 * verlangt waren neun, und der Hinweis fehlte.
 * @param {PartResult} p @param {{ name: string, basis?: string }} start
 */
function repeatHint(p, start) {
	const n = countOf(p.part);
	const top = p.candidates[0];
	if (!n || n < 2 || !top || !TEMPLATES.get(start.name) || start.name === 'page') return '';
	const slug = top.slug === 'teaser-list' ? 'teaser' : top.kind === 'component' ? top.slug : '';
	if (!slug) return '';
	let have = 0;
	const visit = (/** @type {any} */ x) => {
		if (!x || typeof x === 'string') return;
		if (x.slug === slug) have++;
		for (const list of Object.values(x.children ?? {})) /** @type {any[]} */ (list).forEach(visit);
	};
	templatePlan(start.name).forEach(visit);
	// „Kasten … mit vier Links“ zählt die Einträge im Kasten, nicht die Kästen: Kopieren nur, wenn der
	// Teil mit der Zahl beginnt.
	if (have <= 1 && countOf(p.part.trim().split(/\s+/)[0]) !== n) return '';
	// Die Vorlage hat mehrere Listen; gezählt wird nur, ob der Baustein wiederholt vorkommt.
	return have > 1
		? `andere Anzahl als in der Vorlage: beim Plan --repeat ${slug}=${n} (erste Liste; ${slug}@2 die zweite)`
		: `${n}-mal: den Knoten ${slug} im Plan ${have ? 'kopieren' : 'einfügen und kopieren'}`;
}

/**
 * Ein Stück Markup in eine bestehende Seite setzen: nach, vor oder an Stelle des ersten Elements, das
 * der Selektor trifft. Der Rest der Datei bleibt Zeichen für Zeichen stehen. Steht die Stelle direkt
 * in <main> und ist das Stück kein Abschnitt, bekommt es einen (section headed=false): Ohne ihn hat
 * es weder Seitenrand noch Abstand (Runde 7, Hinweis vor den Beiträgen).
 * @param {string} html @param {string} fragment
 * @param {{ after?: string, before?: string, replace?: string, wrap?: boolean }} where
 * @returns {{ html: string, wrapped: boolean, matches: number, place: string, icons: string[] }}
 */
export function insertInto(html, fragment, where) {
	const mode = where.replace ? 'replace' : where.before ? 'before' : 'after';
	const selector = String(where.replace ?? where.before ?? where.after ?? '').trim();
	const root = parseHtml(html);
	const main = root.querySelector('main') ?? root.querySelector('.z-page__main');
	const top = () =>
		(main?.childNodes ?? [])
			.filter((/** @type {any} */ n) => n.nodeType === 1)
			.map((/** @type {any} */ n) => {
				const cls = String(n.getAttribute?.('class') ?? '').split(/\s+/)[0];
				return cls ? `.${cls}` : n.rawTagName;
			});
	if (!selector)
		throw new ZdsError(
			'ERR_INVALID_VALUE',
			'Wohin? Eine Stelle angeben: --after, --before oder --replace mit einem CSS-Selektor.',
			[
				{
					name: `--after "${top()[0] ?? '.z-page-header'}"`,
					reason: `direkt in <main> stehen: ${[...new Set(top())].join(', ')}`
				}
			]
		);
	/** @type {any[]} */
	let found = [];
	try {
		found = root.querySelectorAll(selector);
	} catch {
		throw new ZdsError('ERR_INVALID_VALUE', `„${selector}“ ist kein gültiger CSS-Selektor.`);
	}
	if (!found.length)
		throw new ZdsError('ERR_INVALID_VALUE', `„${selector}“ trifft in der Seite nichts.`, [
			{ name: [...new Set(top())].join(', '), reason: 'das steht direkt in <main>' }
		]);
	const el = found[0];
	const [start, end] = el.range;
	const inMain = el.parentNode === main;
	const isSection =
		/^\s*<(?:section|main|header|footer|nav)\b/i.test(fragment) ||
		/class="z-section\b/.test(fragment.slice(0, 200));
	const wrapped = where.wrap !== false && inMain && !isSection;
	const piece = wrapped
		? render('section', { headed: false }, { children: { Inhalt: [fragment.trim()] } })
		: fragment.trim();
	const indent = /(^|\n)([ \t]*)$/.exec(html.slice(0, start))?.[2] ?? '';
	const block = piece
		.split('\n')
		.map((l, i) => (i ? indent + l : l))
		.join('\n');
	const out =
		mode === 'replace'
			? html.slice(0, start) + block + html.slice(end)
			: mode === 'before'
				? html.slice(0, start) + block + '\n' + indent + html.slice(start)
				: html.slice(0, end) + '\n' + indent + block + html.slice(end);
	// Icons des neuen Stücks, die im Sprite der Seite fehlen, kommen dazu: Sonst bleibt das Icon leer
	// und check meldet zds/icon-sprite (Runde 8, Newsletter-Anmeldung).
	const used = [...new Set([...piece.matchAll(/href="#(svg-[\w-]+)"/g)].map((m) => m[1]))];
	const missing = used.filter((id) => !out.includes(`id="${id}"`));
	const lastSymbol = out.lastIndexOf('</symbol>');
	let result = out;
	/** @type {string[]} */
	let icons = [];
	if (missing.length && lastSymbol >= 0) {
		try {
			const symbols = [
				...iconSprite({ names: missing }).matchAll(/<symbol[\s\S]*?<\/symbol>/g)
			].map((m) => m[0]);
			const at = lastSymbol + '</symbol>'.length;
			result = out.slice(0, at) + symbols.join('') + out.slice(at);
			icons = missing;
		} catch {
			// Unbekanntes Icon im Stück: check meldet es.
		}
	}
	return {
		html: result,
		icons,
		wrapped,
		matches: found.length,
		place: `${mode === 'replace' ? 'an Stelle von' : mode === 'before' ? 'vor' : 'nach'} ${selector}`
	};
}

/**
 * Den Text eines Elements in einer bestehenden Seite ändern, ohne den Baustein neu zu rendern: Der
 * Rest der Datei bleibt Zeichen für Zeichen stehen. Ist das Element die Seitenüberschrift (oder liegt
 * in ihr) und stand ihr alter Text im <title>, zieht der <title> mit. Runde 8: Für einen neuen
 * Seitentitel blieb sonst nur Suchen und Ersetzen von Hand.
 * @param {string} html @param {string} selector @param {string} text
 * @returns {{ html: string, from: string, matches: number, title: boolean }}
 */
export function setText(html, selector, text) {
	const root = parseHtml(html);
	/** @type {any[]} */
	let found = [];
	try {
		found = root.querySelectorAll(String(selector ?? '').trim() || '*:not(*)');
	} catch {
		throw new ZdsError('ERR_INVALID_VALUE', `„${selector}“ ist kein gültiger CSS-Selektor.`);
	}
	if (!found.length)
		throw new ZdsError('ERR_INVALID_VALUE', `„${selector}“ trifft in der Seite nichts.`, [
			{
				name: 'h1',
				reason: 'die Seitenüberschrift; sonst die Klasse des Teils, etwa .z-section__title'
			}
		]);
	const el = found[0];
	if (el.childNodes.some((/** @type {any} */ n) => n.nodeType === 1))
		throw new ZdsError(
			'ERR_INVALID_VALUE',
			`„${selector}“ enthält weitere Elemente; den Text ändert man am innersten Element.`,
			el.childNodes
				.filter((/** @type {any} */ n) => n.nodeType === 1)
				.slice(0, 4)
				.map((/** @type {any} */ n) => {
					const cls = String(n.getAttribute?.('class') ?? '').split(/\s+/)[0];
					return { name: cls ? `.${cls}` : n.rawTagName, reason: n.text.trim().slice(0, 40) };
				})
		);
	const esc = (/** @type {string} */ s) =>
		s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
	const [start, end] = el.range;
	const open = html.indexOf('>', start) + 1;
	const close = html.lastIndexOf('</', end);
	const from = html.slice(open, close);
	let out = html.slice(0, open) + esc(text) + html.slice(close);
	// Der <title> der Seite trägt denselben Text wie die Überschrift: mitziehen.
	const inHeading = el.rawTagName === 'h1' || Boolean(el.closest?.('h1'));
	const titleEl = root.querySelector('title');
	const old = from.trim();
	let title = false;
	if (inHeading && titleEl && old && titleEl.text.includes(old) && titleEl !== el) {
		const [ts, te] = titleEl.range;
		const before = out.slice(ts, te);
		out = out.slice(0, ts) + before.replace(old, esc(text)) + out.slice(te);
		title = true;
	}
	return { html: out, from: old, matches: found.length, title };
}

/**
 * Listen-Eigenschaften eines neu eingesetzten Bausteins mit Platzhaltern in der richtigen Form füllen
 * ([["[Spitzmarke 1]", "[Titel 1]", "/adresse-1"], …]): Das Format steht sonst nur in allowed, und in
 * Runde 9 brauchte es dafür doch wieder einen Nachschlage-Aufruf.
 * @param {string} slug @param {Record<string, unknown>} values @param {number} [count]
 */
function withListPlaceholders(slug, values, count = 3) {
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
 * Bauplan zum Bausatz: bei einer passenden Vorlage deren Plan, sonst das vorgeschlagene Gerüst als
 * Plan mit Platzhaltern. So gibt es auch für den Seitenrahmen einen Plan zum Füllen.
 * @param {string} text
 * @returns {{ plan: any[], from: string } | null}
 */
export function buildPlan(text) {
	const kit = /** @type {any} */ (build(text));
	if (kit.type !== 'kit' || !kit.skeleton) return null;
	if (kit.skeleton.basis !== 'proposal') {
		// Plan der Vorlage, schon mit dem, was der Bausatz je Teil sagt: genannte Anzahl gesetzt, Teile, die
		// die Vorlage nicht hat („ergänzen“), als eigener Abschnitt am Ende des Inhalts. Runde 8: Der
		// Plan enthielt nur die Vorlage, drei genannte Teile fehlten.
		const plan = templatePlan(kit.start.name);
		/** @type {string[]} */
		const done = [];
		const notes = new Map(
			(kit.skeleton.notes ?? []).map((/** @type {any} */ n) => [n.part, n.note])
		);
		const page = plan.find((n) => n.slug === 'page');
		const inhalt = page?.children?.Inhalt;
		for (const p of kit.parts) {
			const repeat = /--repeat ([\w-]+)=(\d+)/.exec(p.repeat ?? '');
			if (repeat) {
				try {
					if (repeatInPlan(plan, repeat[1], Number(repeat[2])))
						done.push(`${repeat[1]} × ${repeat[2]}`);
				} catch {
					// Lässt sich die Liste nicht bestimmen, bleibt der Hinweis am Teil.
				}
			}
			const slug = p.top && !/\s/.test(p.top) ? p.top : '';
			if (
				slug &&
				inhalt &&
				String(notes.get(p.part) ?? '').startsWith('ergänzen') &&
				COMPONENTS.has(slug)
			) {
				inhalt.push({
					slug: 'section',
					values: { headed: false },
					children: {
						Inhalt: [
							{
								slug,
								values: withListPlaceholders(
									slug,
									withPlaceholders(
										slug,
										COMPONENTS.get(slug)?.def.props.label ? { label: `[${p.part}]` } : {}
									),
									countOf(p.part) || 3
								)
							}
						]
					}
				});
				done.push(`${slug} ergänzt (am Ende des Inhalts, an die richtige Stelle schieben)`);
			}
		}
		return {
			plan,
			from: `Vorlage ${kit.start.name}${done.length ? `; schon eingearbeitet: ${done.join(', ')}` : ''}`
		};
	}
	/** @param {any} n @returns {any} */
	const fill = (n) =>
		typeof n === 'string'
			? n
			: {
					...n,
					// Listen (Links im Kasten, Möglichkeiten im Auswahlmenü) als Platzhalter in der richtigen Form.
					values: withListPlaceholders(n.slug, withPlaceholders(n.slug, n.values)),
					...(n.children
						? {
								children: Object.fromEntries(
									Object.entries(n.children).map(([k, v]) => [
										k,
										/** @type {any[]} */ (v).map(fill)
									])
								)
							}
						: {})
				};
	const plan = skeletonPlan(kit.skeleton.nodes).map(fill);
	// Felder bekommen Kennung und Namen aus ihrer Beschriftung („[Grund auswählen]“ → grund), ein
	// Auswahlmenü seine Möglichkeiten als Liste von Platzhaltern. In Runde 8 schlug der Agent genau
	// diese Pflichtwerte je Baustein einzeln nach.
	/** @type {Set<string>} */
	const taken = new Set();
	const identify = (/** @type {any} */ n) => {
		if (!n || typeof n === 'string') return;
		const def = COMPONENTS.get(n.slug)?.def;
		const label = String(n.values?.label ?? '').replace(/^\[|\]$/g, '');
		if (def?.category === 'Formular' && label && n.slug !== 'button') {
			const base =
				(
					label
						.replace(/ausw(?:ä|ae)hlen|w(?:ä|ae)hlen|\smit\s.*$/gi, '')
						.toLowerCase()
						.replace(/ä/g, 'ae')
						.replace(/ö/g, 'oe')
						.replace(/ü/g, 'ue')
						.replace(/ß/g, 'ss')
						.match(/[a-z0-9]+/g) ?? []
				)
					.slice(0, 2)
					.join('-') || n.slug;
			let id = base;
			for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
			taken.add(id);
			// Eine Kennung, die nur unter einer Bedingung im Markup steht (Checkbox: nur mit Fehlertext), bleibt weg.
			if (
				def.props.id &&
				n.values.id === undefined &&
				!(/** @type {any} */ (def.props.id).onlyWith)
			)
				n.values.id = id;
			// Das Beispiel im Feld ist freiwillig: leer, statt eines Platzhalters, den man füllen müsste.
			if (
				def.props.placeholder &&
				n.slug !== 'select' &&
				/^\[/.test(String(n.values.placeholder ?? '['))
			)
				n.values.placeholder = '';
			if (n.slug === 'input' && /** @type {any} */ (def.props.type)?.options) {
				const type = /e-?mail/i.test(label)
					? 'email'
					: /telefon|handy|mobil/i.test(label)
						? 'tel'
						: '';
				if (type && type in /** @type {any} */ (def.props.type).options) n.values.type = type;
			}
			if (def.props.name && n.values.name === undefined) n.values.name = id;
			if (n.slug === 'select' && def.props.items && n.values.items === undefined)
				Object.assign(n.values, withListPlaceholders('select', {}, 3));
		}
		for (const list of Object.values(n.children ?? {}))
			/** @type {any[]} */ (list).forEach(identify);
	};
	plan.forEach(identify);
	// Kopf und Fuß der Seite wie in den Seiten-Vorlagen: Skip Link, Seitenkopf, Brotkrumen, Footer.
	const frame = templatePlan('account-settings').find((n) => n.slug === 'page')?.children ?? {};
	for (const n of plan)
		if (n.slug === 'page')
			n.children = {
				Inhalt: n.children?.Inhalt ?? [],
				// Seitenkopf ohne die Leiste mit Liveblog und Themen: Sie gehört zu Übersichtsseiten, und ihre
				// Platzhalter musste der Agent sonst selbst abschalten (Runde 8).
				...(frame.Kopf
					? {
							Kopf: frame.Kopf.map((/** @type {any} */ n) =>
								n.slug === 'header'
									? {
											...n,
											values: { logoHeading: n.values?.logoHeading ?? false, withTopics: false }
										}
									: n
							)
						}
					: {}),
				...(frame['Fuß'] ? { Fuß: frame['Fuß'] } : {})
			};
	return { plan, from: 'Gerüst aus den Teilen der Idee' };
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

/** Rezepte an (Vorgabe) oder aus: ZDS_RECIPES=off für Vergleichsläufe ohne Rezepte. */
export const recipesOn = () => process.env.ZDS_RECIPES !== 'off';

/** Alle Rezepte (Layout-Muster je Aufgabe), siehe src/templates/recipes.js. */
export const listRecipes = () => RECIPES;

/**
 * Rezept nach Namen oder nach Vorlage.
 * @param {string} name  Name des Rezepts oder einer Vorlage
 */
export function recipe(name) {
	const r = RECIPES.find((x) => x.name === name) ?? recipeForTemplate(name);
	if (!r)
		throw new ZdsError(
			'ERR_UNKNOWN_RECIPE',
			`Kein Rezept „${name}“.`,
			similar(
				String(name ?? ''),
				RECIPES.map((x) => x.name)
			)
		);
	return r;
}

/**
 * Rezept zu einer Idee, wenn keine Vorlage passt: das mit den meisten Schlüsselwörtern; Entwürfe nur,
 * wenn ihr Schlüsselwort ausdrücklich fällt.
 * @param {string} text
 */
function recipeForIdea(text, head = text) {
	// Nur ganze Wörter (gleicher Stamm), keine Wortteile: „Anmeldung“ ist keine „Meldung“, die
	// „Merkliste“ kein „Artikel“. Ein Treffer im Kopf der Idee zählt voll, einer dahinter halb, denn
	// dort stehen Teile („Liveticker: Ergebnisse …“ ist keine Suche). Ein Wort, das mehrere Rezepte
	// beanspruchen („themenseite“, „dossier“), zählt für jedes nur anteilig.
	// Ein Wort zählt auch als Bestimmungswort vor „Seite“ oder „Formular“ („Kontaktseite“,
	// „Kontaktformular“), nie als Grundwort hinten („Anmeldung“ ist keine „Meldung“).
	const compound = (/** @type {string} */ s) =>
		s.replace(/(\S{4,}?)(?:s)?(?:seite|seit|formular|ubersicht)\b/g, '$1');
	const all = stemsOf(text).join(' ');
	const lead = stemsOf(head).join(' ');
	const has = (/** @type {string} */ s, /** @type {string} */ k) =>
		[s, compound(s)].some((v) => ` ${v} `.includes(` ${stemsOf(k).join(' ')} `));
	/** @type {Map<string, number>} */
	const claims = new Map();
	for (const r of RECIPES)
		for (const k of new Set(r.keywords.map((k) => stemsOf(k).join(' '))))
			claims.set(k, (claims.get(k) ?? 0) + 1);
	const ranked = RECIPES.map((r) => ({
		r,
		hits: r.keywords
			.filter((k) => has(all, k))
			.reduce(
				(sum, k) => sum + (has(lead, k) ? 1 : 0.5) / (claims.get(stemsOf(k).join(' ')) ?? 1),
				0
			)
	}))
		.filter((x) => x.hits >= 1 || (x.hits > 0 && x.r.keywords.some((k) => has(lead, k))))
		.sort((a, b) => b.hits - a.hits);
	// Gleichstand zwischen Rezepten heißt: Die Idee sagt nicht, welches. Dann keins.
	if (ranked[1] && ranked[1].hits === ranked[0].hits) return undefined;
	return ranked[0]?.r;
}

/**
 * Rezept zum Bausatz: das der Start-Vorlage; ohne Vorlage bei einem Ablauf („kündigen“) form,
 * sonst nach den Wörtern der Idee.
 * @param {string} start @param {import('./suggest.js').PagePlan} plan @param {string} text
 */
function recipeForKit(start, plan, text) {
	const own = recipeForTemplate(start);
	if (own) return own;
	if (start === 'page' && plan.flow.length) return RECIPES.find((r) => r.name === 'form');
	return recipeForIdea(text, plan.idea.head);
}

/**
 * Rezept knapp für Agenten: ohne Verwaltungsfelder.
 * @param {import('../templates/recipes.js').Recipe} r
 */
export const recipeBrief = (r) => ({
	recipe: r.name,
	title: r.title,
	...(r.status === 'draft' ? { status: 'Entwurf: erst nachfragen' } : {}),
	...(r.source ? { source: r.source } : {}),
	when: r.when,
	...(r.notWhen ? { notWhen: r.notWhen } : {}),
	slots: r.slots,
	...(r.states ? { states: r.states } : {}),
	...(r.never ? { never: r.never } : {}),
	checks: r.checks,
	why: r.why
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
			COMPONENTS.has(String(name ?? ''))
				? [
						{
							name: `zds build "<Idee>" --plan --out plan.json`,
							reason: `${name} ist ein Baustein, keine Vorlage (einzeln: zds render ${name}); den Bauplan für eine Seite ohne Vorlage gibt build`
						}
					]
				: similar(String(name ?? ''), [...TEMPLATES.keys()])
		);
	// block(name): eine andere Vorlage (meist ein Block) einsetzen, damit es jede Kombination nur einmal gibt.
	const html = t.build({
		render: (slug, values) => render(slug, withPlaceholders(slug, values)),
		nest,
		block: (/** @type {string} */ other) => template(other).html
	});
	const rec = recipesOn() ? recipeForTemplate(t.name) : undefined;
	return {
		...templateInfo(t),
		...(rec ? { recipe: recipeBrief(rec) } : {}),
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
 * @returns {PlanItem[]}
 */
export function templatePlan(name) {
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
	return items(t.build(recorder));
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
 * Texte mit Namen. Steht mit im Plan (`{ "allowed": …, "nodes": … }`), damit niemand je Baustein
 * einzeln nachschlagen muss: In den Runden 7 und 8 waren 5 bis 9 von 16 bis 26 Aufrufen solche
 * Nachschlage-Aufrufe (`component <slug> --props`).
 * @param {unknown} plan
 * @returns {Record<string, string>}
 */
export function planLegend(plan) {
	/** @type {Set<string>} */
	const slugs = new Set();
	const visit = (/** @type {any} */ n) => {
		if (!n || typeof n === 'string') return;
		if (n.slug) slugs.add(n.slug);
		for (const list of Object.values(n.children ?? {})) /** @type {any[]} */ (list).forEach(visit);
	};
	planNodes(plan).forEach(visit);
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

/** Seitentitel aus einem Bauplan der Form `{ "title": "…", "nodes": [ … ] }`. @param {unknown} plan */
export function planTitle(plan) {
	const title = Array.isArray(plan) ? undefined : /** @type {any} */ (plan)?.title;
	return typeof title === 'string' && title.trim() ? title : undefined;
}

/** Deutsche Wörter für die Platzhalter der häufigsten Beispiel-Eigenschaften; sonst der Name der Eigenschaft. */
const PLACEHOLDER_WORDS = {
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
function withPlaceholders(slug, values = {}) {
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
 * @param {{ type?: 'html' | 'css', file?: string }} [opts]  Dateiart (ohne Angabe geraten); file: Pfad der
 *   geprüften Datei, dann meldet zds/asset-missing eingebundene Dateien, die neben ihr fehlen
 */
export function check(html, { type, file } = {}) {
	const text = String(html ?? '');
	// CSS ohne Zeilenumbruch einwickeln, damit Zeilen stimmen. Ohne Angabe gilt als CSS, was
	// Regeln, aber kein Tag enthält.
	const css = type ? type === 'css' : !text.includes('<') && text.includes('{');
	const input = css ? `<style>${text}</style>` : text;
	// Fehlende Dateien laufen durch dieselben Ausnahmen wie alle Befunde (mit Grund, sichtbar in ignored).
	const assetsChecked = Boolean(file && !css);
	return checkMarkup(
		input,
		[...COMPONENTS.values()].map((e) => e.def),
		TOKENS,
		privateVars(),
		new Map(listIcons().map((i) => [i.name, i.kind])),
		iconPaths(),
		{ extra: assetsChecked ? missingAssets(text, String(file)) : [], assetsChecked }
	);
}

/**
 * Was eine Seite benutzt und was sie erfindet, aus dem Code gezählt: Bausteine mit Teilen und
 * Varianten, einfaches HTML ohne Baustein, Entwürfe, eigene Klassen, Lücken.
 * @param {string} html
 */
export function usage(html) {
	const data = usageOf(
		html,
		[...COMPONENTS.values()].map((e) => e.def),
		listTemplates({ kind: 'block' }).map((t) => t.name)
	);
	return { ...data, text: usageText(data) };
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
export function guide({ run = 'npx zds', directory = false } = {}) {
	return guideText({
		run,
		directory,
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
 * Seite ansehen: in Chrome bei 320, 768 und 1280 px öffnen, die breiteste zusätzlich dunkel,
 * seitlichen Überlauf und im Dunkelmodus schwachen Textkontrast messen, fotografieren.
 * Ergänzt check um das, was nur im Browser sichtbar wird. Paketpfade zeigen auf dieses dist/.
 * @param {string} html  ganze Seite oder Ausschnitt
 * @param {{ baseDir?: string, widths?: number[], dark?: 'wide' | 'all' | 'off' }} [opts]
 *   baseDir: Ordner für relative Pfade; dark: welche Breiten auch dunkel (wide: die breiteste)
 */
export function inspect(html, { baseDir = process.cwd(), widths = DEFAULT_WIDTHS, dark } = {}) {
	const { chrome, dist } = inspectSetup(dark);
	return inspectResult(
		inspectPage({ html: String(html ?? ''), baseDir, dist, widths, dark, chrome })
	);
}

/**
 * Wie inspect, aber ohne zu blockieren und abbrechbar; für den MCP-Server.
 * @param {string} html
 * @param {{ baseDir?: string, widths?: number[], dark?: 'wide' | 'all' | 'off', signal?: AbortSignal }} [opts]
 */
export async function inspectAsync(
	html,
	{ baseDir = process.cwd(), widths = DEFAULT_WIDTHS, dark, signal } = {}
) {
	const { chrome, dist } = inspectSetup(dark);
	return inspectResult(
		await inspectPageAsync(
			{ html: String(html ?? ''), baseDir, dist, widths, dark, chrome },
			signal
		)
	);
}

/** Chrome und dist/ für inspect; sonst ein verständlicher Fehler. @param {unknown} [dark] */
function inspectSetup(dark) {
	if (dark !== undefined && !['wide', 'all', 'off'].includes(/** @type {string} */ (dark)))
		throw new ZdsError('ERR_INVALID_VALUE', `dark erwartet wide, all oder off, bekam „${dark}“.`, [
			{ name: 'wide', reason: 'nur die breiteste Ansicht auch dunkel (Vorgabe)' },
			{ name: 'all', reason: 'jede Breite auch dunkel' },
			{ name: 'off', reason: 'nicht dunkel ansehen' }
		]);
	const chrome = findChrome();
	if (!chrome)
		throw new ZdsError(
			'ERR_NO_BROWSER',
			'Zum Ansehen braucht es Chrome oder Chromium. Pfad mit der Umgebungsvariable CHROME setzen.'
		);
	const dist = join(ROOT, 'dist');
	if (!existsSync(join(dist, 'zds.css')))
		throw new ZdsError('ERR_NOT_BUILT', 'dist/ fehlt: erst npm run build.');
	return { chrome, dist };
}

/**
 * Befunde und Zusammenfassung aus den Ansichten. Kontrast im Dunkelmodus steht als Warnung bei der
 * dunklen Ansicht (dark[].contrast) und macht ok nicht falsch.
 * @param {{ outDir: string, views: any[], dark: import('./inspect.js').DarkView[] }} r
 */
function inspectResult({ outDir, views, dark }) {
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
	return {
		ok: findings.length === 0,
		findings,
		views,
		dark,
		outDir,
		houseFonts: fonts.length > 0
	};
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

/** Arten von Lücken (nach Astryx gap-report): Schlüssel englisch, Bezeichnung deutsch. */
export const GAP_CATEGORIES = /** @type {const} */ ({
	component: 'Komponente fehlt',
	variant: 'Variante fehlt',
	layout: 'Layout oder Anordnung',
	tokens: 'Gestaltung (Tokens, Farben)',
	accessibility: 'Barrierefreiheit',
	documentation: 'Doku unklar'
});

/** Slack-Kanal für Lücken (Entscheidung Sören 29.11.2026). */
export const GAP_CHANNEL = '#designsystem';

/**
 * Eintrag für die Liste der Lücken, mit Art, Absender und einer fertigen Nachricht für Slack.
 * Gesendet wird nichts: Der Assistent zeigt die Nachricht und sendet sie erst nach Bestätigung der
 * Person mit seinem eigenen Slack-Werkzeug (nach Astryx: öffentlich nur mit Bestätigung).
 * @param {string} element
 * @param {{ context?: string, date?: string, category?: string, reporter?: 'agent' | 'person', page?: string, previous?: number }} [opts]
 *   previous: wie oft dieselbe Lücke schon in der Liste steht
 */
export function gapEntry(
	element,
	{
		context = '',
		date = new Date().toISOString().slice(0, 10),
		category,
		reporter = 'agent',
		page = '',
		previous = 0
	} = {}
) {
	const text = String(element ?? '').trim();
	if (!text)
		throw new ZdsError('ERR_NO_INPUT', 'Element fehlt, z. B. zds gap "Karussell mit Bildern".');
	if (category && !(category in GAP_CATEGORIES))
		throw new ZdsError(
			'ERR_INVALID_VALUE',
			`Art „${category}“ gibt es nicht.`,
			Object.entries(GAP_CATEGORIES).map(([name, reason]) => ({ name, reason }))
		);
	const s = suggest(`${text} ${context}`);
	// Ohne Angabe: Gibt es einen Kandidaten mit mittlerer oder hoher Sicherheit, fehlt eher eine Variante.
	const kind = /** @type {keyof typeof GAP_CATEGORIES} */ (
		category ?? (s.candidates.some((c) => c.confidence !== 'niedrig') ? 'variant' : 'component')
	);
	const nearest = s.candidates.length
		? s.candidates.map((c) => `\`${c.slug}\` (${c.confidence})`).join(', ')
		: 'keiner';
	const who = reporter === 'person' ? 'Person' : 'Agent, mit Bestätigung der Person';
	const markdown = [
		`## ${text}`,
		'',
		`- Datum: ${date}`,
		`- Art: ${GAP_CATEGORIES[kind]}`,
		`- Gemeldet von: ${who}`,
		page ? `- Seite: ${page}` : null,
		context ? `- Wo und wofür: ${context}` : null,
		`- Nächste Kandidaten: ${nearest}`,
		...s.knownGaps.map((g) => `- Schon bekannt (aus \`${g.source}\`): ${g.text}`),
		'- Entscheidung: offen (Wunsch an das Designsystem, vorhandenen Baustein anpassen oder bewusst eigene Lösung)',
		''
	]
		.filter((l) => l !== null)
		.join('\n');
	const slack = [
		`*Lücke im Designsystem: ${text}*`,
		context ? context : null,
		`Art: ${GAP_CATEGORIES[kind]} / Gemeldet von: ${who}${page ? ` / Seite: ${page}` : ''}`,
		`Nächste Bausteine: ${s.candidates.map((c) => c.slug).join(', ') || 'keine'}`,
		previous ? `Bisher ${previous + 1} Meldungen.` : null
	]
		.filter(Boolean)
		.join('\n');
	return {
		element: text,
		context,
		category: kind,
		categoryLabel: GAP_CATEGORIES[kind],
		reporter,
		page,
		nearest: s.candidates.map((c) => c.slug),
		count: previous + 1,
		channel: GAP_CHANNEL,
		slack,
		markdown
	};
}

/**
 * Die Lückenliste (zds-luecken.md) gezählt: je Lücke Anzahl, Art und letztes Datum, häufigste zuerst.
 * @param {string} markdown  Inhalt der Datei
 */
export function gapSummary(markdown) {
	/** @type {Map<string, { element: string, count: number, category: string, last: string }>} */
	const byName = new Map();
	for (const part of String(markdown ?? '')
		.split(/^## /m)
		.slice(1)) {
		const element = part.split('\n')[0].trim();
		const key = element.toLowerCase();
		const category = /- Art: (.+)/.exec(part)?.[1]?.trim() ?? '–';
		const date = /- Datum: (.+)/.exec(part)?.[1]?.trim() ?? '';
		const e = byName.get(key) ?? { element, count: 0, category, last: '' };
		e.count++;
		if (date > e.last) e.last = date;
		if (category !== '–') e.category = category;
		byName.set(key, e);
	}
	return [...byName.values()].sort((a, b) => b.count - a.count || b.last.localeCompare(a.last));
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
		taste: tasteLines(text),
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
		responseTypes: [
			...new Set(
				COMMANDS.flatMap((c) => [
					c.responseType,
					.../** @type {any} */ (c.responseTypes ?? [])
				]).filter(Boolean)
			)
		]
	};
}

/** Komponenten, deren Klassen im Standard-Markup einer Komponente stecken (für Einbinden und add). */
export { requiredComponents } from './markdown.js';

/**
 * Kurzfassung der Anleitung (`zds guide --detail brief`): Ablauf, Regeln, Bericht und Befehle,
 * ohne Verzeichnis der Bausteine.
 * @param {{ run?: string }} [opts]
 */
export function guideBrief({ run = 'npx zds' } = {}) {
	return guideText({
		run,
		name: PACKAGE.name,
		version: PACKAGE.version,
		components: usableComponents(),
		templates: listTemplates(),
		docs: listDocs(),
		rules: [],
		styleRules: [],
		tokenCount: TOKENS.length,
		brief: true
	});
}

/**
 * Wie inspect, aber die Bilder landen in outDir (die CLI nimmt einen Ordner im Projekt statt des
 * Temp-Ordners, damit Agenten im Projekt bleiben).
 * @param {string} html
 * @param {{ baseDir?: string, widths?: number[], dark?: 'wide' | 'all' | 'off', outDir: string }} opts
 */
export function inspectInto(
	html,
	{ baseDir = process.cwd(), widths = DEFAULT_WIDTHS, dark, outDir }
) {
	const { chrome, dist } = inspectSetup(dark);
	return inspectResult(
		inspectPage({ html: String(html ?? ''), baseDir, dist, widths, dark, chrome, outDir })
	);
}
