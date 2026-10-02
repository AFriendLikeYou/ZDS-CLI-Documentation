# CLAUDE.md — ZDS · CLI-Version (Variante C)

Pilot: ZEIT-Designsystem als Paket nach dem Astryx-Prinzip. Überblick und Begründung in
`README.md`. Inhalte und Labels **Deutsch**.

## Regeln

- **Eine Quelle je Information.** Maschinelles in `<slug>.def.js`, Redaktion in
  `<slug>.md`, Aussehen in `<slug>.css`. Nichts davon an zweiter Stelle pflegen.
- **Markup entsteht nur in `src/core/instantiate.js`.** Keine zweite Template-Logik — auch
  nicht in der Site (die importiert `@zeitonline/zds/instantiate`).
- **Die Site (`docs/`) liest nur `dist/manifest.json`** und die öffentlichen Exporte.
  Braucht sie etwas, das dort fehlt, gehört es ins Manifest — dann haben es Agenten auch.
- **`dist/` und `docs/build/` sind generiert** und gitignored.
- CLI-Kommandos stehen als Daten in `src/cli/commands.js`; `zds manifest` gibt genau das
  aus. Neues Kommando = Eintrag dort + Fall in `zds.js` + API-Funktion.
- Fehler immer als `ZdsError(code, message, suggestions)`; neue Codes in `ERROR_CODES`.
- Pattern-CSS: flache Regeln, At-Rules nur für Medienbedingungen (werden beim Klonen
  der Zustände übersprungen).
- Svelte 5 (Runes, Snippets), kein `export let`/`$:`/`on:`.
- Animationen: starke ease-out, < 300 ms, `prefers-reduced-motion` beachten.

## Gate vor „fertig“

```bash
npm test            # node:test, 19+ Tests
npm run docs:build  # baut dist/ und prerendert die Site
```

Commits nur auf Aufforderung; Message endet mit
`Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
