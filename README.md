# ZDS · CLI-Version (Variante C) — das ZEIT-Designsystem als Paket

Pilot für den Ansatz „**eine Definition je Komponente, alles andere abgeleitet**“, nach
dem Vorbild von Metas Astryx. Zwei Komponenten (Button, Accordion), deren CSS sich schon
heute mit zeit.de deckt. Die Frage, die der Pilot beantworten soll: **Bezieht zeit.de
diese beiden Komponenten aus dem Paket?** Wenn ja, wächst das Paket; wenn nein, bleibt
es eine bessere Doku-Datenbasis.

## Das Prinzip

```
src/components/button/
  button.css        Pattern-CSS (Original)
  button.def.js     DIE Definition: Props→Klassen, Zustände, Template, Regeln, A11y, Figma
  button.md         Redaktion: Frontmatter (Status, Zweck, A11y) + Wann verwenden, FAQ
src/docs/*.md       Leitfäden der Redaktion (z. B. Accessibility Basics), wie `astryx docs`
        │
        ├─▶ zds CLI          component · render · search · template · check · add · manifest
        ├─▶ MCP-Server       dieselben Funktionen als Tools (lokal, ohne Login)
        ├─▶ dist/            zds.css · manifest.json · llms.txt · md/ · AGENTS.md · behaviors.js
        │                    zds-forced-states.css · stage-themes.css · figma/*.figma.js
        └─▶ docs/            SvelteKit-Site — liest NUR dist/manifest.json, tokens.json + instantiate.js

docs/content/brand/*.md   Brandhub: gehört der WEBSITE, nicht dem Paket — kein Release,
                          Sveltia-Sammlung „Brandhub“, Live-Bausteine {{farben:…}} {{komponente:…}}
```

Markup entsteht an genau einer Stelle (`src/core/instantiate.js`). CLI, MCP, Build,
Tests und der Playground im Browser rufen dieselbe Funktion; die Site kann nichts zeigen,
was `zds render` nicht auch ausgibt.

## Loslegen

```bash
npm install && (cd docs && npm install)
npm test                 # 19 Tests, u. a.: jedes Beispiel besteht den eigenen Check
npm run build            # dist/
npm run docs:dev         # Doku-Site auf http://localhost:5173 (baut dist/ vorher)
```

## Die CLI

```bash
npx zds list
npx zds search aufklapper
npx zds component button --detail compact      # brief | compact | full
npx zds render button --set variant=primary --set label="Abo abschließen"
npx zds render accordion --state auf
npx zds template faq
npx zds check src/seite.html                   # Exit 1 bei Fehlern; - liest stdin
npx zds add accordion --dir src/zds            # kopiert CSS + Verhalten, überschreibt nicht ungefragt
npx zds manifest --json                        # die CLI beschreibt sich selbst
```

Jede Ausgabe gibt es mit `--json` als `{ type, data }`; Fehler als
`{ error, code, suggestions }` mit stabilen Codes (`ERR_UNKNOWN_COMPONENT` …) und
Vorschlägen („buton“ → „button“).

## Für Agenten

```bash
claude mcp add zds -- npx zds mcp
```

Tools: `zds_search`, `zds_component`, `zds_render`, `zds_template`, `zds_check`. Der
Server läuft gegen die **installierte** Paketversion — kein Host, kein Login, keine
Versionsdrift. `dist/AGENTS.md` ist der Baustein für Konsumenten-Repos.

## Redaktion (wie Astryx)

Was Menschen pflegen, steht in Markdown mit Frontmatter — Leitfäden in `src/docs/`, die
redaktionellen Teile jeder Komponente in `<slug>.md`. Frontmatter überschreibt die Definition
(Status, Zweck, A11y); Regeln bleiben im Code, weil sie ausführbar sind. Dieselben Texte
erscheinen auf der Site, in `npx zds docs <thema>`, im MCP-Tool `zds_docs`, im Manifest und in
`llms.txt` — eine Redaktionsänderung ist Teil der nächsten Paketversion.

**Sveltia CMS** bearbeitet genau diese Dateien: `docs/static/admin/` (Pfade relativ zum
Repo-Root). Lokal: `npm run docs:dev`, `/admin/index.html`, „Mit lokalem Repository arbeiten“.

## Figma ↔ Code

`<slug>.figma.json` ist eine Momentaufnahme des Component-Sets (REST, `npm run figma:pull -- <slug>`,
Token aus `FIGMA_TOKEN` oder `.env`). Daraus berechnet das Paket — ohne von Hand gesetzte Flags:

- **Struktur** (`npx zds figma button`): Figma-Properties ↔ Code-Props, Ausprägungen, Zustände.
  Heute: Type/Button Text/State passen; Icons nur in Figma; Active/Loading weder noch.
- **Sicht** (Doku-Seite, Abschnitt „Figma ↔ Code“): jede Figma-Variante gerendert und per
  getComputedStyle vermessen. Heute: Farben deckungsgleich, Disabled weicht ab (Figma färbt um,
  Code nutzt opacity), Innenabstand durchgängig anders bei gleicher Höhe.

Die **Anatomie** misst Bauteile am Rendering; ihre Deklarationen liest sie aus dem Pattern-CSS.

## Eine Komponente hinzufügen

1. Ordner `src/components/<slug>/` mit `<slug>.css`, `<slug>.def.js`, optional `<slug>.md`
   und `<slug>.js` (Verhalten).
2. `npm test` — die Invariante prüft, dass alle abgeleiteten Beispiele die eigenen
   Regeln bestehen.

Keine Liste, kein Exporter, keine generierte Seite: Registry, Site-Route, Manifest,
Navigation und `behaviors.js` finden den Ordner von selbst.

## Was der Pilot bewusst offenlässt

- **Figma veröffentlichen:** `dist/figma/button.figma.js` (Code Connect, HTML) wird erzeugt
  und ist gegen die Momentaufnahme geprüft, aber noch nicht mit `npx figma connect publish`
  hochgeladen. Die Momentaufnahme stammt vom 2026-07-25 — vorher `npm run figma:pull -- button`.
- **Tokens** kommen unverändert aus `@zeitonline/design-system`. Ihr Pflegeort bleibt
  `ZeitOnline/design-tokens`.
- **Noch nicht drin:** Visual-Regression und axe über das Raster (die Daten dafür liefert
  `matrix()` bereits), Mobil-Navigation der Site, eine Figma-Paritätsprüfung in CI.
- **Die eigentliche Voraussetzung** ist organisatorisch: zeit.de muss die Komponenten
  aus dem Paket beziehen.

## Vergleich mit dem Bestand (`designsystem-dokumentation`)

| | Bestand | Pilot |
|---|---|---|
| Quelle je Komponente | model.json + content.json + CSS, daraus generierte `.svx` + `spec.generated.ts` | `def.js` + CSS + `.md` |
| Doku-Seiten | eine generierte Datei je Komponente | eine Route `components/[slug]` |
| Markup-Erzeugung | `instantiate()` zweimal (Exporter + Playground) | einmal, auch im Browser |
| Agenten | gehosteter MCP hinter Basic Auth, Templates mit Platzhaltern | lokale CLI + MCP, fertiges Markup, `check` |
| Zustände Hover/Focus | nur beschrieben | aus dem echten CSS erzwungen |
| Neue Komponente | 9–10 Schritte | 1 Ordner |
