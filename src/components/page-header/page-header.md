---
status: draft
summary: "Kopf einer Übersichtsseite: die Seitenüberschrift (h1) mittig, auf Wunsch mit einem Satz Einleitung darunter."
a11y:
  - topic: Überschrift
    text: Die h1 der Seite; jede Seite hat genau eine. Abschnitte darunter beginnen mit h2.
---

## Steckbrief

### Andere Namen

Seitenkopf, Ressortkopf, Seitenüberschrift, Titel der Seite, `.centerpage-header` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Section](section): Überschrift eines Abschnitts (h2). [Page](page): der Rahmen um die ganze Seite.

## Wann verwenden

- Ganz oben im Hauptinhalt jeder Übersichtsseite, etwa für ein Ressort, ein Thema oder das Archiv.

## Wann nicht

- Für Überschriften von Abschnitten: dafür die [Section](section).
- Für den Kopf eines Artikels mit Bild, Autor und Datum: dafür den [Article Header](article-header).

## Im Code einbinden

- Als erstes Element im `<main>` der [Page](page), vor den Abschnitten.

## Entscheidungen und Verlauf

- 30.11.2026: Eigenschaft `kicker` (Zeile über dem Titel: „Schwerpunkt“, „Thema“, „Übersicht“) nach Figma „Center & Topic Pages“, Entscheidung Sören. Im Stylesheet von zeit.de gibt es sie für diesen Kopf nicht; Serien nehmen den [Centerpage Header](centerpage-header).
- 27.11.2026: aus dem zeit.de-CSS übernommen (`.centerpage-header`). Die Einleitung gibt es auf zeit.de dort nicht; sie ist ergänzt, weil Übersichtsseiten in Aufträgen oft einen Satz Einleitung haben. Die Breite von 41,25rem entspricht der Titelbreite im Seitenkopf mit Bild auf zeit.de.
