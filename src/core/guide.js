// @ts-check
/**
 * Texte für KI-Assistenten, in zwei Stufen:
 *
 * - Kern (`guideText`): was ein Assistent bei jeder Aufgabe braucht — Einbinden, Ablauf, die
 *   wichtigsten Regeln, Selbstkontrolle, Bericht, Befehle und ein Verzeichnis mit einer Zeile je
 *   Baustein. `zds guide` gibt ihn aus, der Build legt ihn als dist/AGENTS.md ab. Er bleibt kurz,
 *   weil ein Assistent jedes Byte liest, das ein Befehl ausgibt.
 * - Nachschlagen (`referenceText`): alles Weitere in voller Länge (alle Regeln mit Ausnahmen,
 *   Verwechslungen, Vorlagen mit Bausteinen, Farb-Tokens). Der Build legt es als
 *   dist/reference.md ab; das meiste davon geben auch component, tokens, template und docs aus.
 *
 * Pur: Listen und der Aufruf der CLI kommen herein, gelesen wird nichts. Der Skill (`zds skill`)
 * enthält nur den Verweis auf den Kern. So bekommt ein Assistent immer die Fassung, die zur
 * installierten Version des Designsystems gehört.
 */

/**
 * @typedef {object} GuideInput
 * @property {string} run          Aufruf der CLI, z. B. „npx zds“
 * @property {string} name         Paketname
 * @property {string} version
 * @property {GuideComponent[]} components  ohne Test-Komponenten
 * @property {GuideTemplate[]} templates
 * @property {{ slug: string, title: string, summary: string, category: string }[]} docs
 * @property {Rule[]} rules       Regeln der Komponenten und Regeln für alle Komponenten
 * @property {Rule[]} styleRules  Regeln für eigenes CSS, mit Ausnahmen
 * @property {{ name: string, properties: string[] }[]} [colorTokens]  Farb-Tokens, wie die Komponenten sie nutzen
 * @property {number} tokenCount
 *
 * @typedef {{ slug: string, name: string, status: string, summary: string, aliases: string[], confusedWith: string | null }} GuideComponent
 * @typedef {{ name: string, title?: string, kind?: string, description: string, uses: string[] }} GuideTemplate
 * @typedef {{ id: string, level: string, text: string, exceptions?: string[] }} Rule
 */

/** Wo das Nachschlagen im installierten Paket liegt. */
export const REFERENCE_FILE = 'node_modules/@zeitonline/zds/dist/reference.md';

/** `[Name](slug)` → „Name (\`slug\`)“, wie in der Komponenten-Doku für Agenten. */
const links = (/** @type {string} */ text) =>
	text.replace(/\[([^\]]+)\]\(([a-z0-9-]+)\)/g, '$1 (\`$2\`)').replace(/\s*\n\s*/g, ' ');

/** @param {Rule} r */
const ruleLine = (r) =>
	[
		`- \`${r.id}\` (${r.level}): ${r.text}`,
		...(r.exceptions ?? []).map((e) => `  - Ausnahme: ${e}`)
	].join('\n');

const DEPRECATED = ' (wird abgelöst: nicht neu einsetzen)';

/** Ausführlich: Zweck und andere Namen. Fürs Nachschlagen. @param {GuideComponent} c */
const componentLine = (c) =>
	`- \`${c.slug}\` — ${c.summary}${c.status === 'deprecated' ? DEPRECATED : ''}${c.aliases.length ? ` Auch: ${c.aliases.join(', ')}.` : ''}`;

/**
 * Zweck in wenigen Wörtern: der erste Satzteil des Steckbriefs, höchstens etwa 60 Zeichen; ist er
 * länger, bis zum ersten Komma, sonst wortweise gekürzt. Die Namen müssen im Kern stehen, die
 * ganze Beschreibung nicht (die gibt `component` aus).
 * @param {string} summary
 */
export function shortSummary(summary, max = 60) {
	const text = summary.split(/ — |: |\. |; /)[0].replace(/[.:]$/, '');
	if (text.length <= max) return text;
	const comma = text.indexOf(', ');
	if (comma >= 14 && comma <= max) return text.slice(0, comma);
	const cut = text.slice(0, max);
	return `${cut.slice(0, cut.lastIndexOf(' '))} …`;
}

