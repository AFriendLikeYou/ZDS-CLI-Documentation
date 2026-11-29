---
status: draft
summary: "Raster für Bausteine nebeneinander: auf dem Handy untereinander, ab 48em in zwei Spalten (50/50 oder 40/60) oder automatisch so viele, wie passen."
a11y:
  - topic: Reihenfolge
    text: Die Reihenfolge im Markup ist die Lesereihenfolge; das Raster ändert nur die Anordnung. Wichtiges zuerst schreiben.
---

## Steckbrief

### Andere Namen

Raster, Spalten, Zweispalter, Kacheln, Grid Layout, `.cp-region--duo`, `.cp-region__grid` (Klassen auf zeit.de)

### Nicht verwechseln mit

[Section](section): der Abschnitt drumherum mit Überschrift und Breite.

## Wann verwenden

- Zwei Bereiche nebeneinander (40/60 oder 50/50), etwa rechts in der schmalen Spalte Listen-Teaser untereinander.
- Viele gleiche kleine Bausteine als Kacheln, etwa Titelseiten (auto).
- Eine Rangliste mit drei Plätzen: Platz 1 groß links, 2 und 3 rechts (featured, Block most-read).

## Wann nicht

- Für einen einzelnen Baustein: Der braucht kein Raster.
- Für Text, der in einer Spalte gelesen wird.
- Als Reihe zum Wischen: dafür das [Carousel](carousel).
- Für Standard-Teaser: Die stehen in voller Breite untereinander, nicht in Spalten (Block teaser-list).
- Für ein Video in der breiten Spalte (zeit.de setzt dort einen Video-Player neben drei Listen-Teaser): dafür gibt es noch keine Komponente.

## Im Code einbinden

- Kein eigenes display: grid mit grid-template-columns; Spalten kommen aus columns.
- Das Raster steht innerhalb einer [Section](section), nicht um mehrere Abschnitte herum.

### So und so nicht

- **So:** Spalten über columns. **Nicht:** eigenes grid-template-columns oder eine feste Zahl von Spalten. Eine feste Spaltenzahl bricht nicht um und gibt auf dem Handy vier schmale Spalten oder Überlauf (Hinweis `style/own-layout`).
- **So:** Standard-Teaser in voller Breite untereinander, in Spalten nur Listen-Teaser. **Nicht:** Standard-Teaser in einer Spalte. Bild und Text zerfallen dort (Hinweis `grid/no-standard-teaser`).
- **So:** den breiten Teaser direkt in die Seite oder eine Section. **Nicht:** in eine Spalte. Er ist für die ganze Inhaltsbreite gebaut (Hinweis `teaser/wide-placement`).
- **So:** das Grid in einer Section. **Nicht:** ein Grid um mehrere Sections. Abschnitte sind die Gliederung und stehen untereinander; die Linie zwischen ihnen landet sonst oben in der zweiten Spalte (wird nicht geprüft).
- **So:** im Markup das Wichtigste zuerst. **Nicht:** mit order oder grid-area umsortieren. Sonst ist die Reihenfolge auf dem Handy und für Screenreader eine andere als auf dem großen Bildschirm (wird nicht geprüft).

## Entscheidungen und Verlauf

- 27.11.2026: aus dem zeit.de-CSS übernommen. Die Spalten haben minmax(0, …), damit ein breiter Baustein (Bild, Tabelle) die Spalte nicht sprengt; auf zeit.de leistet das min-width: 0 an .cp-area--duo.
- 28.11.2026: an der gespeicherten Startseite nachgemessen: Die 40/60-Region hat links ein Video, rechts drei Listen-Teaser. Standard-Teaser stehen nie in Spalten; Regel grid/no-standard-teaser.
