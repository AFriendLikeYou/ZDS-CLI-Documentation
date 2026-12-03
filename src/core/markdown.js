// @ts-check
/**
 * Komponenten-Doku als Markdown — dieselbe Ausgabe für `zds component`, die
 * `.md`-Fassung der Site, llms.txt-Verweise und den MCP-Text. Eine Funktion,
 * drei Detailstufen (siehe DETAILS in cli/commands.js).
 */
import { DEFAULT_DETAIL } from '../cli/commands.js';
import { anatomy, componentTokens } from './anatomy.js';
import { requiredParts } from './check.js';
import { figmaDiff, normalizeSnapshot } from './figma.js';
import { compositionRulesFor } from './grammar.js';
import { examples, instantiate } from './instantiate.js';
import { COMPONENTS, PACKAGE, TEMPLATES } from './registry.js';
import { compareCss } from './zeitde.js';

/** @typedef {import('../cli/commands.js').DETAILS[number]} Detail */

/** @param {import('./types.js').PropDef} p */
function propType(p) {
	if (p.type === 'enum')
		return Object.keys(p.options)
			.map((v) => `"${v}"`)
			.join(' \\| ');
	return p.type === 'text' ? (p.format === 'number' ? 'number' : 'string') : 'boolean';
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
	'Abgrenzung',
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
 * Beispiele je Fassung: das Standard-Markup einmal (lange Wiederholungen gekürzt), jede Variante nur
 * mit Werten und dem, was sie gegenüber dem Standard ändert; nur die Kurzfassung (brief) zeigt keine.
 * Das ganze Markup einer Variante liefert `zds render` (Gutachten Bausteine, R6: ganze Beispiele je
 * Variante machten teaser full 88 KB groß, 65 KB davon Beispiele).
 * @param {import('./types.js').ComponentDef} def @param {Detail} detail
 * @returns {{ title: string, values: Record<string, unknown>, html?: string, changes?: string }[]}
 */
export function examplesFor(def, detail) {
	if (detail === 'brief') return [];
	const [base, ...rest] = examples(def);
	return [
		{ ...base, html: shortenRepeats(base.html) },
		...rest.map((ex) => ({
			title: ex.title,
			values: ex.values,
			changes: changedLines(base.html, ex.html)
		}))
	];
}

/** Gestalt einer Zeile ohne Texte, Attributwerte und Ziffern: gleich bei Einträgen derselben Liste. */
const lineShape = (/** @type {string} */ line) =>
	line
		.replace(/"[^"]*"/g, '""')
		.replace(/>[^<]*</g, '><')
		.replace(/\d+/g, '0');

/**
 * Lange Wiederholungen in einem Beispiel kürzen (date-picker: alle Jahre 1927–2026 als Knöpfe):
 * Folgen gleich gebauter Zeilen oder Zeilengruppen behalten die ersten zwei und den letzten
 * Eintrag, dazwischen ein Kommentar „… gekürzt“. Nur für die Doku; `zds render` gibt alles aus.
 * @param {string} html
 */
export function shortenRepeats(html) {
	const lines = html.split('\n');
	const shapes = lines.map(lineShape);
	/** @type {string[]} */
	const out = [];
	let i = 0;
	while (i < lines.length) {
		// Größte Folge ab i: Gruppe von p Zeilen, k-mal wiederholt (einzelne Zeilen ab 6, Gruppen ab 4).
		let best = { p: 0, k: 0 };
		for (let p = 1; p <= 12 && i + p <= lines.length; p++) {
			let k = 1;
			while (
				i + (k + 1) * p <= lines.length &&
				shapes.slice(i + k * p, i + (k + 1) * p).every((s, j) => s === shapes[i + j])
			)
				k++;
			if (k >= (p === 1 ? 6 : 4) && p * k > best.p * best.k) best = { p, k };
		}
		if (!best.p) {
			out.push(lines[i++]);
			continue;
		}
		const { p, k } = best;
		const indent = /^\s*/.exec(lines[i])?.[0] ?? '';
		out.push(
			...lines.slice(i, i + 2 * p),
			`${indent}<!-- … gekürzt: ${k - 3} ${p === 1 ? 'gleich gebaute Zeilen' : `gleich gebaute Gruppen zu je ${p} Zeilen`} -->`,
			...lines.slice(i + (k - 1) * p, i + k * p)
		);
		i += k * p;
	}
	return out.join('\n');
}

/**
 * Was eine Variante gegenüber dem Standard ändert: die geänderten Zeilen, gekürzt.
 * @param {string} base @param {string} other
 */
function changedLines(base, other) {
	const before = new Set(base.split('\n').map((l) => l.trim()));
	const diff = other
		.split('\n')
		.map((l) => l.trim())
		.filter((l) => l && !before.has(l));
	if (!diff.length) return 'gleiches Markup';
	const baseLines = base.split('\n').map((l) => l.trim());
	/** Start-Tag und Attribute einer Zeile. @param {string} l */
	const parse = (l) => {
		const m = /^<([a-z0-9-]+)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*\/?>/i.exec(l);
		if (!m) return null;
		const attrs = new Map(
			[...m[2].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map((a) => [a[1], a[2] ?? ''])
		);
		return { tag: m[1], attrs, rest: l.slice(m[0].length) };
	};
	const shown = diff.slice(0, 3).map((line) => {
		const now = parse(line);
		// Gegenstück im Standard: gleiches Tag, gleiche erste Klasse.
		const twin = now
			? baseLines
					.map(parse)
					.find(
						(b) =>
							b &&
							b.tag === now.tag &&
							(b.attrs.get('class') ?? '').split(' ')[0] ===
								(now.attrs.get('class') ?? '').split(' ')[0]
					)
			: null;
		if (!now || !twin) return `neu: \`${line.length > 120 ? `${line.slice(0, 120)}…` : line}\``;
		const changes = [
			...[...now.attrs]
				.filter(([k, v]) => twin.attrs.get(k) !== v)
				.map(([k, v]) => (v ? `${k}="${v}"` : k)),
			...[...twin.attrs.keys()].filter((k) => !now.attrs.has(k)).map((k) => `ohne ${k}`)
		];
		return `\`<${now.tag}${now.attrs.get('class') ? ` .${(now.attrs.get('class') ?? '').split(' ')[0]}` : ''}>\` ${changes.length ? changes.map((c) => `\`${c}\``).join(' ') : 'anderer Inhalt'}`;
	});
	return `${shown.join('; ')}${diff.length > 3 ? ` (und ${diff.length - 3} weitere Zeilen)` : ''}`;
}

/**
 * Wodurch ein Zustand entsteht: Eigenschaft, Klasse oder Pseudoklasse am Zielelement.
 * @param {import('./types.js').ComponentDef} def @param {import('./types.js').StateDef} s
 */
function stateTrigger(def, s) {
	const parts = [];
	if (s.values && Object.keys(s.values).length)
		parts.push(
			Object.entries(s.values)
				.map(([k, v]) => `\`--set ${k}=${v}\``)
				.join(' ')
		);
	if (s.class) parts.push(`Klasse \`.${s.class}\``);
	if (s.force?.length) parts.push(`${s.force.join(', ')} an \`.${s.target ?? def.root}\``);
	return parts.join('; ') || 'Grundzustand';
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
 * Komponenten, deren Klassen im Standard-Markup stecken (ein Teaser trägt Text Button und Bookmark):
 * Ihr CSS und Skript braucht, wer die Komponente einzeln einbindet. Aus dem Markup abgeleitet, damit
 * es keine zweite Liste zu pflegen gibt.
 * @param {import('./types.js').ComponentDef} def
 * @returns {import('./types.js').ComponentDef[]}
 */
export function requiredComponents(def) {
	const used = new Set(
		[...instantiate(def).matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/))
	);
	return [...COMPONENTS.values()]
		.map((e) => e.def)
		.filter((d) => d.slug !== def.slug && used.has(d.root));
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

	// Einbinden ganz nur in full (R6): Die einzelnen Stylesheets und Skripte braucht nur, wer die
	// Komponente einzeln einbindet. Tokens und zds.css nennt jede Stufe: Ohne sie hat keine
	// var(--z-ds-…) einen Wert, und die Komponente steht ungestylt da (so in einem Agenten-Test passiert).
	if (detail !== 'full')
		lines.push(
			`Einbinden: \`dist/tokens.css\` und \`dist/zds.css\` (alle Komponenten); einzeln und mit Skript: \`npx zds component ${slug} --detail full\`.`,
			''
		);
	else {
		lines.push(
			'## Einbinden',
			'',
			'Einfachste Wahl: `dist/tokens.css` und `dist/zds.css` (alle Komponenten und Layout-Grundwerte). Einzeln nur zusammen mit den Tokens, den Layout-Grundwerten und den Komponenten, die im Markup stecken. Pfade ohne Bundler relativ zur Seite (ein Browser kennt keine Paketnamen); mit Bundler `@zeitonline/zds/dist/…` importieren:',
			'',
			'```html',
			'<link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/tokens.css">',
			'<link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/layout.css">'
		);
		const needed = [def, ...requiredComponents(def)];
		for (const d of needed)
			lines.push(
				`<link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/components/${d.slug}/${d.files.css}">`
			);
		for (const d of needed)
			if (d.files.js)
				lines.push(
					`<script type="module" src="node_modules/@zeitonline/zds/dist/components/${d.slug}/${d.files.js}"></script>`
				);
		lines.push('```', '', `Oder ins Projekt kopieren: \`npx zds add ${slug}\``, '');
	}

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
	// Pflichtteile schon in der Kurzfassung: Wer nur sie liest, baut sonst ein halbes Markup.
	const parts = requiredParts(def);
	if (parts.length)
		lines.push(
			`Pflichtteile (fehlt einer, funktioniert ${def.name} nicht): ${parts.map((p) => `\`.${p}\``).join(', ')}.`,
			''
		);
	// Blocks, in denen die Komponente steckt: Agenten sehen gleich die fertige Kombination.
	const inBlocks = [...TEMPLATES.values()].filter(
		(t) =>
			(t.kind ?? (t.uses.includes('page') ? 'page' : 'block')) === 'block' && t.uses.includes(slug)
	);
	if (inBlocks.length)
		lines.push(
			`In Blocks (fertige Kombinationen, \`npx zds template <name>\`): ${inBlocks.map((t) => `\`${t.name}\` (${t.title})`).join(', ')}.`,
			''
		);
	if (detail === 'brief') {
		lines.push(
			`Nicht in dieser Fassung: Beispiele, Regeln, Barrierefreiheit, Zustände${guide.length ? `, ${guide.map((s) => s.title).join(', ')}` : ''}. Mehr: \`npx zds component ${slug}\`, alles: \`npx zds component ${slug} --detail full\`.`,
			''
		);
		return lines.join('\n');
	}

	// Einmal das Standard-Markup, für jede Variante nur der Befehl und was sich ändert (auch in full):
	// Fast gleiche Blöcke kosten Platz und sagen nichts Neues; render liefert sie.
	const [base, ...rest] = examplesFor(def, detail);
	lines.push(
		'## Beispiele',
		'',
		`### ${exampleTitle(base)}`,
		'',
		'```html',
		base.html ?? '',
		'```',
		''
	);
	if (rest.length) lines.push('Varianten (Markup mit `zds render`):', '');
	for (const ex of rest) lines.push(`- ${exampleTitle(ex)}: ${ex.changes}`);
	if (rest.length) lines.push('');

	lines.push('## Regeln', '', 'Prüfbar mit `npx zds check <datei.html>`.', '');
	for (const r of def.rules)
		lines.push(
			`- **${r.level === 'error' ? 'Fehler' : 'Warnung'}** \`${r.id}\`: ${r.text}${r.fix ? ` Lösung: ${r.fix}` : ''}${r.check ? '' : ' (nicht automatisch geprüft, von Hand prüfen)'}`
		);
	// Regeln über den Baustein hinaus (grammar.js): mit Grund, damit klar ist, warum sie gelten.
	for (const r of compositionRulesFor(def.slug))
		lines.push(
			`- **${r.severity === 'error' ? 'Fehler' : 'Warnung'}** \`${r.id}\` (im Zusammenspiel, \`${r.rule}\`): ${r.text} Warum: ${r.why} Lösung: ${r.fix}`
		);
	lines.push('');

	lines.push('## Barrierefreiheit', '');
	for (const a of def.a11y) lines.push(`- **${a.topic}:** ${a.text}`);
	lines.push('', '## Zustände', '', '| Zustand | Auslöser | Umgesetzt |', '|---|---|---|');
	for (const [key, s] of Object.entries(def.states))
		lines.push(
			`| ${s.label} (\`${key}\`) | ${stateTrigger(def, s)} | ${s.implemented ? 'ja' : `nein${s.note ? `: ${s.note}` : ''}`} |`
		);
	lines.push('');
	for (const s of guide) lines.push(agentLinks(s.text), '');

	const tokens = componentTokens(entry.css);
	const anatomyInfo = anatomy(def, entry.css);
	if (detail === 'compact') {
		const missing = [tokens.length && 'Tokens', anatomyInfo && 'Anatomie', 'Herkunft'].filter(
			Boolean
		);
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
