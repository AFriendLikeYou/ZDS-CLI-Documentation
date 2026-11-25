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
 * @property {{ slug: string, summary: string }[]} components
 * @property {{ slug: string, title: string, summary: string, category: string }[]} docs
 * @property {{ id: string, level: string, text: string }[]} rules       Regeln der Komponenten
 * @property {{ id: string, level: string, text: string }[]} styleRules  Regeln für eigenes CSS
 * @property {number} tokenCount
 */

/** @param {GuideInput} input */
export function guideText({ run, name, version, components, docs, rules, styleRules, tokenCount }) {
	/** @type {Record<string, typeof docs>} */
	const byCategory = {};
	for (const d of docs) (byCategory[d.category] ??= []).push(d);
	const ruleLine = (/** @type {{ id: string, level: string, text: string }} */ r) =>
		`- \`${r.id}\` (${r.level}): ${r.text}`;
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
		`1. Nachschlagen statt raten: \`${run} search <stichwort>\`, dann \`${run} component <slug>\`. Nennt „Wann nicht“ eine andere Komponente (Slug in Klammern), schlag sie nach. Steht dort, dass es noch keine Komponente gibt, bau nichts Eigenes, sondern nenne die Lücke. Steht im Kopf ein Status mit Einschränkung, sag sie dazu.`,
		`2. Markup erzeugen statt erfinden: \`${run} render <slug> --set key=value\`.`,
		`3. Prüfen: \`${run} check <datei>\`. Fehler beheben, Warnungen nur mit Begründung stehen lassen. \`check\` prüft das Markup, nicht ob die Komponente zur Aufgabe passt; das entscheidet „Wann verwenden“ und „Wann nicht“.`,
		'4. Ansehen: Das Ergebnis im Browser öffnen oder fotografieren, auch bei 360 px Breite. Passt es zur Aufgabe, ist die wichtigste Aktion sofort erkennbar, läuft nichts über den Rand?',
		'5. Begrenzen: Höchstens drei Runden aus Prüfen und Ansehen. Danach berichten, was offen bleibt, statt weiter zu raten.',
		'6. Lücken melden: Fehlt eine Komponente oder ein Token, nichts erfinden. Die Lücke im Bericht nennen.',
		'',
		`Für Werkzeuge statt Befehle gibt es denselben Umfang als MCP-Server: \`claude mcp add zds -- ${run} mcp\``,
		'',
		'## Komponenten',
		'',
		...components.map((c) => `- \`${c.slug}\` — ${c.summary}`),
		'',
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
		`${tokenCount} Design-Tokens (Farben hell und dunkel, Schriftgrößen, Abstände, Radien, Schatten). Im CSS als \`var(--z-ds-…)\`; die Liste mit Werten steht in \`dist/tokens.json\` im Paket. Keine festen Werte schreiben, wo es einen Token gibt.`,
		'',
		'## Regeln',
		'',
		...rules.map(ruleLine),
		'',
		'## Eigenes CSS',
		'',
		`\`${run} check\` schaut auch in \`<style>\`-Blöcke und \`style\`-Attribute der Datei:`,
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
		'Führe `npx --no-install zds skill install` aus. Der Befehl legt den Skill unter `~/.claude/skills/zds` an. Gibt es dort schon eine andere Fassung, überschreib sie nicht ungefragt: Zeig der Person den Unterschied und frag nach. Mach danach mit Schritt 3 weiter.',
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
