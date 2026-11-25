---
title: Neue Komponente
summary: Eine Komponente in fünf Minuten anlegen — und sehen, wie eine einzige Änderung überall ankommt.
category: Erste Schritte
order: 2
updated: Oktober 2026
---

Eine Komponente besteht aus **drei Dateien** in einem Ordner. Alles andere entsteht von selbst: die Seite auf dieser Website, der Eintrag in der Navigation, das Markup für Entwicklung, die Prüfung, die Hilfe für KI-Assistenten.

## 1. Anlegen

```
cd ~/zds-cli-version
npm run new -- hinweis-box --name "Hinweis-Box"
npm run build
```

Die erste Zeile wechselt in den Ordner des Pakets — ohne sie findet npm die Befehle nicht. (`npx zds …` gilt in Projekten, die das Paket installiert haben; im Paket selbst heißt es `npm run zds -- …`, für neue Komponenten kurz `npm run new -- …`.)

Das legt `src/components/hinweis-box/` an:

| Datei | Wer pflegt sie | Was steht drin |
|---|---|---|
| `hinweis-box.def.js` | Entwicklung | Varianten, Zustände, Markup, Regeln |
| `hinweis-box.css` | Entwicklung | Aussehen, nur mit Tokens |
| `hinweis-box.md` | Design, Redaktion | Zweck, Wann verwenden, Barrierefreiheit |

Die Seite einer Komponente hat vier feste Teile: Überblick, Guidelines und Usage, Specs, Stand. Die Specs (Anatomie, Eigenschaften, Barrierefreiheit, Regeln) entstehen aus der Definition. In `hinweis-box.md` haben zwei Überschriften einen festen Platz, alles andere erscheint unter „Guidelines und Usage“:

| Überschrift in der Datei | Erscheint | Schreibweise |
|---|---|---|
| `## Steckbrief` | im Überblick, als Tabelle | je Eintrag `### Begriff` und darunter der Text, zum Beispiel Synonyme oder Abgrenzung |
| `## Entscheidungen und Verlauf` | unter „Stand“ | freier Text oder Tabelle |

Ohne geschriebenen Steckbrief entfällt der Abschnitt. Kategorie, Varianten, Zustände und Bauteile zeigt die Seite ohnehin an anderer Stelle.

Gleich danach gibt es die Seite unter „Inhalt“ in der Navigation, mit Playground. Und `npm run zds -- render hinweis-box` liefert fertiges Markup (in Projekten: `npx zds render hinweis-box`).

## 2. Eine Änderung, überall aktuell

Zum Ausprobieren in der Hinweis-Box-CSS den Radius ändern, zum Beispiel von `--z-ds-border-radius-4` auf `--z-ds-border-radius-8`. Danach `npm run build` — und an keiner zweiten Stelle etwas anfassen:

- **Website:** Playground, Raster aller Varianten und Anatomie zeigen den neuen Radius.
- **Entwicklung:** `dist/components/hinweis-box/hinweis-box.css` und `dist/zds.css` sind neu.
- **KI-Assistenten:** Manifest, `llms.txt` und der MCP-Server kennen den neuen Stand.
- **Prüfung:** `npm test` prüft, dass alle Beispiele die Regeln der Komponente einhalten.

Dasselbe gilt für alles in der Definition: Eine neue Variante erscheint als Knopf im Playground, als Zeile im Raster, als Wert für `npx zds render --set` und in der Eigenschaften-Tabelle.

## 3. Aufräumen

Die Hinweis-Box ist nur ein Beispiel. Ordner löschen, `npm run build` — und sie ist überall wieder verschwunden.
