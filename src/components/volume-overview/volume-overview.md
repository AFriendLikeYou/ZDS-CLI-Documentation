---
status: draft
summary: Raster der Ausgaben eines Jahrgangs — je Ausgabe Titelseite, Erscheinungstag und Nummer, die ganze Ausgabe ist ein Link.
a11y:
  - topic: Struktur
    text: Ein <article> je Ausgabe mit versteckter Überschrift („Ausgabe 51/2026“). So springt man per Überschriften-Navigation von Ausgabe zu Ausgabe.
  - topic: Link
    text: Ein Link je Ausgabe, um Bild, Datum und Nummer. Das Bild hat alt="", weil Nummer und Datum im Link stehen.
  - topic: Fokus
    text: Kommt vom Text Button.
---

## Steckbrief

### Andere Namen

Ausgabenübersicht, Jahrgang, Heftarchiv, Ausgaben, Titelseiten, `.volume-overview`, `.teaser-volume-overview` (Klassen auf zeit.de)

### Nicht verwechseln mit

[Teaser](teaser): verweist auf einen Artikel, die Printbox auf die aktuelle Ausgabe. [Date Picker](date-picker): wählt den Jahrgang, dessen Ausgaben das Raster zeigt.

## Wann verwenden

- Auf der Jahrgangsseite des Archivs, unter der Jahrgangswahl ([Date Picker](date-picker)).
- Für das ZEITmagazin mit hochformatigen Titeln (`product=magazine`).

## Wann nicht

- Für Artikel: dafür den [Teaser](teaser).
- Für eine einzelne, hervorgehobene Ausgabe: dafür die Printbox des [Teasers](teaser).

## Entscheidungen und Verlauf

- 27.11.2026: aus `volume-overview.css` und `centerpage.css` von zeit.de übernommen und mit der gespeicherten Seite „Jahrgang 2026“ abgeglichen. Raster und Ausgaben-Teaser sind auf zeit.de zwei Blöcke (`.volume-overview` und `.teaser-volume-overview`); im Paket eine Komponente, weil das eine ohne das andere nicht vorkommt.
- Klassen umbenannt: `.teaser-volume-overview__issue` heißt hier `.z-volume-overview__issue`. Die ZEITmagazin-Fassung (`.teaser-volume-overview--zmo`) ist hier ein Modifier an der Wurzel (`--magazine`).
- Ergänzt vom Paket: Bild auf volle Spaltenbreite und `margin: 0` an der `<figure>` (auf zeit.de über Bildklassen und den globalen Reset), Hilfsklasse `.visually-hidden`.
- Weggelassen: Seitenrahmen und die Blätterleiste unter dem Raster (`.area-pagination`). Unter das Raster gehört ein [Pager](pager).
