# AGENTS.md — ZDS · CLI-Version (Variante C)

Regeln für KI-Assistenten (Claude Code, Codex, Cursor, Copilot …), die an diesem Repo arbeiten.
Claude Code liest diese Datei über `CLAUDE.md` mit — Regeln nur hier pflegen.

Pilot: ZEIT-Designsystem als Paket nach dem Astryx-Prinzip. Überblick und Begründung in
`README.md`. Inhalte und Labels **Deutsch**.

## Regeln

- **Eine Quelle je Information.** Maschinelles in `<slug>.def.js`, Redaktion in
  `<slug>.md`, Aussehen in `<slug>.css`. Nichts davon an zweiter Stelle pflegen.
- **Markup entsteht nur in `src/core/instantiate.js`.** Keine zweite Template-Logik — auch
  nicht in der Site (die importiert `@zeitonline/zds/instantiate`).
- **Die Site (`site/`) liest nur `dist/`** (Manifest, Tokens, `icons.json`, Sprite) und die
  öffentlichen Exporte. Braucht sie etwas, das dort fehlt, gehört es ins Paket — dann haben es
  Agenten auch. Daten nur serverseitig (`site/src/lib/server/`), nie das ganze Manifest im Browser.
- **Icons** kommen aus `@zeitonline/icons`; Logik in `src/core/icons.js` (pur). Nicht von Hand
  ins Repo kopieren.
- **`dist/` und `site/build/` sind generiert** und gitignored.
- **`dist/AGENTS.md` richtet sich an Agenten in Konsumenten-Repos** und entsteht in
  `scripts/build.js` (`agentsMd()`). Hinein gehört nur, wie man das Designsystem _benutzt_;
  Regeln für die Arbeit an diesem Repo stehen in dieser `AGENTS.md` im Repo-Root.
- CLI-Kommandos stehen als Daten in `src/cli/commands.js`; `zds manifest` gibt genau das
  aus. Neues Kommando = Eintrag dort + Fall in `zds.js` + API-Funktion.
- **Bezeichner englisch:** Slugs, Eigenschaften, Auswahlwerte, Zustände, Templates, exportierte
  Funktionen und Tokens heißen englisch (`label`, `headingLevel`, `open`). Deutsch bleiben
  sichtbare Texte, Beschreibungen und die Labels der Zustände. Ein Test hält das fest.
- Fehler immer als `ZdsError(code, message, suggestions)`; neue Codes in `ERROR_CODES`.
- Pattern-CSS: flache Regeln, At-Rules nur für Medienbedingungen (werden beim Klonen
  der Zustände übersprungen).
- Animationen: starke ease-out, < 300 ms, `prefers-reduced-motion` beachten.
- Hover nur in `@media (hover: hover)`, auch Farb- und Unterstrich-Wechsel: Auf Touch-Geräten bleibt `:hover` sonst
  nach dem Tippen stehen. Gemischte Regeln (`a:hover, a:focus`) teilen.

## Wo was liegt

- `src/components/<slug>/` — je Komponente `<slug>.def.js` (Daten: Eigenschaften, Zustände, Regeln),
  `<slug>.md` (Redaktion: Steckbrief, Wann verwenden / Wann nicht, Wording), `<slug>.css`, optional `<slug>.js`.
