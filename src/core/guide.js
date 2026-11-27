// @ts-check
/**
 * Anleitung für KI-Assistenten — der Text, den `zds guide` ausgibt und den der Build als
 * dist/AGENTS.md ablegt. Pur: Listen und der Aufruf der CLI kommen herein, gelesen wird nichts.
 *
 * Der Skill (`zds skill`) enthält nur den Verweis auf diese Anleitung. So bekommt ein Assistent
 * immer die Fassung, die zur installierten Version des Designsystems gehört.
 */

/**
 * @typedef {object} GuideInput
 * @property {string} run          Aufruf der CLI, z. B. „npx zds“
 * @property {string} name         Paketname
 * @property {string} version
 * @property {GuideComponent[]} components  ohne Test-Komponenten
 * @property {{ name: string, description: string, uses: string[] }[]} templates
 * @property {{ slug: string, title: string, summary: string, category: string }[]} docs
 * @property {Rule[]} rules       Regeln der Komponenten und Regeln für alle Komponenten
 * @property {Rule[]} styleRules  Regeln für eigenes CSS, mit Ausnahmen
 * @property {{ name: string, properties: string[] }[]} colorTokens  Farb-Tokens, wie die Komponenten sie nutzen
 * @property {number} tokenCount
 *
 * @typedef {{ slug: string, name: string, status: string, summary: string, aliases: string[], confusedWith: string | null }} GuideComponent
 * @typedef {{ id: string, level: string, text: string, exceptions?: string[] }} Rule
 */

/** `[Name](slug)` → „Name (\`slug\`)“, wie in der Komponenten-Doku für Agenten. */
const links = (/** @type {string} */ text) =>
	text.replace(/\[([^\]]+)\]\(([a-z0-9-]+)\)/g, '$1 (\`$2\`)').replace(/\s*\n\s*/g, ' ');

/** @param {Rule} r */
const ruleLine = (r) =>
	[
		`- \`${r.id}\` (${r.level}): ${r.text}`,
		...(r.exceptions ?? []).map((e) => `  - Ausnahme: ${e}`)
	].join('\n');

/** @param {GuideComponent} c */
const componentLine = (c) =>
	`- \`${c.slug}\` — ${c.summary}${c.status === 'deprecated' ? ' (wird abgelöst: nicht neu einsetzen)' : ''}${c.aliases.length ? ` Auch: ${c.aliases.join(', ')}.` : ''}`;