/** Kurz: eine Zeile je Komponente. @param {GuideComponent} c */
const componentShort = (c) =>
	`- \`${c.slug}\` ${shortSummary(c.summary)}${c.status === 'deprecated' ? DEPRECATED : ''}`;

/**
 * Vorlagen kurz, getrennt nach Seiten und Blocks: Name und Titel.
 * @param {GuideTemplate[]} templates
 */
const templateIndex = (templates) =>
	[
		['Seiten-Vorlagen (Startpunkt einer ganzen Seite):', 'page'],
		['Blocks (Aufbau übernehmen):', 'block']
	].flatMap(([label, kind]) => {
		const list = templates.filter((t) => (t.kind ?? 'page') === kind);
		return list.length
			? [
					label,
					'',
					...list.map((t) => `- \`${t.name}\` ${t.title ?? shortSummary(t.description)}`),
					''
				]
			: [];
	});

/**
 * Die Regeln, die nie fehlen dürfen. Ausgewählt nach dem, was Agenten in den Läufen von
 * evals/ falsch gemacht haben, und nach den häufigsten Befunden von check. In Klammern die
 * Prüfregel, deren Meldung bei einem Verstoß kommt.
 */
const CORE_RULES = [
	'1. Nichts erfinden: nur Komponenten, Eigenschaften, Werte und Tokens aus dem Paket, keine eigenen z-Klassen (`zds/unknown-class`). Varianten über `--set variant=…`, nie als neue Klasse.',
	'2. Nichts nachbauen: kein nacktes `<button>` oder `<input>` (`zds/rebuilt-element`), kein `<div>` als Knopf, kein `href="#"` (`zds/fake-control`), kein eigenes Overlay (`style/overlay-rebuilt`).',
	'3. Platzieren, nicht umgestalten: Eigenes CSS ändert an z-Klassen nur margin, Breite, Position und den Platz in Flex und Grid (`style/restyle-component`). Kein `!important` (`style/important`), keine internen Variablen (`style/private-property`).',
	`4. Werte nur aus Tokens: Farben, Abstände, Radien, Schriftgrößen (\`style/fixed-color\`, \`style/fixed-spacing\` …), keine eigenen Dunkelmodus-Farben (\`style/theme-override\`). Schrift und Icons nur aus dem Paket (\`style/foreign-font\`, \`zds/foreign-icon\`). Ebene „rolle“ vor „palette“. Abstände: \`tokens --purpose Abstand\`.`,
	'5. Seitenrahmen aus `page`, `section`, `grid`, `stack`: kein eigenes Raster, kein eigener Container (`style/own-layout`); Behälter füllt `render` (`children`). Genau ein `<main>` (`page/one-main`), genau eine h1. Vor `<main>` Skip Link und Seitenkopf, danach der Fuß mit Footer (`page/site-header`, `page/site-footer`).',
	'6. Markup vollständig: alle Pflichtteile (`<slug>/missing-part`), je Auswahl ein Wert (`zds/variant-conflict`), jede id einmal (`zds/duplicate-id`).',
	'7. Barrierefrei: alt an jedem Bild (`zds/img-alt`), aria-label an Knöpfen nur mit Icon (`zds/icon-button-label`); Section-Titel h2, Teaser h3 wie in den Vorlagen.',
	'8. Keine Platzhalter wie `[TITEL]` (`zds/placeholder-text`), kein Beispieltext aus `render` wie „Vor 2 Stunden“ (`zds/default-text`).',
	`9. Fehlt eine Komponente, Variante oder ein Token: nicht nachbauen, an die Stelle \`render gap-marker\` und in den Bericht. \`gap\` und \`imagine\` (Entwurf mit \`data-zds-draft\`) nur auf Wunsch der Person.`,
	'10. Bei 320 px läuft nichts seitlich über. Je Abschnitt höchstens ein Primary-Knopf (Pager zählt nicht); die Hauptaktion ist auf beiden Breiten sofort zu sehen.'
];

/** Der zweite Blick vor der Abgabe (Astryx: senkt Nachbauten etwa auf ein Viertel). */
const SELF_CHECK = `Lies die Datei noch einmal ganz. Ersetze style-Attribute, feste Werte, eigene Layout-Hüllen, nachgebaute Elemente und erfundene z-Klassen durch Komponenten und Tokens. Danach \`check\` und \`inspect\` noch einmal.`;

