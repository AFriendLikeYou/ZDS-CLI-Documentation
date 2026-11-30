---
title: Loslegen
summary: So arbeitest du mit der CLI-Version — für Design, Redaktion, Produkt und Entwicklung, von „nur nachschlagen“ bis „im eigenen Projekt einbauen“.
category: Erste Schritte
order: 0
updated: November 2026
---

Die CLI-Version ist ein **Baukasten**: Jede Komponente ist einmal beschrieben, und daraus entstehen diese Website, die Hilfen für Entwicklung und KI-Assistenten und die Verbindung zu Figma. Du musst nicht alles kennen — such dir deine Rolle aus.

> **Stand heute:** Pilot mit über 60 Komponenten in drei Ebenen (Atome, Moleküle, Organismen), Vorlagen für ganze Seiten, allen Icons und den Leitfäden zur Barrierefreiheit. Die Website läuft lokal und als passwortgeschützte Vorschau im Netz. Das Paket ist noch nicht veröffentlicht; wo sich das ändert, steht es unten dabei.

## Für alle: nachschlagen

1. Website öffnen — lokal unter `http://localhost:5310` oder über den Vorschau-Link mit Passwort.
2. Auf der Startseite einen der drei Bereiche wählen: **Brandhub** (Marke), **Design-System** (Tokens, Icons, Komponenten) oder **Barrierefreiheit** (Leitfäden und Checklisten). Im Design-System gibt es eine Suche.
3. Auf jeder Komponentenseite: ausprobieren im **Playground**, alle Varianten auf einen Blick, Aufbau in der **Anatomie**, dazu Eigenschaften, Tokens und Regeln. Unter **Figma ↔ Code** steht, wo Figma und Code auseinanderliegen.

Jede Seite lässt sich oben rechts mit **„Seite kopieren“** als Text kopieren, zum Einfügen in einen Chat. Der Pfeil daneben öffnet sie als Markdown und kopiert den Befehl für KI-Assistenten.

## Für alle: mit dem KI-Assistenten

Auf der Startseite kopiert **„Skill für den Assistenten kopieren“** einen kurzen Auftrag. In Claude Code eingefügt, richtet sich der Assistent selbst ein. Danach kennt er die Komponenten und die Leitfäden zur Barrierefreiheit und beantwortet Fragen wie „Wie baue ich bei der ZEIT einen Aufklapper?“ mit echtem Markup.

## Für Redaktion, Design und Produkt: Inhalte bearbeiten

Texte wie Zweck, Barrierefreiheit, Verwendung, FAQ, alle Leitfäden und die Seiten des **Brandhubs** pflegst du im Browser — ohne Technikwissen.

Der Brandhub ist dabei ein eigener Teil der Website: Er gehört nicht zum Baukasten und braucht kein Paket-Release. Er nutzt aber dieselben Farben und Komponenten — Bausteine wie `{{farben:accent}}` oder `{{komponente:button variant=zplus label=Z+ lesen}}` zeigen die echten Werte.

**Heute (lokal, zum Ausprobieren):**

1. In **Chrome oder Edge** öffnen: `http://localhost:5310/admin/index.html` (im eingebauten Browser der Claude-App geht der Ordnerdialog nicht auf).
2. „Work with Local Repository“ klicken und den Ordner **`zds`** wählen.
3. Chrome fragt zweimal nach — Lesen und Bearbeiten erlauben.
4. Links eine Sammlung wählen (Brandhub, Leitfäden, Komponenten), bearbeiten, speichern. Nach wenigen Sekunden zeigt die Website die Änderung.

**Bald (online):** Die Vorschau im Netz hat dieselbe Oberfläche unter `/admin/index.html`. Dort meldest du dich mit GitHub an, bearbeitest und speicherst; die Website zeigt die Änderung nach dem nächsten Bauen. Die Anmeldung mit GitHub ist noch nicht eingerichtet.

## Für Design: mit Figma arbeiten

