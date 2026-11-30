---
status: draft
summary: "Meldungen zu einem Thema — News Teaser ohne Bild, ab Desktop in zwei Spalten."
a11y:
  - topic: Struktur
    text: "Ein <section> ohne Überschrift wie auf zeit.de; jede Meldung ist ein <article> mit h3 als Link und <time datetime>."
---

## Steckbrief

Nach dem Stylesheet und der gespeicherten Themenseite von zeit.de (30.11.2026). Dort stehen acht Agenturmeldungen zum Thema ganz unten, je Spitzmarke, Titel und Zeit. Das Raster ist eine Spalte, ab 61,25em zwei; Zeilenabstand 16 px, Spaltenabstand 32 px.

### Andere Namen

Meldungen, Newsticker, Agenturmeldungen, Nachrichten zum Thema

### Nicht verwechseln mit

[Teaser](teaser) layout=news: Schlagzeile mit Quelle, etwa im Bereich „Schlagzeilen“ der Startseite. [Grid](grid) columns=halves: zwei Spalten schon ab 48em und mit größerem Zeilenabstand.

## Wann verwenden

- Unten auf Themen- und Schwerpunktseiten: Meldungen zum Thema, auf zeit.de acht. Innen je Meldung ein [News Teaser](news-teaser).

## Wann nicht

- Für Artikel mit Bild oder Anriss: Teaser in einer [Section](section).

## Noch nicht umgesetzt

- **Linie davor:** Auf zeit.de zieht die Seite vor jedem Bereich eine Linie (main > * + *::before). Im Paket zeichnet sie nur die Section; vor der News List steht keine.

## Entscheidungen und Verlauf

- 30.11.2026: Angelegt nach centerpage.css und der gespeicherten Themenseite. Auslöser: Die Vorlage „Themenseite“ hatte die Meldungen nicht. Eigener Behälter, weil Grid columns=halves sichtbar abweicht (zwei Spalten ab 48em statt 61,25em, Zeilenabstand 32 statt 16 px).