/** @param {GuideInput} input */
export function guideText({
	run,
	name,
	version,
	components,
	templates,
	docs,
	rules,
	styleRules,
	colorTokens,
	tokenCount
}) {
	/** @type {Record<string, typeof docs>} */
	const byCategory = {};
	for (const d of docs) (byCategory[d.category] ??= []).push(d);
	const confusable = components.filter((c) => c.confusedWith);
	return [
		'# ZEIT-Designsystem — Anleitung für KI-Assistenten',
		'',
		`Du hilfst jemandem, mit dem ZEIT-Designsystem zu arbeiten (${name} ${version}). Alles Wissen dazu steht im Paket. Schlag nach, statt aus dem Gedächtnis zu antworten: Das Paket ist die gültige Fassung.`,
		'',
		`Die Befehle unten beginnen mit \`${run}\`. Jeder gibt mit \`--json\` Daten statt Text aus.`,
		'',
		'## Fragen zum System beantworten',
		'',
		`1. Suchen: \`${run} search <stichwort>\` findet Komponenten. Die Leitfäden stehen unten; \`${run} docs <slug>\` gibt einen ganz aus.`,
		`2. Nachlesen: \`${run} component <slug>\` nennt zuerst, wann die Komponente passt und wann nicht, dann Einbinden, Eigenschaften, Beispiele, Regeln, Barrierefreiheit und Hinweise zum Einbauen. Zum Vergleichen mehrerer Kandidaten reicht \`--detail brief\`; \`--detail full\` ergänzt Tokens, Anatomie und Herkunft.`,
		'3. Antworten: nur, was dort steht. Sag dazu, woher es kommt (welche Komponente, welcher Leitfaden).',
		'4. Steht es nirgends, sag das offen und nenne die Lücke. Nichts ergänzen, was plausibel klingt.',
		'',
		'Antworte in der Sprache der Frage. Erkläre Fachwörter, wenn die Person selbst keine benutzt.',
		'',
		'## Elemente zeigen',
		'',
		`Fragt jemand ausdrücklich nach einem Element (einer Komponente, einer Variante, einem Zustand oder einem Baustein daraus), zeig es zusätzlich zur Antwort: \`${run} preview <slug> --set key=value\` öffnet eine Vorschau im Browser, mit Umschalter für hell und dunkel und für Handybreite.`,
		'',
		`- Mehrere nebeneinander, etwa Haupt- und Nebenaktion: \`${run} preview button --set variant=primary --set label=Speichern --and "button label=Abbrechen"\`.`,
		'- Ein Zustand: `--state <name>`. Dunkel beginnen: `--theme dark`.',
		`- Eigenes Markup aus mehreren Bausteinen: erst mit \`${run} check <datei>\` prüfen, dann \`${run} preview --html <datei>\`.`,
		'- Keine eigenen Vorschauseiten zusammenbauen: Der Befehl bringt das gültige CSS mit.',
		'- Gibt es in deiner Umgebung eine eigene Vorschaufläche (etwa ein Artifact), zeig dort den Inhalt der geschriebenen Datei; mit `--no-open` bleibt der Browser zu.',
		'- Sag in der Antwort, was die Vorschau zeigt und mit welchem Befehl sie entstanden ist. Geht es nur um Regeln oder Text, braucht es keine Vorschau.',
		'',
		'## Oberflächen bauen',
		'',
		`0. Aus einem Entwurf oder einer Aufgabe bauen? Erst je Element den Zweck in einem Satz beschreiben und \`${run} suggest "<Zweck>"\` fragen. Die Vorauswahl kommt fest aus dem Katalog; schlag nur unter diesen Kandidaten vor. Ergebnis „mehrere“: die Person wählen lassen. „unsicher“: der eine Kandidat ist schwach belegt, als Frage stellen. „keine“: nichts nachbauen, die Lücke nennen und fragen. Ein Element aus mehreren Teilen (Formular mit Feld, Häkchen und Knopf) in Teile zerlegen und je Teil fragen.`,
		`1. Nachschlagen statt raten: \`${run} search <stichwort>\`, dann \`${run} component <slug>\`. Die Suche kennt auch andere Namen (etwa „Toast“ für die Toast Message). Nennt „Wann nicht“ eine andere Komponente (Slug in Klammern), schlag sie nach. Steht dort, dass es noch keine Komponente gibt, bau nichts Eigenes, sondern nenne die Lücke. Steht im Kopf ein Status mit Einschränkung, sag sie dazu.`,
		`2. Erst Templates, dann Einzelteile: Brauchst du mehrere Komponenten zusammen, schau zuerst in \`${run} template --list\`.`,
		`3. Markup erzeugen statt erfinden: \`${run} render <slug> --set key=value\`. Danach nur Texte und Eigenschaften ändern; keine Teile weglassen und keine z-Klassen erfinden. \`render\` nennt Texte, die noch auf der Vorgabe stehen (Beispieltexte, ids): ersetzen, wo sie nicht passen.`,
		'4. Platzieren, nicht umgestalten: Eigenes CSS ändert an einer Komponente nur den Abstand nach außen, die Breite und den Platz im Layout. Passt keine Variante, nenne die Lücke, statt die Komponente umzubauen.',
		`   Seitenlayout (Raster, Spalten, Seitenbreiten, Abstände zwischen Abschnitten) hat das Designsystem noch nicht. Bis dahin: schlichtes CSS mit Flexbox oder Grid, Abstände nur aus \`${run} tokens --purpose Abstand\`, keine eigenen z-Klassen, und im Bericht sagen, dass das Layout nicht aus dem Paket kommt.`,
		`5. Prüfen: \`${run} check <datei>\`. Fehler beheben, Warnungen nur mit Begründung stehen lassen. Jede Meldung sagt, was stattdessen gilt. \`check\` prüft das Markup, nicht ob die Komponente zur Aufgabe passt; das entscheidet „Wann verwenden“ und „Wann nicht“.`,
		`6. Ansehen: \`${run} inspect <datei>\` öffnet die Seite bei 360 und 1280 px, meldet seitlichen Überlauf mit Ursache und schreibt Bilder. Die Bilder wirklich ansehen: Passt es zur Aufgabe, ist die wichtigste Aktion sofort erkennbar, ist nichts abgeschnitten?`,
		'7. Begrenzen: Höchstens drei Runden aus Prüfen und Ansehen. Danach berichten, was offen bleibt, statt weiter zu raten.',
		`8. Lücken melden: Fehlt eine Komponente, eine Variante oder ein Token, nichts erfinden. Die Lücke im Bericht nennen; auf Wunsch der Person mit \`${run} gap "<element>" --context "<wo>"\` festhalten.`,
		'9. Ehrlich berichten: Sag getrennt, was du geprüft und angesehen hast und was nicht. Was du nicht angesehen hast, heißt „ungeprüft“.',
		'',
		'## Eine ganze Seite einbinden',
		'',
		'- Im <head>: `dist/tokens.css` und `dist/zds.css` aus @zeitonline/zds, dazu `<script type="module" src=".../dist/behaviors.js">` für Accordion, Toast Message und Copy Link.',
		`- Icons verweisen auf ein Sprite: einmal am Anfang von <body> das Sprite mit genau den Icons der Seite einfügen, \`${run} icon --sprite bookmark,comment\` (über MCP: zds_icon mit sprite). Sonst bleiben Icons leer; \`check\` nennt die fehlenden Namen.`,
		'- Was erst bei einem Anlass erscheint (Toast Message), liegt in einem <template> und wird mit `showToastMessage` aus `dist/components/toast-message/toast-message.js` gezeigt.',
		'- Die Hausschriften (Tablet Gothic, Tiemann) liefert das Paket nicht mit; auf zeit.de sind sie geladen. Anderswo fällt die Schrift auf Systemschriften zurück: im Bericht sagen.',
		'',
		`Für Werkzeuge statt Befehle gibt es denselben Umfang als MCP-Server: \`claude mcp add zds -- ${run} mcp\``,
		'',
		'## Mitgelieferte Agenten',
		'',
		`Zwei Agenten mit festem Auftrag, beide nur lesend: \`zds-co-designer\` übersetzt einen Entwurf in Vorschläge aus dem Katalog und fragt nach, statt zu entscheiden; \`zds-pruefer\` prüft Gebautes über \`check\` hinaus (Einsatz, Ansicht, ehrliche Lücken). Einrichten für Claude Code: \`${run} agents install\`. Im MCP-Server als Prompts zds-vorschlagen und zds-pruefen.`,
		'',
		'## Aufbau',
		'',
		'- Der Code im Paket ist die gültige Fassung. Figma-Entwürfe, Screenshots und alte Seiten können älter sein; im Zweifel gilt das Paket.',
		'- Zwei Ebenen: Komponenten sind Grundbausteine (Button, Accordion), Templates setzen mehrere Komponenten zu einem Seitenbaustein zusammen. Ein Template nutzt Komponenten, nie umgekehrt.',
		'- Varianten stehen in Eigenschaften, nicht im Namen: \`--set variant=primary\` statt einer neuen Klasse wie \`.z-button-primary-big\`.',
		'- Etwas wird erst Komponente, wenn zwei unabhängige Stellen es brauchen. Bis dahin bleibt es im Projekt, aus vorhandenen Komponenten gebaut.',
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
		'Der Name sagt die Aufgabe, die Zahl die Abstufung: \`text-…\` für Schrift und Icons, \`background-…\` für Flächen, \`border-…\` für Linien, \`focus-…\` für den Fokusrahmen, \`error-…\` für Fehler, \`accent-…\` für den Markenakzent. Wähle nach Aufgabe, nicht nach dem Farbwert: Zwei Tokens können heute gleich aussehen und sich im dunklen Modus unterscheiden.',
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
		'',
		'## Regeln verbessern',
		'',
		'Musstest du bei dieser Arbeit etwas mehr als einmal korrigieren, oder hat die Person dich korrigiert? Dann schlag am Ende eine Regel für das Designsystem vor: ein Satz, so genau, dass er sich prüfen lässt (nicht „sauber gestalten“, sondern „keine festen Farben“), dazu, wo er hingehört (Komponente, Leitfaden oder Prüfregel) und welche Korrektur dahintersteht. Ändere das Paket nicht selbst.',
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
 * @param {{ run: string, components: GuideComponent[], templates: { name: string, description: string }[] }} input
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
		...components.map(componentLine),
		'',
		...(templates.length
			? ['Templates:', '', ...templates.map((t) => `- \`${t.name}\` — ${t.description}`), '']
			: []),
		'Regeln:',
		'',
		`- Markup mit \`${run} render <slug>\` erzeugen, nicht abschreiben oder erfinden.`,
		`- Nach jeder Änderung \`${run} check <datei>\`. Jede Meldung sagt, was stattdessen gilt.`,
		'- Werte nur aus Tokens (`var(--z-ds-…)`), keine festen Farben, Abstände oder Radien.',
		'- Komponenten platzieren, nicht umgestalten: Eigenes CSS ändert nur Abstand nach außen, Breite und Platz im Layout.',
		'- Fehlt eine Komponente, eine Variante oder ein Token, nichts nachbauen: die Lücke nennen.',
		'- Was du nicht angesehen hast, heißt „ungeprüft“.',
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