- **Figma bleibt der Arbeitsort.** Nichts davon ersetzt eure Dateien.
- Auf jeder Komponentenseite zeigt **Figma ↔ Code**, wo Figma und Code auseinanderliegen — Farben, Maße, Zustände, Eigenschaften. Das wird berechnet, niemand pflegt es von Hand. Gibt es eine Komponente nicht in Figma, steht das dort auch.
- Grundlage ist eine Momentaufnahme aus Figma. Heute erneuert sie die Entwicklung von Hand. Geplant ist ein wöchentlicher Abgleich (montags), der Änderungen als Vorschlag zum Prüfen anlegt; dafür fehlt noch der Figma-Zugang im Repo.

## Für Entwicklung: einbauen

**Voraussetzung:** Node 22.

**Die Website selbst starten** (im Ordner `zds`):

```bash
npm install
cd site && npm install && cd ..
npm run site:dev
```

**Im eigenen Projekt nutzen** — heute über den Ordnerpfad, sobald veröffentlicht über den Paketnamen:

```bash
npm install ~/zds                      # heute
npm install @zeitonline/zds            # sobald veröffentlicht
```

Einbinden — Schriften, Tokens, Komponenten-Styles und das Verhalten (z. B. Aufklappen beim Accordion):

```html
<link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/fonts.css" />
<link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/tokens.css" />
<link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/zds.css" />
<script type="module" src="node_modules/@zeitonline/zds/dist/behaviors.js"></script>
```

Icons kommen wie auf zeit.de aus einem Sprite: `dist/icons-sprite.svg` einmal in die Seite einfügen, dann verweist jedes Icon darauf. Das fertige Markup liefert die Icon-Übersicht oder `npx --no-install zds icon <name>`.

Oder nur einzelne Komponenten ins eigene Projekt kopieren:

```bash
npx --no-install zds add button --dir src/zds
```

> **Wichtig, solange das Paket nicht veröffentlicht ist:** Immer `npx --no-install zds` schreiben. Auf npm gibt es ein fremdes Paket mit dem Namen `zds`; ohne `--no-install` würde npx anbieten, dieses zu laden.

### Die wichtigsten Befehle

```bash
npx --no-install zds search aufklapper     # Komponenten und Leitfäden finden
npx --no-install zds component button      # Doku einer Komponente im Terminal
npx --no-install zds render button --set variant=primary --set label="Abo abschließen"
npx --no-install zds preview button        # Vorschau im Browser, hell und dunkel
npx --no-install zds check src/seite.html  # Markup gegen die Regeln prüfen
npx --no-install zds template --list       # Vorlagen: ganze Seiten und Blocks
npx --no-install zds docs loslegen         # diese Seite
npx --no-install zds figma                 # Abgleich mit Figma, alle Komponenten
npx --no-install zds icon bookmark --label Merken  # Icon-Markup; --list zeigt alle
```

`zds check` meldet Zeile, Regel und einen Vorschlag — zum Beispiel einen Tippfehler wie `z-button--primery` mit „Gemeint: `.z-button--primary`?“. Jeder Befehl kann mit `--json` antworten, für Skripte und Agenten.

### Mit KI-Assistenten

Ein Befehl richtet das Projekt ein:

```bash
npx --no-install zds init             # --dry-run zeigt vorher, was geschrieben würde
npx --no-install zds doctor           # später prüfen, ob alles noch aktuell ist
```

`init` schreibt fünf Dinge und überschreibt dabei nichts Fremdes:

| Was | Wohin | Wozu |
|---|---|---|
| Kurzverzeichnis | `AGENTS.md` | Alle Bausteine in je einer Zeile und die wichtigsten Regeln; der Assistent liest es bei jedem Lauf |
| Skill | `~/.claude/skills/zds` | Anleitung für Claude Code |
| Hook | `.claude/settings.json` | Nach jedem Bearbeiten läuft `zds check`, die Meldungen gehen direkt an den Assistenten |
| Agenten | `.claude/agents/` | Kontroll-Agent und Vorschlags-Agent |
| MCP-Server | `.mcp.json`, `.cursor/mcp.json`, `.vscode/mcp.json` | Dieselben Funktionen als Werkzeuge für Claude Code, Cursor und VS Code |