/**
 * Kern der Anleitung (`zds guide`, dist/AGENTS.md). Budget: 12 KB, ein Test hält es fest.
 * @param {GuideInput} input
 */
export function guideText({ run, name, version, components, templates, docs, tokenCount }) {
	/** @type {Record<string, string[]>} */
	const docsByCategory = {};
	for (const d of docs) (docsByCategory[d.category] ??= []).push(`\`${d.slug}\``);
	const pages = templates.filter((t) => (t.kind ?? 'page') === 'page').length;
	return [
		'# ZEIT-Designsystem — Anleitung für KI-Assistenten',
		'',
		`${name} ${version}: ${components.length} Komponenten, ${pages} Seiten-Vorlagen und ${templates.length - pages} Blocks aus HTML und CSS (\`.z-…\`), ${tokenCount} Tokens (\`var(--z-ds-…)\`). Das Paket gilt, Figma und alte Seiten können älter sein: nachschlagen statt erinnern. Befehle beginnen mit \`${run}\`, \`--json\` gibt Daten aus. Als MCP-Werkzeuge (\`zds_build\` …): \`claude mcp add zds -- ${run} mcp\`.`,
		'',
		'## Einbinden',
		'',
		'- `<head>`: erst `dist/fonts.css` (Hausschriften), dann `dist/tokens.css` und `dist/zds.css`, dazu `<script type="module" src=".../dist/behaviors.js">` (Accordion, Toast Message, Link kopieren). Ohne Bundler relativ zur Seite, etwa `node_modules/@zeitonline/zds/dist/zds.css`; `inspect` löst `@zeitonline/zds/dist/…` selbst auf.',
		`- Das Icon-Sprite mit genau den Icons der Seite gehört in \`<body>\`, nach dem Skip Link oder ans Ende: \`${run} icon --sprite bookmark,comment\`. Sonst bleiben Icons leer. Am einfachsten: \`${run} template <name> --document\` liefert die ganze Seite mit \`<head>\`, Skript und Sprite.`,
		'- Toast Message: in einem `<template>`, zeigen mit `showToastMessage` (`dist/components/toast-message/toast-message.js`).',
		'',
		'## Ablauf',
		'',
		'Jede Seite beginnt mit einer Vorlage, nie mit einem leeren Blatt.',
		'',
		`1. **Plan:** ganze Seite → zuerst \`${run} build "<was, Teile mit Komma>"\` (Startpunkt, Blocks, Lücken). Plan kurz nennen, bevor du baust; bei Lücken oder mehreren Kandidaten fragen. „Vorschläge“ nur als Frage.`,
		`2. **Vorlage:** \`${run} template <name>\`. Rahmen, Reihenfolge und Abstände der Abschnitte behalten; Inhalte und ganze Abschnitte ersetzen (aus Blocks) oder weglassen. Passt keine: \`${run} render page\`, je Abschnitt \`render section\`.`,
		`3. **Einzelteile:** Zweck in einem Satz → \`${run} suggest "<Zweck>"\`, nur unter diesen Kandidaten wählen („mehrere“: Person wählen lassen, „unsicher“: fragen, „keine“: Lücke). Dann \`${run} component <slug> --detail brief\`: „Wann verwenden“ und „Wann nicht“ prüfen, Einschränkungen im Status nennen.`,
		`4. **Markup:** nur aus \`${run} render <slug> --set key=value\` oder der Vorlage; danach nur Texte und Eigenschaften ändern, keine Teile weglassen.`,
		`5. **Prüfen:** \`${run} check <datei>\`. Fehler beheben; Warnungen nur mit Grund: \`<!-- zds-ignore <regel> – Grund -->\` (in CSS \`/* … */\`). check sieht das Markup, nicht ob die Komponente passt.`,
		`6. **Ansehen:** \`${run} inspect <datei>\`: 320 und 1280 px, Überlauf mit Ursache, Bilder. Die Bilder wirklich ansehen: Ist etwas abgeschnitten?`,
		'7. **Selbstkontrolle, dann Bericht.** Höchstens drei Runden aus 5 und 6, dann berichten, was offen ist.',
		'',
		`**Bestehende Seite ändern?** Aufbau, Vorlage, Komponenten und Texte behalten, die der Auftrag nicht nennt; nicht neu bauen. Vorher \`check\` auf die alte Fassung, um neue Befunde von alten zu trennen.`,
		'',
		'## Regeln',
		'',
		...CORE_RULES,
		'',
		'## Selbstkontrolle vor der Abgabe',
		'',
		SELF_CHECK,
		'',
		'## Bericht',
		'',
		'- **Geprüft:** was du ausgeführt und angesehen hast, mit Befehl und Breite.',
		'- **Ungeprüft:** was nicht. Das Wort ist „ungeprüft“, nicht „sieht gut aus“.',
		'- **Lücken:** was fehlt und was an seiner Stelle steht, auch Layout oder Schrift nicht aus dem Paket.',
		'- **Entwürfe:** Elemente mit `data-zds-draft`, nicht im System.',
		'',
		'Musstest du etwas mehrmals korrigieren oder hat die Person dich korrigiert, schlag eine prüfbare Regel vor („keine festen Farben“, nicht „sauber gestalten“) und wohin sie gehört. Das Paket änderst du nicht.',
		'',
		'## Fragen und Vorschau',
		'',
		'- Antworte nur, was im Paket steht, mit Quelle (Komponente, Leitfaden); steht es nirgends, nenne die Lücke. Antworte in der Sprache der Frage, erkläre Fachwörter.',
		`- Fragt jemand ausdrücklich nach einem Element, zeig es: \`${run} preview <slug> --set key=value\` (hell/dunkel, Handybreite; \`--and\`, \`--state\`, \`--theme dark\`, eigenes Markup mit \`--html <datei>\`). Keine eigenen Vorschauseiten; in einer eigenen Vorschaufläche (Artifact) die geschriebene Datei zeigen. Sag, was zu sehen ist und mit welchem Befehl.`,
		'',
		'## Befehle',
		'',
		`- \`build\` Seite planen (zuerst); \`template <name>\` / \`--list\`; \`suggest "<Zweck>"\`; \`search <wort>\` (auch andere Namen); \`list\``,
		`- \`component <slug>\`: \`--detail brief\` zum Vergleichen, \`--detail full\` ergänzt Tokens, Anatomie und Herkunft`,
		`- \`render <slug> --set key=value --state <name>\`; \`check <datei>\` und \`inspect <datei>\` (Pflicht vor der Abgabe)`,
		`- \`tokens --purpose Abstand\`; \`icon <name>\` / \`--sprite a,b\`; \`docs <slug>\`; \`preview <slug>\`; \`gap\` und \`imagine\` (nur auf Wunsch); \`manifest\``,
		`- \`agents install\`: \`zds-co-designer\` (Entwurf → Vorschläge, fragt nach) und \`zds-pruefer\` (Urteil gut / nacharbeiten / nicht geprüft je Bereich), beide nur lesend; im MCP-Server die Prompts zds-vorschlagen und zds-pruefen.`,
		'',
		'## Komponenten',
		'',
		...components.map(componentShort),
		'',
		...templateIndex(templates),
		'## Nachschlagen',
		'',
		`- \`${run} component <slug>\`: Regeln, Barrierefreiheit, „Nicht verwechseln mit“.`,
		`- \`${run} tokens\`: Zweck, Ebene, hell und dunkel, wo genutzt. Der Name sagt die Aufgabe (\`text-…\`, \`background-…\`, \`border-…\` …), die Zahl die Abstufung; nach Aufgabe wählen, nicht nach Farbwert.`,
		`- \`${run} docs <slug>\`: ${Object.entries(docsByCategory)
			.map(([category, list]) => `${category} ${list.join(', ')}`)
			.join('; ')}.`,
		`- Meldungen von \`check\` nennen Regel und Ersatz. Alle Regeln mit Ausnahmen, Verwechslungen und Verzeichnisse ausführlich: \`${REFERENCE_FILE}\`.`,
		''
	].join('\n');
}

