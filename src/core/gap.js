// @ts-check
// Lücken im System: Arten, Kanal, Eintrag und Zusammenfassung der Liste, dazu der Bauauftrag imagine.
// Gesendet oder entworfen wird hier nichts; das tut der Assistent nach Bestätigung.
import { suggestFor } from './suggest.js';
import { ZdsError } from './errors.js';
import { COMPONENTS } from './registry.js';
import { tasteLines } from './taste.js';
import { tokens } from './tokens.js';
import { suggest } from './search.js';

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
/** Ideen, für die eine Datengrafik aus zds_preview chart reicht. */
const CHART_IDEA =
	/sitzverteilung|parlament|bundestag|landtag|halbkreis|wahlergebnis|anteil|verteilung|rangliste|balken|diagramm|chart|grafik|prozent|umfrage|statistik/i;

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
 * @param {{ brief?: boolean }} [opts]  brief: Geschmack nur als Kernsatz, Verbote und Prüfliste
 */
export function imagine(idea, { brief = false } = {}) {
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
		// Wie es aussehen soll: der Geschmack von zeit.de (taste.js), mit den Prüfungen dazu. Kurz
		// (brief): nur Kernsatz, Verbote und Prüfliste, für den zweiten Entwurf im selben Gespräch.
		taste: brief
			? tasteLines(text).filter((l) => /^(Kernsatz|Nie|Vor der Abgabe):/.test(l))
			: tasteLines(text),
		// Datengrafiken baut der Server aus Daten: viel schneller als eigenes SVG-Markup
		...(CHART_IDEA.test(text)
			? {
					chart:
						'Datengrafik? Erst zds_preview mit chart { type: hemicycle | stacked | ranked, data: [{ name, value }] } versuchen: Der Server baut Geometrie und Markup aus Tokens. Bundestag mit echten Zahlen: chart { preset: "bundestag-21" }. Eigenes Markup nur, wenn keine Art passt.'
				}
			: {}),
		markup:
			'<div class="z-<name>" data-zds-draft="<name>" role="…" aria-label="…">…</div> (Teile aus render einsetzen, eigenes CSS in <style> nur mit Tokens)',
		next: 'Entwurf bauen, dann zds check (meldet den Entwurf, prüft Tokens und Barrierefreiheit) und zds inspect; im Bericht als Entwurf mit Vorschlag nennen. Auf Wunsch der Person mit zds gap festhalten.'
	};
}
