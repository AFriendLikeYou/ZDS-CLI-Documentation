# ZDS · CLI-Version — das ZEIT-Designsystem als Paket

Ein Pilot dafür, das ZEIT-Designsystem **aus einem einzigen Paket** bereitzustellen: für
Design, die Doku-Website, Entwicklung und KI-Assistenten. Jede Komponente wird **einmal
beschrieben**, alles andere entsteht daraus:

- eine **Doku-Website** mit Playground, Anatomie, Regeln und Barrierefreiheit
- **fertiges Markup und CSS** zum Einbinden in jedes Projekt (Svelte, Angular, reines HTML)
- eine **Prüfung** für eigenes HTML (`zds check`)
- **Hilfen für KI-Assistenten** (MCP-Server, `llms.txt`, `AGENTS.md`)
- ein **Abgleich mit Figma** und mit dem CSS, das heute auf zeit.de läuft

Der Grundsatz: **Code ist die Wahrheit, Figma ist der Vorschlag.** Abgleiche zeigen
Unterschiede an, sie überschreiben nie automatisch eine Seite. Warum wir das machen, das
Zielbild und die offenen Fragen an die Entwicklung stehen in **[ZIELBILD.md](ZIELBILD.md)**.

## Schnellstart

Voraussetzung: [Node.js](https://nodejs.org) **22 oder neuer** und Zugriff auf das Repo.

```bash
git clone git@github.com:AFriendLikeYou/ZDS-CLI-Documentation.git
cd ZDS-CLI-Documentation
npm install && (cd site && npm install)
```

### 1. Die Doku-Website starten

```bash
npm run site:dev
```

Dann <http://localhost:5173> öffnen. Die Seite baut das Paket vorher und bei jeder
Änderung neu. Gute Einstiege: **Design-System → Grundlagen** (Tokens, Bewegung, Icons),
**Button** und **Toast Message** (Playground, Anatomie, Abgleich) sowie der Leitfaden
**„Neue Komponente“**.

### 2. Das Beispielprojekt starten

`examples/svelte` ist eine kleine Svelte-App, die das Paket so einbindet, wie ein echtes
Projekt es täte (lokal verlinkt statt aus npm):

```bash
cd examples/svelte
npm install
npm run dev
```

Dann <http://localhost:5331> öffnen. Zu sehen sind Button, Card, **„Link kopieren“**
(eine Web Component, deren Ereignis in Svelte ankommt) und das Accordion. Was ein Projekt
dafür einbinden muss, sind vier Zeilen — sie stehen in [`examples/README.md`](examples/README.md).

> Das Paket ist noch **nicht auf npm veröffentlicht**. Bis dahin ist es per
> `"@zeitonline/zds": "file:../.."` verlinkt, wie im Beispiel.

### 3. Prüfen, ob alles läuft

```bash
npm test            # 131 Tests, u. a.: jedes Beispiel besteht den eigenen Check
npm run build       # erzeugt dist/ (CSS, Manifest, llms.txt, Icons, …)
```

## Was drin ist

| Bereich | Inhalt |
|---|---|
| **Komponenten** (17, davon 2 nur zur Anschauung) | Accordion, Box, Button, Card, Checkbox, Copy Link, Icon, Input, Modal, Notice Box, Page Shortcut, Stepper, Tag, Text Button, Toast Message, Toggle, Topic (`zds list` zeigt den Status) |
| **Für Agenten** | Anleitung (`zds guide`), Kurzverzeichnis für die AGENTS.md (`zds index`), Skill, Prüfung nach jedem Bearbeiten (`zds hook`), Vorauswahl aus dem Katalog (`zds suggest`), Tokens mit Zweck (`zds tokens`), zwei Agenten zum Einrichten (`zds agents`: Prüfer und Co-Designer), MCP-Server mit Werkzeugen, Anleitung und Arbeitsaufträgen |
| **Grundlagen** | Tokens (Farben, Typografie, Abstände, Radien, Schatten), Bewegung (Dauern, Kurven, Vorschlag für einheitliche Tokens), Icon-Übersicht |
| **Leitfäden** | Loslegen, Accessibility Basics, Neue Komponente |
| **Brandhub** | Strategie, Logo, Farbe — redaktionell gepflegt in `site/content/brand/` |

Sechs Komponenten stammen **wörtlich aus dem CSS von zeit.de** (Button, Text-Button,
Accordion, Topic, Icon, Toast Message), **Card** und **„Link kopieren“** sind neu im Paket.
„Link kopieren“ ist ein **Proof of Concept für eine Web Component**: ein eigenes Tag
`<zon-copy-link>`, das in jedem Framework gleich funktioniert.

## Eine neue Komponente anlegen

```bash
npm run new -- fact-box --name "Fact Box"
npm run build
```

Das legt drei Dateien in `src/components/fact-box/` an. Danach gibt es von selbst: die
Seite in der Doku mit Playground, den Eintrag in der Navigation, `zds render`, die Prüfung,
den MCP-Zugang und das Manifest. Eine Anleitung steht auf der Website als Leitfaden
**„Neue Komponente“**.

## Wie es aufgebaut ist

```
src/components/button/
  button.css        Aussehen (nur Tokens: var(--z-ds-…))
  button.def.js     DIE Definition: Eigenschaften → Klassen, Zustände, Markup, Regeln, Figma
  button.md         Redaktion: Status, Zweck, Barrierefreiheit, „Wann verwenden“, FAQ
src/docs/*.md       Leitfäden
src/foundations/    Bewegung: Kurven und Vorschlag für Tokens
        │
        ├─▶ zds CLI          component · render · search · docs · icon · template · check · add · new · figma · manifest
        ├─▶ MCP-Server       dieselben Funktionen als Werkzeuge für KI-Assistenten (lokal, ohne Login)
        ├─▶ dist/            zds.css · manifest.json · llms.txt · AGENTS.md · behaviors.js · tokens · motion · icons
        └─▶ site/            SvelteKit-Website — liest nur dist/ und die öffentlichen Exporte
examples/svelte/            Beispielprojekt
```

Markup entsteht an genau einer Stelle (`src/core/instantiate.js`). CLI, MCP, Build, Tests und
der Playground rufen dieselbe Funktion: Die Website kann nichts zeigen, was `zds render`
nicht auch ausgibt. Regeln für die Arbeit am Repo, auch für KI-Assistenten, stehen in
[`AGENTS.md`](AGENTS.md).

## Für Entwicklung

### Die CLI

Im Paket-Ordner heißt der Aufruf `npm run zds -- …`; in Projekten, die das Paket
installiert haben, `npx zds …`.

```bash
npm run zds -- list
npm run zds -- search aufklapper
npm run zds -- component button                       # Vorgabe compact; --detail brief | full
npm run zds -- render button --set variant=primary --set label="Abo abschließen"
npm run zds -- render accordion --state auf
npm run zds -- docs a11y-basics                       # Leitfaden als Markdown
npm run zds -- icon bookmark --label "Merken"         # Markup wie auf zeit.de
npm run zds -- check src/seite.html                   # Exit 1 bei Fehlern; - liest stdin
npm run zds -- add accordion --dir src/zds            # kopiert CSS + Verhalten ins eigene Projekt
npm run zds -- manifest --json                        # die CLI beschreibt sich selbst
```

Jede Ausgabe gibt es mit `--json`; Fehler kommen mit stabilen Codes und Vorschlägen
(„buton“ → „button“).

### Für KI-Assistenten

```bash
claude mcp add zds -- npx zds mcp
```

Werkzeuge: `zds_search`, `zds_component`, `zds_render`, `zds_docs`, `zds_icon`,
`zds_template`, `zds_check`. Der Server läuft gegen die **installierte** Paketversion —
kein Host, kein Login, keine Versionsdrift. `dist/AGENTS.md` ist der Baustein für Repos, die
das Paket nutzen.

### Abgleich mit Figma und zeit.de

```bash
FIGMA_TOKEN=… npm run figma:pull -- button    # Figma-Momentaufnahme erneuern
npm run zeitde:pull                           # Live-CSS von zeit.de als Vergleich holen
npm run zds -- figma button                   # Abgleich Figma ↔ Code
```

Beide Abgleiche liegen **neben** dem Paket-CSS (`<slug>.figma.json`, `<slug>.zeitde.css`),
das Paket ist die Quelle. Auf jeder Komponentenseite stehen die Abweichungen im Abschnitt
„Abgleich“. `zeitde:pull` liest nur die öffentliche Stylesheet-Liste auf `static.zeit.de`,
keine Seiten von www.zeit.de, und läuft bewusst nur von Hand.

### Redaktion

Was Menschen pflegen, steht in Markdown mit Frontmatter (`<slug>.md`, `src/docs/`,
`site/content/brand/`). Dieselben Texte erscheinen auf der Website, in der CLI, im
MCP-Server, im Manifest und in `llms.txt`. **Sveltia CMS** bearbeitet diese Dateien: lokal
`npm run site:dev`, dann `/admin/index.html` und „Mit lokalem Repository arbeiten“ (in
Chrome oder Edge).

## Was noch offen ist

- **Das Paket ist nicht veröffentlicht.** Solange `npm install @zeitonline/zds` nicht
  funktioniert, bleibt es eine Vorführung. Wo und wie, steht in den offenen Fragen in
  [ZIELBILD.md](ZIELBILD.md).
- **Bezieht zeit.de die Komponenten aus dem Paket?** Das ist die eigentliche Voraussetzung und
  eine organisatorische Frage.
- **Tokens** kommen unverändert aus `@zeitonline/design-system` (hier 0.3.4); ihr Pflegeort
  bleibt `ZeitOnline/design-tokens`. Bewegungs-Tokens gibt es dort noch nicht — die Seite
  „Bewegung“ ist ein Vorschlag.
- **Toast Message** steht auf „Entwurf“: Das Markup ist aus den CSS-Klassen abgeleitet, nicht
  an zeit.de nachgemessen; der Typ „Warnung“ hat im hellen Modus nur 1,3 : 1 Kontrast.
- **Noch nicht drin:** Visual-Regression und axe über das Raster der Zustände, Figma-Paritäts-
  prüfung in CI, Veröffentlichung der Code-Connect-Dateien in Figma.
- **Eine Falle:** Das Accordion klappt nur zu, wenn am `<html>` die Klasse `js` steht (so ist
  es im zeit.de-CSS angelegt).

## Vergleich mit dem Bestand (`designsystem-dokumentation`)

| | Bestand | Pilot |
|---|---|---|
| Quelle je Komponente | model.json + content.json + CSS, daraus generierte `.svx` + `spec.generated.ts` | `def.js` + CSS + `.md` |
| Doku-Seiten | eine generierte Datei je Komponente | eine Route `components/[slug]` |
| Markup-Erzeugung | `instantiate()` zweimal (Exporter + Playground) | einmal, auch im Browser |
| Agenten | gehosteter MCP hinter Basic Auth, Templates mit Platzhaltern | lokale CLI + MCP, fertiges Markup, `check` |
| Zustände Hover/Focus | nur beschrieben | aus dem echten CSS erzwungen |
| Neue Komponente | 9–10 Schritte | 1 Ordner |