/**
 * Nachschlagen (dist/reference.md): alles, was der Kern nur kurz nennt, in voller Länge.
 * @param {GuideInput} input
 */
export function referenceText({
	run,
	name,
	version,
	components,
	templates,
	docs,
	rules,
	styleRules,
	colorTokens = [],
	tokenCount
}) {
	/** @type {Record<string, typeof docs>} */
	const byCategory = {};
	for (const d of docs) (byCategory[d.category] ??= []).push(d);
	const confusable = components.filter((c) => c.confusedWith);
	return [
		'# ZEIT-Designsystem — Nachschlagen für KI-Assistenten',
		'',
		`${name} ${version}. Der Kern mit Ablauf und den wichtigsten Regeln steht in \`dist/AGENTS.md\` (\`${run} guide\`). Hier steht alles in voller Länge; Einzelnes geben auch \`${run} component <slug>\`, \`${run} tokens\`, \`${run} template --list\` und \`${run} docs\` aus.`,
		'',
		'## Aufbau',
		'',
		'- Der Code im Paket ist die gültige Fassung. Figma-Entwürfe, Screenshots und alte Seiten können älter sein; im Zweifel gilt das Paket.',
		'- Zwei Ebenen: Komponenten sind Grundbausteine (Button, Accordion), Templates setzen mehrere Komponenten zu einem Seitenbaustein zusammen. Ein Template nutzt Komponenten, nie umgekehrt.',
		'- Varianten stehen in Eigenschaften, nicht im Namen: `--set variant=primary` statt einer neuen Klasse wie `.z-button-primary-big`.',
		'- Etwas wird erst Komponente, wenn zwei unabhängige Stellen es brauchen. Bis dahin bleibt es im Projekt, aus vorhandenen Komponenten gebaut.',
		'',
		'## Formulare',
		'',
		'- Zusammengehörige Felder in eine Reihe (`grid columns=halves`): „Jahr von“ und „Jahr bis“, PLZ und Ort. Kurze Werte schmal (`grid columns=auto-narrow`), Freitext volle Breite.',
		'- Filter direkt unter dem Suchfeld, Gruppen als Radios oder Checkboxen mit Überschrift nebeneinander (`grid columns=auto`). Ein Hauptknopf am Ende.',
		`- Keine Spalte aus schmalen Feldern, neben der die halbe Breite leer bleibt. Mehr: \`${run} docs seiten-bauen\` (Formulare).`,
		'',
		'## Komponenten',
		'',
		...components.map(componentLine),
		'',
		...(confusable.length
			? [
					'## Leicht zu verwechseln',
					'',
					'Vor der Wahl kurz prüfen, ob nicht die andere gemeint ist:',
					'',
					...confusable.map(
						(c) => `- **${c.name}** (\`${c.slug}\`): ${links(c.confusedWith ?? '')}`
					),
					''
				]
			: []),
		...(templates.length
			? [
					'## Templates',
					'',
					...templates.map((t) => `- \`${t.name}\` — ${t.description} (aus: ${t.uses.join(', ')})`),
					''
				]
			: []),
		'## Leitfäden',
		'',
		...Object.entries(byCategory).flatMap(([category, list]) => [
			`### ${category}`,
			'',
			...list.map((d) => `- \`${d.slug}\` — ${d.title}: ${d.summary}`),
			''
		]),
		'## Tokens',
		'',
		`${tokenCount} Design-Tokens (Farben hell und dunkel, Schriftgrößen, Abstände, Radien, Schatten). Im CSS als \`var(--z-ds-…)\`; \`${run} tokens\` zeigt sie mit Zweck und Ebene (\`--purpose Abstand\`). Keine festen Werte schreiben, wo es einen Token gibt. Ebene „rolle“ zuerst; die Grundfarben \`color-general-…\` (Ebene „palette“) nur, wenn keine Rolle passt.`,
		'',
		'Der Name sagt die Aufgabe, die Zahl die Abstufung: `text-…` für Schrift und Icons, `background-…` für Flächen, `border-…` für Linien, `focus-…` für den Fokusrahmen, `error-…` für Fehler, `accent-…` für den Markenakzent. Wähle nach Aufgabe, nicht nach dem Farbwert: Zwei Tokens können heute gleich aussehen und sich im dunklen Modus unterscheiden.',
		'',
		...(colorTokens.length
			? [
					'So nutzen die Komponenten die Farb-Tokens:',
					'',
					...colorTokens.map((t) => `- \`${t.name}\`: ${t.properties.join(', ')}`),
					''
				]
			: []),
		'## Regeln',
		'',
		...rules.map(ruleLine),
		'',
		'## Eigenes CSS',
		'',
		`\`${run} check\` schaut auch in \`<style>\`-Blöcke, \`style\`-Attribute und CSS-Dateien. Eine begründete Ausnahme steht als Kommentar in der Datei: \`<!-- zds-ignore <regel> – Grund -->\` (in CSS \`/* … */\`); ohne Grund gilt sie nicht. Die Ausnahmen der Regeln selbst stehen bei der Regel:`,
		'',
		...styleRules.map(ruleLine),
		''
	].join('\n');
}

