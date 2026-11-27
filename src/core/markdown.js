// @ts-check
/**
 * Komponenten-Doku als Markdown — dieselbe Ausgabe für `zds component`, die
 * `.md`-Fassung der Site, llms.txt-Verweise und den MCP-Text. Eine Funktion,
 * drei Detailstufen (siehe DETAILS in cli/commands.js).
 */
import { DEFAULT_DETAIL } from '../cli/commands.js';
import { anatomy, componentTokens } from './anatomy.js';
import { figmaDiff, normalizeSnapshot } from './figma.js';
import { examples } from './instantiate.js';
import { PACKAGE } from './registry.js';
import { compareCss } from './zeitde.js';

/** @typedef {import('../cli/commands.js').DETAILS[number]} Detail */

/** @param {import('./types.js').PropDef} p */
function propType(p) {
	if (p.type === 'enum')
		return Object.keys(p.options)
			.map((v) => `"${v}"`)
			.join(' \\| ');
	return p.type === 'text' ? 'string' : 'boolean';
}

/**
 * Klasse oder Attribut, die eine Eigenschaft setzt; „—“, wenn sie stattdessen Elemente oder
 * Text ändert (das zeigen die Beispiele).
 * @param {import('./types.js').PropDef} p
 */
function propClass(p) {
	if (p.type === 'enum') {
		const options = Object.entries(p.options).filter(([, o]) => o.class);
		return options.map(([v, o]) => `${v} → .${o.class}`).join(', ') || '—';
	}
	if (p.type === 'boolean')
		return [p.class && `.${p.class}`, p.attr && `[${p.attr}]`].filter(Boolean).join(' + ') || '—';
	return '—';
}

/**
 * Feste Überschriften der Redaktion (`## Titel` in <slug>.md), nach Rolle. Nur diese Titel
 * sind erlaubt (Test); Website, CLI und MCP sortieren nach genau dieser Liste.
 * - DECIDE: Passt die Komponente? Steht für Agenten vor dem Code, schon in der kürzesten Stufe.
 * - GUIDE: Worauf beim Einbauen achten? Ab der Stufe compact, in dieser Reihenfolge.
 * - MAINTENANCE: Wie es dazu kam. Nur auf der Website (unter „Stand“), nie bei Agenten.
 */
export const DECIDE = ['Steckbrief', 'Wann verwenden', 'Wann nicht'];
export const GUIDE = [
	'Noch nicht umgesetzt',
	'Varianten',
	'Wording',
	'Verhalten',
	'Im Code einbinden',
	'Häufige Fragen'
];
export const MAINTENANCE = ['Entscheidungen und Verlauf'];
export const SECTION_TITLES = [...DECIDE, ...GUIDE, ...MAINTENANCE];

/** Status mit dem, was er für den Einsatz bedeutet: Der Kopf erklärt sich selbst. */
const STATUS = {
	draft: 'Entwurf: einsetzbar, aber noch nicht abgenommen',
	ready: 'fertig',
	deprecated: 'wird abgelöst: nicht neu einsetzen',
	test: 'Test: zeigt nur, wie ein Baustein im Paket aufgebaut ist; nicht in Produkten verwenden'
};

/**
 * Markdown an den `## `-Überschriften zerlegen; Text vor der ersten Überschrift hat den Titel ''.
 * @param {string} md
 */
