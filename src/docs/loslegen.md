---
title: Loslegen
summary: So arbeitest du mit der CLI-Version — für Design, Redaktion, Produkt und Entwicklung, von „nur nachschlagen“ bis „im eigenen Projekt einbauen“.
category: Erste Schritte
order: 0
updated: Oktober 2026
---

Die CLI-Version ist ein **Baukasten**: Jede Komponente ist einmal beschrieben, und daraus entstehen diese Website, die Hilfen für Entwicklung und KI-Assistenten und die Verbindung zu Figma. Du musst nicht alles kennen — such dir deine Rolle aus.

> **Stand heute:** Pilot mit fünf Komponenten und allen Icons, läuft lokal. Das Paket ist noch nicht veröffentlicht; wo sich das ändert, steht es unten dabei.

## Für alle: nachschlagen

1. Website öffnen — heute lokal unter `http://localhost:5310`.
2. Auf der Startseite **Brandhub** oder **Design-System** wählen. Im Design-System gibt es eine Suche; links stehen Leitfäden, die **Icon-Übersicht** und die Komponenten.
3. Auf jeder Komponentenseite: ausprobieren im **Playground**, Aufbau in der **Anatomie**, Unterschiede zu Figma unter **Figma ↔ Code**, Regeln und Barrierefreiheit weiter unten.

Jede Seite gibt es auch als Text für KI-Assistenten („Als Markdown“).

## Für Redaktion, Design und Produkt: Inhalte bearbeiten

Texte wie Zweck, Barrierefreiheit, Verwendung, FAQ, alle Leitfäden und die Seiten des **Brandhubs** pflegst du im Browser — ohne Technikwissen.

Der Brandhub ist dabei ein eigener Teil der Website: Er gehört nicht zum Baukasten, braucht kein Release und ist nach dem Speichern sofort sichtbar. Er nutzt aber dieselben Farben und Komponenten — Bausteine wie `{{farben:accent}}` oder `{{komponente:button variant=zplus label=Z+ lesen}}` zeigen die echten Werte.

**Heute (lokal, zum Ausprobieren):**

1. In **Chrome oder Edge** öffnen: `http://localhost:5310/admin/index.html` (im eingebauten Browser der Claude-App geht der Ordnerdialog nicht auf).
2. „Work with Local Repository“ klicken und den Ordner **`zds-cli-version`** wählen.
3. Chrome fragt zweimal nach — Lesen und Bearbeiten erlauben.
4. Links eine Sammlung wählen (Brandhub, Leitfäden, Komponenten), bearbeiten, speichern. Nach wenigen Sekunden zeigt die Website die Änderung.

**Später (gehostet):** Link öffnen, mit GitHub anmelden, bearbeiten, speichern. Die Änderung erscheint nach der Freigabe automatisch.

## Für Design: mit Figma arbeiten

- **Figma bleibt der Arbeitsort.** Nichts davon ersetzt eure Dateien.
- Auf jeder Komponentenseite zeigt **Figma ↔ Code**, wo Figma und Code auseinanderliegen — Farben, Maße, Zustände, Eigenschaften. Das wird berechnet, niemand pflegt es von Hand.
- Ist in Figma etwas neu, aktualisiert die Entwicklung die Momentaufnahme (später nachts automatisch). Die Seite zeigt dann den neuen Stand.

## Für Entwicklung: einbauen

**Voraussetzung:** Node 22.

**Die Website selbst starten** (im Ordner `zds-cli-version`):

```bash
npm install
cd site && npm install && cd ..
npm run site:dev
```

**Im eigenen Projekt nutzen** — heute über den Ordnerpfad, sobald veröffentlicht über den Paketnamen:

```bash
npm install ~/zds-cli-version          # heute
npm install @zeitonline/zds            # sobald veröffentlicht
```

Einbinden — Tokens, Komponenten-Styles und das Verhalten (z. B. Aufklappen beim Accordion):

```html
<link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/tokens.css" />
<link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/zds.css" />
<script type="module" src="node_modules/@zeitonline/zds/dist/behaviors.js"></script>
```

Icons kommen wie auf zeit.de aus einem Sprite: `dist/icons-sprite.svg` einmal in die Seite einfügen, dann verweist jedes Icon darauf. Das fertige Markup liefert die Icon-Übersicht oder `npx zds icon <name>`.

Oder nur einzelne Komponenten ins eigene Projekt kopieren:

```bash
npx zds add button --dir src/zds
```

### Die wichtigsten Befehle

```bash
npx zds search aufklapper            # Komponenten und Leitfäden finden
npx zds component button             # Doku einer Komponente im Terminal
npx zds render button --set variant=primary --set label="Abo abschließen"
npx zds check src/seite.html         # Markup gegen die Regeln prüfen
npx zds docs loslegen                # diese Seite
npx zds figma button                 # Abgleich mit Figma
npx zds icon bookmark --label Merken  # Icon-Markup; --list zeigt alle
```

`zds check` meldet Zeile, Regel und einen Vorschlag — zum Beispiel einen Tippfehler wie `z-button--primery` mit „Gemeint: `.z-button--primary`?“. Jeder Befehl kann mit `--json` antworten, für Skripte und Agenten.

### Mit KI-Assistenten

```bash
claude mcp add zds -- npx zds mcp
```

Damit kennt der Assistent die Komponenten, schreibt Markup nach den Regeln und prüft es selbst — immer passend zur installierten Fassung. Für andere Projekte liegt unter `node_modules/@zeitonline/zds/dist/AGENTS.md` ein kurzer Hinweistext zum Einbinden.

## Eine Komponente hinzufügen

Ein neuer Ordner unter `src/components/<name>/` mit drei Dateien:

- `<name>.css` — das Aussehen
- `<name>.def.js` — Eigenschaften, Zustände, Aufbau und Regeln
- `<name>.md` — Zweck, Barrierefreiheit, Verwendung (das bearbeitet auch die Redaktion)

Danach `npm test`. Website, Befehle, Assistenten und Figma-Abgleich finden die neue Komponente von selbst — es gibt keine Liste, die man pflegen muss.

## Wie Änderungen zu allen kommen

| Was ändert sich? | Wer | Wie es ankommt |
|---|---|---|
| Brandhub-Seite | Redaktion, Marke | speichern → sofort sichtbar (gehört der Website, kein Release) |
| Text, Leitfaden | Redaktion | speichern → Website aktualisiert sich |
| Aussehen, Regeln | Entwicklung | neue Paketversion → Projekte aktualisieren wie ein App-Update |
| Figma | Design | neue Momentaufnahme → Abgleich zeigt den Unterschied |