/**
 * Inhalt der Skill-Datei (SKILL.md): Name, wann der Skill greift, und der eine Schritt.
 * @param {{ run: string }} input
 */
export function skillText({ run }) {
	return [
		'---',
		'name: zds',
		'description: ZEIT-Designsystem (ZDS) — Fragen zu Komponenten, Design-Tokens, Barrierefreiheit und Regeln beantworten, gültiges Markup erzeugen und HTML prüfen. Nutzen, sobald es um ZEIT-Oberflächen, ZDS-Komponenten (Klassen mit .z-), Tokens (--z-ds-…) oder die Accessibility-Leitfäden geht — auch wenn nur gefragt wird, „wie macht man das bei der ZEIT“.',
		'---',
		'',
		`Führe \`${run} guide\` aus und folge der Anleitung, die der Befehl ausgibt.`,
		'',
		'Die Anleitung kommt aus der installierten Fassung des Designsystems und ist damit immer aktuell. Sie nennt die Befehle zum Nachschlagen, Erzeugen und Prüfen sowie alle Komponenten und Leitfäden.',
		''
	].join('\n');
}

/**
 * Auftrag zum Kopieren: Wer ihn einem KI-Assistenten gibt, bekommt das Designsystem eingerichtet
 * und in derselben Unterhaltung eine erste Antwort. Aufbau nach dem Vorbild des Twombly-Auftrags:
 * erst prüfen, was schon da ist; je Assistent ein Weg; bei Fehlern nicht basteln, sondern den
 * Befehl direkt nutzen; Grenzen offen nennen.
 * @param {{ name: string }} input
 */
