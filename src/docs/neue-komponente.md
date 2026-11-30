---
title: Neue Komponente
summary: Eine Komponente in fünf Minuten anlegen — und sehen, wie eine einzige Änderung überall ankommt.
category: Erste Schritte
order: 2
updated: November 2026
---

Eine Komponente besteht aus **drei Dateien** in einem Ordner. Alles andere entsteht von selbst: die Seite auf dieser Website, der Eintrag in der Navigation, das Markup für Entwicklung, die Prüfung, die Hilfe für KI-Assistenten.

## Vorher: Braucht es eine neue Komponente?

- **Erst bei der zweiten Stelle.** Etwas wird Komponente, wenn zwei unabhängige Stellen es brauchen, etwa Kasse und Merkliste. Bis dahin bleibt es im Projekt, gebaut aus vorhandenen Komponenten.
- **Zwei Ebenen.** Komponenten sind Grundbausteine (Button, Accordion). Templates setzen mehrere Komponenten zu einem Seitenbaustein zusammen (`src/templates`). Ein Template nutzt Komponenten, nie umgekehrt.
- **Erst suchen.** `npm run zds -- search <stichwort>` findet auch andere Namen. Gibt es etwas Ähnliches, lieber eine Variante ergänzen als eine zweite Komponente anlegen.

## Namen

KI-Assistenten suchen zuerst nach dem Namen, bevor sie etwas lesen. Deshalb:

- **Englisch und nach dem, was es ist:** `card`, nicht `pricing-card-pro`. Seite, Produkt und Variante gehören nicht in den Namen.
- **Namen englisch:** Slug, Eigenschaften, Werte und Zustände englisch (`label`, `variant`, `open`). Beschreibungen und sichtbare Texte bleiben deutsch.
- **Gleicher Name, gleiche Bedeutung:** Eigenschaften heißen wie in den anderen Bausteinen (`title`, `text`, `href`, `imageSrc`, `label`, `hintText`), Schalter mit `with…` oder nach dem Teil, Auswahlwerte in camelCase (`posterTiny`, `extraSmall`). Listen bekommen `list` mit den Feldern und das eine Format (im Bauplan als Array, als Text Einträge mit `;`, Felder mit `|`). Das Glossar und die Ausnahmen stehen in `src/core/naming.js`; `test/naming.test.js` prüft sie.
- **Umbenennen ohne Bruch:** Der alte Name bleibt als `aliases` an der Eigenschaft (oder am Auswahlwert) stehen. Er gilt weiter, `render` meldet „Alte Schreibweise“.
- **Varianten als Eigenschaft:** Groß, betont oder dunkel ist eine Eigenschaft (`--set size=large`), keine neue Komponente und keine neue Klasse.
- **Andere Namen in den Steckbrief:** Unter `### Andere Namen` stehen die Wörter, unter denen andere suchen, etwa „Toast“ oder der Name in Figma. Die Suche findet die Komponente dann auch darüber. Unter `### Nicht verwechseln mit` steht, welche Komponente ähnlich aussieht und wann die andere passt.

## 1. Anlegen

```
cd ~/zds-cli-version
npm run new -- fact-box --name "Fact Box"
npm run build
```

Die erste Zeile wechselt in den Ordner des Pakets — ohne sie findet npm die Befehle nicht. (`npx zds …` gilt in Projekten, die das Paket installiert haben; im Paket selbst heißt es `npm run zds -- …`, für neue Komponenten kurz `npm run new -- …`.)

Das legt `src/components/fact-box/` an:

| Datei | Wer pflegt sie | Was steht drin |
|---|---|---|
| `fact-box.def.js` | Entwicklung | Varianten, Zustände, Markup, Regeln |
| `fact-box.css` | Entwicklung | Aussehen, nur mit Tokens |
| `fact-box.md` | Design, Redaktion | Zweck, Wann verwenden, Barrierefreiheit |

Die Seite einer Komponente hat vier feste Teile: Überblick, Guidelines und Usage, Specs, Stand. Die Specs (Anatomie, Eigenschaften, Tokens, Barrierefreiheit, Regeln) entstehen aus Definition und CSS. In `fact-box.md` schreibst du nur, was sich nicht aus dem Code ablesen lässt.

Aus derselben Datei entsteht auch die Fassung für KI-Assistenten (`npx zds component fact-box`). Pflicht sind nur `## Wann verwenden` und `## Wann nicht`. Welche Überschriften es sonst gibt, wer welche liest und warum, steht in [Aufbau der Komponenten-Doku](/docs/aufbau-der-komponenten-doku).

Ohne geschriebenen Steckbrief entfällt der Abschnitt. Kategorie, Varianten, Zustände und Bauteile zeigt die Seite ohnehin an anderer Stelle.

Gleich danach gibt es die Seite unter „Inhalt“ in der Navigation, mit Playground. Und `npm run zds -- render fact-box` liefert fertiges Markup (in Projekten: `npx zds render fact-box`).

## 2. Eine Änderung, überall aktuell

Zum Ausprobieren in der CSS der Fact Box den Radius ändern, zum Beispiel von `--z-ds-border-radius-4` auf `--z-ds-border-radius-8`. Danach `npm run build` — und an keiner zweiten Stelle etwas anfassen:

- **Website:** Playground, Raster aller Varianten und Anatomie zeigen den neuen Radius.
- **Entwicklung:** `dist/components/fact-box/fact-box.css` und `dist/zds.css` sind neu.
- **KI-Assistenten:** Manifest, `llms.txt` und der MCP-Server kennen den neuen Stand.
- **Prüfung:** `npm test` prüft, dass alle Beispiele die Regeln der Komponente einhalten.

Dasselbe gilt für alles in der Definition: Eine neue Variante erscheint als Knopf im Playground, als Zeile im Raster, als Wert für `npx zds render --set` und in der Eigenschaften-Tabelle.

## 3. Aufräumen

Die Fact Box ist nur ein Beispiel. Ordner löschen, `npm run build` — und sie ist überall wieder verschwunden.

## Neuer Block

Ein Block ist eine fertige Kombination weniger Komponenten (etwa die Newsletter-Anmeldung). Er kommt ins Paket, sobald **zwei unabhängige Stellen** dieselbe Kombination brauchen, oder wenn Agenten sie in Tests immer wieder selbst zusammensetzen.

- Datei `src/templates/<name>.def.js` mit `kind: 'block'`, englischem Namen und deutschem Titel.
- Steckbrief: `keywords` (mindestens drei Wörter, die man tippt, bevor man den Namen kennt; von Hand, nicht aus den Komponenten abgeleitet), `category`, `status` und eine Beschreibung, die Aufbau und Aufgabe sagt: was wo steht und warum, nicht wie es aussieht.
- Markup nur aus `render` und `nest`; keine Seitenrahmen (Page, Page Header) in einem Block.
- `uses` nennt genau die Komponenten, die drinstecken; ein Test prüft beide Richtungen.
- Danach `npx zds template <name> | npx zds check -` und einmal ansehen.
