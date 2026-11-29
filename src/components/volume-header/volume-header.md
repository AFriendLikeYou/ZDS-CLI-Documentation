---
status: draft
summary: Kopf der Seite einer Ausgabe im Archiv — Titelseite und ZEITmagazin auf einer Fläche in der Farbe der Ausgabe, Titelthema als h1, Erscheinungstag, E-Paper und Archiv; darunter ein Verweis aufs ZEITmagazin.
a11y:
  - topic: Überschrift
    text: Das Titelthema ist die h1 der Seite.
  - topic: Ganze Fläche
    text: Ein versteckter Link (faux-link, tabindex -1, aria-hidden) macht die Fläche klickbar; erreichbar per Tastatur ist der Inhalt über E-Paper und Archiv.
  - topic: Kontrast
    text: Weiße Schrift auf der Farbe der Ausgabe; der Verlauf nach Schwarz dunkelt unten ab. Bei hellen Farben den Anriss oben prüfen.
  - topic: Titelseiten
    text: alt nennt die Ausgabe („Titelseite DIE ZEIT 51/2026“).
---

## Steckbrief

### Andere Namen

Ausgabenkopf, Kopf einer Ausgabe, Ausgabe, Titelseite, Printausgabe, ZEITmagazin, `.volume-hero`, `.magazin-bar` (Klassen auf zeit.de)

### Nicht verwechseln mit

[Volume Overview](volume-overview): alle Ausgaben eines Jahrgangs als Kacheln. [Image Header](image-header): Bildkopf einer Übersichtsseite.

## Wann verwenden

- Oben auf der Seite einer einzelnen Ausgabe im Archiv (zeit.de `/2026/51/index`), darunter die Artikel nach Ressorts.

## Wann nicht

- Für einen Jahrgang: dafür [Volume Overview](volume-overview) mit [Date Picker](date-picker).
- Für Übersichtsseiten eines Ressorts: dafür [Image Header](image-header) oder [Page Header](page-header).

## Entscheidungen und Verlauf

- 28.11.2026: aus `volume-header.css` von zeit.de übernommen und mit der gespeicherten Seite der Ausgabe 51/2026 abgeglichen. Klassen umbenannt: `.volume-hero` heißt hier `.z-volume-header__hero`, `.magazin-bar` heißt `.z-volume-header__magazin`, die Farbe `--volume-bg-color` heißt `--z-volume-header-color`.
- Paket: eine Hülle um Kopf und ZEITmagazin-Leiste; das Magazin-Cover liegt per `grid-row` sicher unten rechts; Merken ist sichtbar. Weggelassen: das Vorlesen im Kopf, die graue Archiv-Fassung und die klebende Ausgabenleiste (`.volume-navbar`), die als eigene Komponente folgt.