Danach drei Fragen an den Assistenten als Probe: „Welcher Baustein für eine Meldung nach dem Speichern?“, „Wie heißt die Klasse für den Primary-Button?“, „Womit prüfst du eine Seite vor der Abgabe?“ Kann er sie nicht beantworten, fehlt die Einrichtung.

Der MCP-Server von Hand, für andere Werkzeuge: Befehl `npx`, Argumente `--no-install zds mcp`.

### Eine Seite bauen lassen

So geht der Assistent vor, und so geht es auch von Hand:

```bash
npx --no-install zds build "Ressortseite Politik mit Aufmacher und Meistgelesen"   # Startpunkt, Bausteine, Lücken
npx --no-install zds template ressort --plan --out plan.json                        # Bauplan: Bausteine mit Werten als JSON
# plan.json anpassen: Texte in values, Bausteine in children
npx --no-install zds render --from-plan plan.json --document --out seite.html
npx --no-install zds check seite.html      # Regeln
npx --no-install zds inspect seite.html    # in Chrome bei 320, 768 und 1280 px, dazu 1280 px dunkel; Bilder unter .zds/inspect/
```

Der Bauplan ist rund ein Zehntel so lang wie das HTML. Geändert wird der Plan, nicht das HTML. Gibt es für etwas keinen Baustein, setzt der Assistent einen sichtbaren Lücken-Marker, statt etwas nachzubauen.

### Gut fragen

- **Bausteine nennen:** „Drei Buttons nebeneinander, der erste Primary“ statt „mach es schöner“.
- **Sagen, was sich ändern soll:** „Abstand oben auf space-16, sonst nichts ändern“ statt „so wie auf dem Screenshot“. Ein Bild lädt dazu ein, alles anzupassen.
- **Nach dem Ansehen fragen:** „Was hast du angesehen, was nicht?“ Was nicht angesehen wurde, heißt „ungeprüft“.

### Regeln aus Korrekturen

Was Assistenten immer wieder falsch machen, wird zur Regel. Nach einer längeren Arbeit lohnt sich dieser Auftrag:

> Schau dir diese Unterhaltung an. Was musstest du mehr als einmal korrigieren, oder wo habe ich dich korrigiert? Schlag für jeden Fall eine Regel für das ZEIT-Designsystem vor: ein prüfbarer Satz, wo er hingehört (Komponente, Leitfaden oder Prüfregel) und welche Korrektur dahintersteht. Ändere selbst nichts.

Die Vorschläge gehen an das Team des Designsystems.

## Eine Komponente hinzufügen

Im Ordner `zds`:

```bash
npm run new -- fact-box --name "Fact Box"
npm run build
```

Das legt drei Dateien an: Aussehen (`.css`), Eigenschaften und Regeln (`.def.js`) und den Text für Website und Assistenten (`.md`). Website, Befehle, Assistenten und Figma-Abgleich finden die neue Komponente von selbst — es gibt keine Liste, die man pflegen muss. Schritt für Schritt in [Neue Komponente](/docs/neue-komponente), was in den Text gehört in [Aufbau der Komponenten-Doku](/docs/aufbau-der-komponenten-doku).

## Wie Änderungen zu allen kommen

| Was ändert sich? | Wer | Wie es ankommt |
|---|---|---|
| Brandhub-Seite | Redaktion, Marke | speichern → nach dem nächsten Bauen der Website sichtbar (kein Paket-Release) |
| Text, Leitfaden | Redaktion | speichern → Website nach dem nächsten Bauen; Assistenten mit der nächsten Paketversion |
| Aussehen, Regeln | Entwicklung | neue Paketversion → Projekte aktualisieren wie ein App-Update |
| Figma | Design | neue Momentaufnahme → Abgleich zeigt den Unterschied |

Jede Änderung im Repo wird automatisch geprüft (Tests, Bauen der Website, Formatierung); das Ergebnis steht bei GitHub.