export function mdSections(md) {
	return (md ?? '')
		.split(/^(?=## )/m)
		.map((part) => ({ title: /^## (.+)/.exec(part)?.[1].trim() ?? '', text: part.trim() }))
		.filter((section) => section.text);
}

/**
 * Redaktion nach Rolle, je Rolle in fester Reihenfolge. Unbekannte Titel (der Test verbietet
 * sie) landen sicherheitshalber bei GUIDE, nie bei MAINTENANCE.
 * @param {string} md
 */
export function editorialSections(md) {
	const all = mdSections(md).filter((s) => s.title);
	const ordered = (/** @type {string[]} */ titles) =>
		titles.flatMap((t) => all.filter((s) => s.title === t));
	return {
		decide: ordered(DECIDE),
		guide: [...ordered(GUIDE), ...all.filter((s) => !SECTION_TITLES.includes(s.title))],
		maintenance: ordered(MAINTENANCE)
	};
}

/**
 * Einträge im Steckbrief (`### Begriff` und darunter der Text), z. B. „Andere Namen“ und
 * „Nicht verwechseln mit“. Suche, Anleitung und Index lesen sie von hier.
 * @param {string} md
 * @returns {Record<string, string>}
 */
export function factsOf(md) {
	const text = editorialSections(md).decide.find((s) => s.title === 'Steckbrief')?.text ?? '';
	return Object.fromEntries(
		[...text.matchAll(/^### (.+)\n([\s\S]*?)(?=^### |(?![\s\S]))/gm)].map(([, key, body]) => [
			key.trim(),
			body.trim()
		])
	);
}

/**
 * „Andere Namen“ als Liste: getrennt durch Kommas, Zusätze in Klammern fallen weg
 * („Toast Message (Figma)“ → „Toast Message“).
 * @param {string} md
 */
export function aliasesOf(md) {
	return (factsOf(md)['Andere Namen'] ?? '')
		.split(',')
		.map((a) => a.replace(/\([^)]*\)/g, '').trim())
		.filter(Boolean);
}

/**
 * Verweise auf andere Komponenten stehen in der Redaktion als `[Name](slug)` (auf der Website ein
 * Link). Agenten bekommen den Slug, mit dem sie nachschlagen können.
 * @param {string} text
 */
export function agentLinks(text) {
	return text.replace(/\[([^\]]+)\]\(([a-z0-9-]+)\)/g, '$1 (`$2`)');
}

/** Slugs der Komponenten, auf die ein Text mit `[Name](slug)` verweist. @param {string} text */
export function linksOf(text) {
	return [...text.matchAll(/\[[^\]]+\]\(([a-z0-9-]+)\)/g)].map((m) => m[1]);
}

/**
 * Ändert dieses Beispiel mehr als eine Klasse? Was nur eine Klasse setzt, steht schon in der
 * Spalte „Wirkung“ der Eigenschaften und braucht kein eigenes Beispiel.
 * @param {import('./types.js').ComponentDef} def
 * @param {Record<string, unknown>} values
 */
function changesMarkup(def, values) {
	const [entry] = Object.entries(values);
	if (!entry) return true;
	const p = def.props[entry[0]];
	if (p?.type === 'enum') {
		const o = p.options[String(entry[1])];
		return Boolean(o?.vars) || !o?.class;
	}
	if (p?.type === 'boolean') return Boolean(p.vars || p.attr) || !p.class;
	return true;
}

/**
 * Beispiele je Stufe. full: alle. compact: Standard und je Eigenschaft ein Beispiel, sofern sie
 * das Markup ändert; die übrigen Optionen folgen demselben Muster.
 * @param {import('./types.js').ComponentDef} def
 * @param {Detail} detail
 */
export function examplesFor(def, detail) {
	const list = examples(def);
	if (detail === 'full') return list;
	const seen = new Set();
	return list.filter((ex) => {
		const key = Object.keys(ex.values)[0];
		if (key === undefined) return true;
		if (seen.has(key) || !changesMarkup(def, ex.values)) return false;
		seen.add(key);
		return true;
	});
}

/**
 * Titel eines Beispiels mit den Werten, mit denen `zds render` dasselbe Markup erzeugt.
 * @param {{ title: string, values: Record<string, unknown> }} ex
 */
function exampleTitle(ex) {
	const set = Object.entries(ex.values).map(([k, v]) => `--set ${k}=${v}`);
	return set.length ? `${ex.title} (\`${set.join(' ')}\`)` : ex.title;
}

/**
 * @param {import('./registry.js').Entry} entry
 * @param {Detail} [detail]
 */
export function componentMarkdown(entry, detail = /** @type {Detail} */ (DEFAULT_DETAIL)) {
	const { def } = entry;
	const slug = def.slug;
	const { decide, guide } = editorialSections(entry.md);
	const lines = [
		`# ${def.name}`,
		'',
		`> ${def.summary}`,
		'',
		`Status: ${def.status} (${STATUS[def.status] ?? def.status}) · Kategorie: ${def.category} · Fassung: ${PACKAGE.name} ${PACKAGE.version}`,
		''
	];
	for (const s of decide) lines.push(agentLinks(s.text), '');

	lines.push('## Einbinden', '', '```html');
	lines.push(
		`<link rel="stylesheet" href="@zeitonline/zds/dist/components/${slug}/${def.files.css}">`
	);
	if (def.files.js)
		lines.push(
			`<script type="module" src="@zeitonline/zds/dist/components/${slug}/${def.files.js}"></script>`
		);
	lines.push('```', '', `Oder ins Projekt kopieren: \`npx zds add ${slug}\``, '');

	lines.push(
		'## Eigenschaften',
		'',
		'| Name | Typ | Default | Klasse/Attribut | Beschreibung |',
		'|---|---|---|---|---|'
	);
	// Technische Werte (ids, Überschriftenebene) stehen auch hier: Ohne sie baut ein Agent zwei
	// Accordions mit derselben id. Auf der Website sind sie kein Regler.
	for (const [key, p] of Object.entries(def.props))
		lines.push(
			`| ${key} | ${propType(p)}${p.type === 'text' && p.internal ? ' (technisch)' : ''} | ${JSON.stringify(p.default)} | ${propClass(p)} | ${p.description} |`
		);
	lines.push('');
	if (detail === 'brief') {
		lines.push(
			`Nicht in dieser Fassung: Beispiele, Regeln, Barrierefreiheit, Zustände${guide.length ? `, ${guide.map((s) => s.title).join(', ')}` : ''}. Mehr: \`npx zds component ${slug}\`, alles: \`npx zds component ${slug} --detail full\`.`,
			''
		);
		return lines.join('\n');
	}

	const all = examples(def);
	const shown = examplesFor(def, detail);
	lines.push('## Beispiele', '');
	for (const ex of shown) lines.push(`### ${exampleTitle(ex)}`, '', '```html', ex.html, '```', '');

	lines.push('## Regeln', '', 'Prüfbar mit `npx zds check <datei.html>`.', '');
	for (const r of def.rules)
		lines.push(`- **${r.level === 'error' ? 'Fehler' : 'Warnung'}** \`${r.id}\`: ${r.text}`);
	lines.push('');

	lines.push('## Barrierefreiheit', '');
	for (const a of def.a11y) lines.push(`- **${a.topic}:** ${a.text}`);
	lines.push('', '## Zustände', '');
	for (const s of Object.values(def.states))
		lines.push(
			`- ${s.label}${s.implemented ? '' : ` — **nicht umgesetzt**${s.note ? `: ${s.note}` : ''}`}`
		);
	lines.push('');
	for (const s of guide) lines.push(agentLinks(s.text), '');

	const tokens = componentTokens(entry.css);
	const anatomyInfo = anatomy(def, entry.css);
	if (detail === 'compact') {
		const missing = [
			all.length > shown.length &&
				`${all.length - shown.length} ${all.length - shown.length === 1 ? 'weiteres Beispiel' : 'weitere Beispiele'}`,
			tokens.length && 'Tokens',
			anatomyInfo && 'Anatomie',
			'Herkunft'
		].filter(Boolean);
		lines.push(
			`Nicht in dieser Fassung: ${missing.join(', ')}. Alles: \`npx zds component ${slug} --detail full\`.`,
			''
		);
		return lines.join('\n');
	}

	if (tokens.length) {
		lines.push(
			'## Tokens',
			'',
			'Aus dem CSS der Komponente gelesen. Für Anpassungen nur diese Rollen nehmen, keine festen Werte.',
			''
		);
		for (const { group, tokens: list } of tokens)
			lines.push(
				`- **${group}:** ${list.map((t) => `\`${t.name}\` (${t.properties.join(', ')})`).join(', ')}`
			);
		lines.push('');
	}

	if (anatomyInfo) {
		lines.push('## Anatomie', '');
		for (const part of anatomyInfo.parts)
			lines.push(
				`${part.nr}. **${part.label}** (\`${part.selector}${part.target === 'text' ? ' › Text' : ''}\`${part.required === null ? '' : part.required ? ', Pflicht' : ', optional'}): ${part.text}${part.declarations.length ? ` — ${part.declarations.map((/** @type {any} */ d) => `${d.prop}: ${d.value}`).join('; ')}` : ''}`
			);
		lines.push('');
	}
	// Herkunft und Abgleiche zuletzt: für Agenten nur zur Einordnung, nicht zum Bauen.
	const snapshot = def.figma && entry.figmaSnapshot ? normalizeSnapshot(entry.figmaSnapshot) : null;
	const diff = snapshot ? figmaDiff(def, snapshot) : null;
	lines.push('## Herkunft', '', `Quelle: ${def.provenance.source}`);
	if (entry.zeitde) lines.push(zeitdeLine(entry));
	if (def.figma) {
		lines.push(
			`Figma: ${def.figma.url}${diff ? ` (Abgleich vom ${snapshot?.meta.fetchedAt ?? '?'}: ${diff.issues.length ? `${diff.issues.length} ${diff.issues.length === 1 ? 'Abweichung' : 'Abweichungen'}` : 'deckungsgleich'})` : ''}`
		);
		for (const issue of diff?.issues ?? []) lines.push(`- Abweichung zu Figma: ${issue}`);
	}
	lines.push('');
	if (def.related.length) lines.push(`Verwandt: ${def.related.join(', ')}`, '');
	return lines.join('\n');
}

/**
 * Abgleich mit zeit.de in einer Zeile (das Paket ist die Quelle).
 * @param {import('./registry.js').Entry} entry
 */
function zeitdeLine({ css, zeitde }) {
	const { same, onlyLive, onlyPackage, changed } = compareCss(css, zeitde.css);
	const n = onlyLive.length + onlyPackage.length + changed.length;
	return `Abgleich mit zeit.de (Stand ${zeitde.meta.pulledAt}): ${same ? 'live identisch mit dem Paket' : `${n} Regeln weichen live ab`}`;
}
