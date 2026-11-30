---
status: draft
summary: Knopf „Datum eingrenzen“ oder „Typ eingrenzen“ mit aufklappender Liste aus Radios oder Häkchen — die Filter im Suchformular von zeit.de.
a11y:
  - topic: Gruppe
    text: Ein fieldset mit verstecktem legend (gleicher Text wie der Knopf); Screenreader nennen die Gruppe beim Betreten der Liste.
  - topic: Knopf
    text: Ein Button mit aria-expanded und aria-controls; filter-menu.js hält aria-expanded aktuell.
  - topic: Tastatur
    text: Enter oder Leertaste öffnet und schließt, Tab läuft durch die Einträge, Escape schließt und setzt den Fokus auf den Knopf.
  - topic: Ohne Skript
    text: Die Liste steht offen unter dem Knopf; alle Einträge bleiben erreichbar.
---

## Steckbrief

### Andere Namen

Filter-Dropdown, Filter-Aufklapper, Eingrenzen, Datum eingrenzen, Typ eingrenzen, `.search-range` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Select](select): ein Auswahlfeld im Formular, eine Wahl aus vielen (Entwurf ohne Figma-Vorlage). [Popover](popover): ein Menü mit Zielen (Teilen, Abonnieren), keine Auswahl. [Filter Chips](filter-chips): Filter als Pillen, immer sichtbar. [Accordion](accordion): klappt Inhalt im Fluss auf, nicht schwebend.

## Wann verwenden

- Für Filter, die man selten ändert, unter einem Suchfeld: Zeitraum (eine Wahl, `kind=radio`) und Typen (mehrere, `kind=checkbox`, `checkedAll=true`).
- Im [Search Form](search-form) mit `layout=compact`, wie auf zeit.de.

## Wann nicht

- Für eine Auswahl, die man immer sehen soll, oder für ein Formular mit mehreren Feldern: Radios oder Checkboxen offen als Gruppe ([Search Form](search-form) mit `layout=open`).
- Für wenige Kategorien mit Anzahl über einer Liste: [Filter Chips](filter-chips).
- Für Aktionen: [Popover](popover).

## Entscheidungen und Verlauf

- 29.11.2026: Neu nach der Suchseite von zeit.de (Entscheidung Sören: die Suche so bauen wie auf zeit.de, Abweichungen als Varianten der Bausteine). Die Liste besteht aus [Radio](radio) und [Checkbox](checkbox) in der Größe small statt aus eigenem Markup. Schrift im Knopf 12 px wie auf zeit.de, in der Liste 12 statt 11 px (kleinste Größe der Skala).