- `src/core/` — die Logik, alles über `api.js` erreichbar:
  - `api.js` ist nur die Fassade (Re-Exporte, wenige kleine Hüllen). Die Logik liegt in Modulen daneben:
    `build.js` und `build-parts.js` (Seite planen), `plan.js` (Bauplan, Platzhalter, erlaubte Werte),
    `plan-check.js` (Bauplan vor dem Rendern prüfen), `grammar.js` (Rollen, Abstände nach Beziehung,
    Kompositionsregeln; eine Quelle für check, Plan-Prüfung, component und `dist/grammar.json`),
    `contract.js` (Vertrag einer Vorlage im Format v2 am Bauplan prüfen), `canvas.js` (Fläche für Fassungen:
    Ordnerformat, Kommentare, Stapel, Regler; die Seite liegt in `src/canvas/canvas.html`, der lokale Server
    in `src/canvas/serve.js`), `slot-rules.js` (erlaubte Kinder je Stelle, aus den
    Stellen-Kommentaren der Definitionen abgeleitet, nicht von Hand),
    `templates.js` (Vorlagen, Rezepte, Dokument), `render.js`, `component-doc.js`, `page-edit.js`
    (bestehende Seite ändern), `page-check.js` (check, usage, inspect), `search.js`, `tokens.js`,
    `icon-lookup.js`, `gap.js`, `alignment.js` (zeit.de, Figma, Motion), `instructions.js`, `entry.js`.
    Kein Modul importiert aus `api.js`; neue Funktionen gehören in das passende Modul und werden dort exportiert.
  - `registry.js` lädt Komponenten, Vorlagen, Leitfäden, Icons und Tokens.
  - `instantiate.js` erzeugt Markup (einzige Stelle), `check.js` und `style-check.js` prüfen es,
    `inspect.js` (mit `inspect-runner.js`) sieht die fertige Seite in Chrome an.
  - `suggest.js` ist die Vorauswahl für den Co-Designer, `agents.js` die Aufträge der beiden Agenten.
  - `guide.js` schreibt Anleitung, Skill, Kurzverzeichnis und Hook (daraus entsteht `dist/AGENTS.md`).
  - `markdown.js` liest die Redaktion, `anatomy.js`, `motion.js`, `figma.js`, `zeitde.js` die Fachdaten.
- `src/cli/` — `commands.js` (Befehle als Daten), `zds.js` (dünne Hülle um `api.js`).
- `src/mcp/server.js` — dieselben Funktionen als MCP-Werkzeuge, dazu Resources und Prompts.
- `src/foundations/layout.css` — Layout-Grundwerte (Seitenrand, Inhaltsbreite) aus zeit.de, vorn in `dist/zds.css`.
- `evals/` — Agenten-Tests: Aufgaben, MCP-Client, Bewertung (`npm run eval:score -- <läufe>`).
- `src/docs/` — Leitfäden als Markdown. `scripts/build.js` schreibt `dist/`. `site/` liest nur `dist/`.

## Code-Stil

Gilt gleichlautend in der Doku-Version — beide Abschnitte gleich halten.

- **JavaScript, kein TypeScript.** JSDoc für öffentliche Funktionen und Komponenten-Props.
- Formatierung macht Prettier (`npm run format`): Tabs, einfache Anführungszeichen,
  100 Zeichen. Ausgenommen sind Original-CSS von zeit.de, von Skripten geschriebene Dateien
  und Markdown (siehe `.prettierignore`).
- CSS-Klassen ausgeschrieben und nach BEM (`.icon-gallery__item--active`), keine Kürzel wie
  `.seg`. Bestehende Kurzklassen bei Gelegenheit umbenennen.
- Keine festen Farben oder Abstände: Site-Oberfläche über die `--site-*`-Rollen aus `app.css`,
  Bausteine über `--z-ds-*`.
- Kommentare nur, wo der Code nicht selbsterklärend ist — nicht-triviale Logik, versteckte
  Randbedingungen, das _Warum_. Deutsch wie der Rest.

## Svelte 5

- Nur Runes und Snippets. Kein `export let`, `$:`, `<slot>`, `on:`, `<svelte:component>`,
  `createEventDispatcher`.
- Berechnete Werte mit `$derived`/`$derived.by`, nicht mit `$effect`. `$derived` bleibt frei
  von Nebenwirkungen.
- `$effect` sparsam und eng halten, Listener/Abos im Return aufräumen. Nie denselben `$state`
  im selben `$effect` lesen und schreiben (Endlosschleife).
- Event-Modifier inline (`onclick={(e) => { e.preventDefault(); … }}`), Callback-Props statt
  Events.
- Wiederverwendbare DOM-Logik als `{@attach}`, nicht als `use:`-Action.
- Zustand so lokal wie möglich, erst heben, wenn mehrere Kinder ihn brauchen. Geteilter
  reaktiver Zustand auf Modulebene gehört in `.svelte.js`-Dateien.

## Gate vor „fertig“

```bash
npm test            # node:test, 144 Tests
npm run site:build  # baut dist/ und prerendert die Site
npm run format:check
```

Commits nur auf Aufforderung.