export function setupPromptText({ name }) {
	return [
		'# ZEIT-Designsystem einrichten und die erste Frage beantworten',
		'',
		'Arbeite im aktuellen Projekt der Person und in dem Assistenten, in dem du gerade läufst. Dass auf dem Rechner noch andere Assistenten installiert sind, sagt nichts darüber, welcher gerade läuft.',
		'',
		'1. Schau zuerst, ob das Designsystem schon da ist: ein Skill namens „zds“ oder Werkzeuge, die mit `zds_` beginnen (`zds_search`, `zds_component`, `zds_check`). Wenn ja, überspring die Einrichtung und geh zu Schritt 3.',
		'2. Sonst richte es ein, wie es unten für deinen Assistenten steht. Es braucht Node.js 22 oder neuer. Erkläre jede Rückfrage nach einer Erlaubnis, die die Person beantworten muss. Scheitert die Einrichtung oder hängt sie an Rechten, dann such nicht lange nach der Ursache: Sag in einer Zeile, was nicht ging, und mach mit Schritt 3 über den Befehl weiter. Der Skill lässt sich später nachholen.',
		'3. Mach in dieser Unterhaltung weiter, ohne auf einen Neustart zu warten. Ein neuer Skill wird meist erst in der nächsten Unterhaltung geladen. Führe deshalb `npx --no-install zds guide` aus und folge der Anleitung, die der Befehl ausgibt. Beantworte dann als Test: „Welche Button-Variante nehme ich für die Hauptaktion?“ und nenne, wo du es nachgeschlagen hast.',
		'',
		'Sag am Ende in zwei Sätzen, was die Person dich jetzt fragen kann.',
		'',
		'## Was du damit weißt und was nicht',
		'',
		'Du kennst danach die Komponenten, die Design-Tokens, die Prüfregeln und die Leitfäden zur Barrierefreiheit. Den Brandhub (Logo, Markenfarben, Typografie der Marke) kennst du noch nicht. Fragt jemand danach, sag das, statt zu raten.',
		'',
		'Alles läuft auf dem Rechner der Person. Es wird nichts hochgeladen.',
		'',
		'## Wenn das Paket fehlt',
		'',
		`${name} ist noch nicht öffentlich. Meldet \`npx --no-install zds\`, dass es den Befehl nicht gibt, ist das Paket in diesem Projekt nicht installiert. Lass dabei \`--no-install\` nie weg und installiere kein Paket, das nur \`zds\` heißt: Auf npm gibt es ein fremdes Paket dieses Namens, das nichts mit der ZEIT zu tun hat. Liegt das Repo des Designsystems auf dem Rechner (ein Ordner, dessen \`package.json\` den Namen ${name} trägt), führe die Befehle dort mit \`npm run zds --\` aus, zum Beispiel \`npm run zds -- skill install\`. Gibt es weder Paket noch Repo, such nicht weiter: Sag der Person, dass sie Zugang zum Repo braucht.`,
		'',
		'## Claude Code',
		'',
		'Führe `npx --no-install zds skill install` aus. Der Befehl legt den Skill unter `~/.claude/skills/zds` an. Gibt es dort schon eine andere Fassung, überschreib sie nicht ungefragt: Zeig der Person den Unterschied und frag nach.',
		'',
		'Biete danach zwei Ergänzungen an, die Dateien im Projekt ändern. Frag vorher und führe sie nur nach einem Ja aus:',
		'',
		'- `npx --no-install zds index install` schreibt ein Kurzverzeichnis aller Bausteine und die wichtigsten Regeln in die AGENTS.md des Projekts. Das lesen Assistenten bei jedem Lauf. Liest der Assistent CLAUDE.md, muss dort `@AGENTS.md` stehen; der Befehl sagt es, falls es fehlt.',
		'- `npx --no-install zds hook install` trägt in `.claude/settings.json` ein, dass jede bearbeitete HTML- oder Vorlagendatei automatisch geprüft wird. Die Meldungen kommen direkt beim Assistenten an.',
		'',
		'Mach danach mit Schritt 3 weiter.',
		'',
		'## Assistenten mit lokalen MCP-Servern',
		'',
		'Trag einen lokalen Server namens `zds` ein, mit dem Befehl `npx` und den Argumenten `["--no-install", "zds", "mcp"]`. Lade den Assistenten neu, falls nötig, und prüfe, dass `zds_search` verfügbar ist. Nutze dann die Werkzeuge statt der Befehle.',
		'',
		'## Assistenten, die nur Befehle ausführen können',
		'',
		'Führe `npx --no-install zds guide` im Projekt aus und folge der Anleitung. Mehr ist nicht nötig.',
		''
	].join('\n');
}

