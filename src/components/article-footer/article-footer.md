---
status: draft
summary: Fuß eines Artikels — Knopf zur Startseite, Kommentieren, Teilen, Link kopieren, Drucken und darunter die Schlagwörter. Steht als letztes im Text des Artikels.
a11y:
  - topic: Rolle
    text: Der Knopf am Ende steht in einem nav mit Namen „Seitennavigation“.
  - topic: Teilen
    text: Ein Popover mit aria-haspopup="dialog" und aria-expanded; Escape schließt es.
  - topic: Link kopieren
    text: Ein Button; nach dem Kopieren steht kurz „Link kopiert“ am Knopf und in einem Status für Screenreader.
  - topic: Drucken
    text: Ein Button; auf dem Handy ausgeblendet, wie auf zeit.de.
---

## Steckbrief

### Andere Namen

Artikelfuß, Artikelende, Kommentieren, Teilen, Link kopieren, Drucken, Weiter zur Startseite, `.article-footer`, `.article-pagination`, `.print-menu` (Klassen auf zeit.de)

### Nicht verwechseln mit

[Footer](footer): der Fuß der ganzen Seite mit den Verlagslinks. [Article Header](article-header): der Kopf des Artikels mit Vorlesen und Merken.

## Wann verwenden

- Einmal am Ende jedes [Article](article), als letztes Element im Text.

## Wann nicht

- Auf Übersichtsseiten: dort blättert der [Pager](pager).

## Entscheidungen und Verlauf

- 28.11.2026: aus `content.css` von zeit.de übernommen (`.article-footer`, `.article-pagination`, `.print-menu`) und mit dem Fuß der gespeicherten Artikel abgeglichen. Teilen ist das [Popover](popover) mit `menu=share`, die Schlagwörter sind [Article Tags](article-tags).
- Paket: Der Link „Kommentieren“ ist eine volle Adresse (`commentsHref`), Drucken und „Link kopieren“ laufen über `article-footer.js`; „Link kopieren“ ist ein Button (zeit.de: Link mit role=button) und meldet „Link kopiert“ auch an Screenreader. Nicht die Komponente [Copy Link](copy-link): Die ist ein großer Button, zeit.de nutzt hier einen Text Button. Weggelassen: Blättern zwischen den Seiten eines mehrseitigen Artikels (`.article-pagination__navigation`, `__page-teaser`), weil kein Beispiel vorlag, und der Kommentarbereich selbst, den zeit.de per Skript nachlädt.
