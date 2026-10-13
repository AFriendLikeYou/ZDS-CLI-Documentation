# ZDS-Paket: Schnittstellen und Absicht

Stand: 13.10.2026 · Sören Dammann · gemeinsames Dokument zum Kommentieren: https://claude.ai/code/artifact/51f07948-8872-4d11-91cb-0a67541508d5

## Warum

Wir wollen Komponenten aus einem Paket verteilen, damit es für jede Komponente genau einen gültigen Stand gibt.

Heute liegt das Aussehen an mehreren Stellen: als Design in Figma, als CSS im zeit.de-Frontend, als Kopien in Spielen und anderen Produkten. Diese Stände laufen auseinander, und niemand sieht auf einen Blick, welcher gilt.

Das Paket `@zeitonline/zds` soll die eine Quelle sein. Devs installieren es, statt CSS zu kopieren. Design, Doku und KI-Agenten lesen dieselben Daten daraus.

Grundsatz: **Code ist die Wahrheit, Figma ist der Vorschlag.** Abgleiche zeigen Unterschiede an, überschreiben aber nie automatisch eine Seite.

## Zielbild

```mermaid
flowchart TB
  figma["Figma<br/>Design: der Vorschlag"] -. Abgleich .-> paket
  zeitde["zeit.de live<br/>heutiges CSS, nur im Übergang"] -. Abgleich .-> paket
  paket["Paket @zeitonline/zds<br/>Code: die Wahrheit"]
  paket --> devs["Devs in Produkten<br/>npm-Paket, CLI npx zds"]
  paket --> agenten["KI-Agenten<br/>MCP, llms.txt, AGENTS.md"]
  paket --> website["Doku-Website<br/>liest manifest.json"]
```

Figma und zeit.de werden mit dem Paket verglichen, aber nie automatisch übernommen. Alles, was Devs, Agenten und die Website nutzen, kommt aus dem Paket.

## Schnittstellen

Alle Schnittstellen entstehen aus derselben Beschreibung pro Komponente. Keine Information wird an zwei Stellen gepflegt.

| Schnittstelle | Für wen | Wozu |
| --- | --- | --- |
| `<slug>.def.js`, `<slug>.css`, `<slug>.md` | Pflege des Pakets | Eine Beschreibung pro Komponente: Varianten, Zustände, Regeln, Figma-Zuordnung, dazu CSS und Redaktion |
| `dist/` (`zds.css`, CSS je Komponente, `tokens.css`, `behaviors.js`) | Devs in Produkten | Einbinden per npm statt Kopieren |
| CLI `npx zds` (`search`, `component`, `render`, `check`, `add`) | Devs, Agenten | Nachschlagen, gültiges Markup erzeugen, eigenes HTML prüfen |
| MCP-Server `npx zds mcp` | KI-Agenten in Dev-Repos | Dieselben Funktionen als Werkzeuge, lokal, passend zur installierten Version, ohne Login |
| `manifest.json`, `llms.txt`, `AGENTS.md` | Agenten, Doku-Website, andere Tools | Alles als Daten oder kurze Anleitung; die Website liest nur das Manifest |
| `npm run figma:pull` | Design | Holt den Figma-Stand und zeigt Abweichungen zum Code |
| `npm run zeitde:pull` | Übergang | Holt das Live-CSS von zeit.de und zeigt, wo zeit.de vom Paket abweicht; entfällt, sobald zeit.de das Paket nutzt |

## Offene Fragen an die Devs

- [ ] Wo veröffentlichen wir das Paket (npm oder GitHub Packages), und wie versionieren wir es (semver, Changelog)?
- [ ] Wer pflegt das Paket, und wie werden CSS-Änderungen geprüft?
- [ ] Wie bindet zeit.de das Paket ein, und welche Komponente ist der erste Pilot?
- [ ] Bis dahin: Ist der Abgleich über die öffentlichen Stylesheets auf static.zeit.de in Ordnung, oder gibt es einen Export aus dem zeit.de-Repo?
- [ ] Gehören interaktive Web Components (wie in Manuels Spiele-Bibliothek) ins selbe Paket oder in ein eigenes?
- [ ] Reicht Agenten das lokale Paket, oder brauchen sie zusätzlich einen Endpunkt auf der Doku-Website?