/** Marken um den Block in AGENTS.md: Alles dazwischen schreibt `zds index install` neu. */
export const INDEX_START =
	'<!-- zds:start (von `zds index install` geschrieben, nicht von Hand ändern) -->';
export const INDEX_END = '<!-- zds:end -->';

/**
 * Kurzverzeichnis für die AGENTS.md eines Projekts: Agenten lesen diese Datei bei jedem Lauf.
 * Deshalb steht hier nur das Nötigste: wo die Anleitung steht, welche Bausteine es gibt und die
 * Regeln, die nie fehlen dürfen. Alles Weitere steht in `zds guide`.
 * @param {{ run: string, components: GuideComponent[], templates: GuideTemplate[] }} input
 */
export function indexText({ run, components, templates }) {
	return [
		INDEX_START,
		'## ZEIT-Designsystem',
		'',
		`Bevor du eine Oberfläche baust oder änderst: \`${run} guide\` ausführen (oder den Skill „zds“ laden) und der Anleitung folgen. Details zu einem Baustein: \`${run} component <slug>\`.`,
		'',
		'Komponenten:',
		'',
		...components.map(componentShort),
		'',
		// Vorlagen kurz: Name und Titel; die strukturelle Beschreibung liefert zds template --list.
		...templateIndex(templates),
		'Ablauf:',
		'',
		`1. Ganze Seite: zuerst \`${run} build "<was, Teile mit Komma>"\`. Er nennt Startpunkt, Blocks, Lücken und Vorschläge (Ergänzungen, die die Idee nicht nennt: der Person als Frage nennen, nicht einbauen). Einzelnes Element: \`${run} suggest "<Zweck>"\`, dann \`${run} component <slug> --detail brief\`. „keine“ heißt: nicht nachbauen, Lücke nennen. Den Plan vor dem Bauen in wenigen Zeilen nennen; bei Lücken oder mehreren Kandidaten fragen statt raten.`,
		`2. Markup nur aus \`${run} template <name>\` (Seite, Block) oder \`${run} render <slug>\`, dann nur Texte und Eigenschaften ändern. Bestehende Seite: Aufbau und Komponenten behalten, nur das Verlangte ändern.`,
		`3. Pflicht vor der Abgabe: \`${run} check <datei>\`, dann \`${run} inspect <datei>\` und die Bilder bei 320 und 1280 px wirklich ansehen.`,
		'',
		'Regeln:',
		'',
		'- Werte nur aus Tokens (`var(--z-ds-…)`), keine festen Farben, Abstände, Radien oder Schriftgrößen.',
		'- Komponenten platzieren, nicht umgestalten: Eigenes CSS ändert nur Abstand nach außen, Breite und Platz im Layout.',
		'- Seitenrahmen aus `page`, `section`, `grid` und `stack`: kein eigenes Raster, kein eigener Container.',
		'- Kein nachgebauter Knopf, kein eigenes Overlay, keine eigenen Dunkelmodus-Farben: dafür gibt es Komponenten und Tokens.',
		'- Fehlt eine Komponente, eine Variante oder ein Token, nichts nachbauen: die Lücke nennen und im Entwurf an der Stelle einen Gap Marker setzen (`render gap-marker`, grau und gestrichelt, mit Verweis auf den Slack-Kanal #designsystem).',
		'- Bericht: geprüft, ungeprüft, Lücken, Entwürfe. Was du nicht angesehen hast, heißt „ungeprüft“.',
		'',
		`Selbstkontrolle vor dem Abgeben: ${SELF_CHECK}`,
		INDEX_END
	].join('\n');
}

/**
 * Den Block in eine vorhandene AGENTS.md einsetzen: ersetzt einen früheren Block, sonst ans Ende.
 * @param {string} existing  bisheriger Inhalt ('' wenn die Datei fehlt)
 * @param {string} block
 */
export function mergeIndex(existing, block) {
	const start = existing.indexOf(INDEX_START.slice(0, 14));
	const end = existing.indexOf(INDEX_END);
	if (start >= 0 && end > start)
		return existing.slice(0, start) + block + existing.slice(end + INDEX_END.length);
	return existing.trim() ? `${existing.trimEnd()}\n\n${block}\n` : `${block}\n`;
}

/** Dateien, die `zds check` lesen kann: HTML, Vorlagen, deren Markup wie HTML aussieht, und CSS. */
export const HOOK_FILES = /\.(?:html?|svelte|vue|astro|njk|hbs|twig|css)$/i;

/**
 * Hook für Claude Code: Nach jedem Bearbeiten einer Datei prüft `zds check --hook` sie, damit der
 * Assistent nicht daran denken muss. Meldungen gehen an den Assistenten zurück.
 * @param {{ run: string }} input
 */
export function hookCommand({ run }) {
	return `${run} check --hook`;
}

/**
 * Den Hook in eine vorhandene .claude/settings.json einsetzen, ohne anderes zu verändern.
 * Steht derselbe Befehl schon drin, bleibt alles, wie es ist.
 * @param {Record<string, any>} settings
 * @param {string} command
 */
export function mergeHook(settings, command) {
	const next = structuredClone(settings);
	next.hooks ??= {};
	next.hooks.PostToolUse ??= [];
	const present = next.hooks.PostToolUse.some((/** @type {any} */ m) =>
		(m.hooks ?? []).some((/** @type {any} */ h) => h.command === command)
	);
	if (!present)
		next.hooks.PostToolUse.push({
			matcher: 'Edit|MultiEdit|Write',
			hooks: [{ type: 'command', command }]
		});
	return { settings: next, changed: !present };
}
