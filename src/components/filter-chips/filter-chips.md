---
status: draft
summary: Reihe von Pillen, mit denen man eine Liste nach Kategorie filtert — genau eine ist gewählt, jede zeigt die Anzahl. Auf zeit.de über der Merkliste.
a11y:
  - topic: Rolle
    text: Ein <fieldset> mit verstecktem <legend>; jede Pille ist ein <label> mit verstecktem Radio. Pfeiltasten wechseln die Auswahl, das macht der Browser.
  - topic: Fokus
    text: Hat ein Radio den Fokus, bekommt seine Pille einen Rahmen in focus-100 (focus-within).
  - topic: Zielgröße
    text: Etwa 32 px hoch; die Pillen stehen 8 px auseinander.
  - topic: Anzahl
    text: Die Zahl steht in Klammern im Text der Pille und wird mit vorgelesen („Artikel (26)“).
---

## Steckbrief

### Andere Namen

Filter, Filterpillen, Kategorie-Filter, Choice Chips, Pills, Reiter, `.merkl-categories`, `.merkl-category` (Klassen auf zeit.de)

### Nicht verwechseln mit

[Radio](radio): dieselbe Auswahl als Kreise in einer Liste, für Formulare. [Button Group](button-group): Umschalter auf einer gemeinsamen Leiste ohne Anzahl. [Tag](tag): Markierung, nicht anklickbar. Entfernbare Filter („Zeitraum 1958–1958 ×“): zeigen, welche Filter gerade gelten, und heben je einen auf; Filter Chips wählen dagegen genau eine Kategorie.

## Wann verwenden

- Über einer Liste, die sich nach Kategorie filtern lässt: Merkliste, Archiv, Suchtreffer. Zuerst „alle“, dann die Kategorien mit Anzahl.

## Wann nicht

- Wenn mehrere Filter gleichzeitig gelten sollen: dafür [Checkbox](checkbox) in einer Gruppe.
- Für entfernbare Filter wie „Zeitraum 1958–1958 ×“: dafür gibt es noch keine Komponente.
- In Formularen, die erst mit dem Absenden gelten: dafür [Radio](radio).

## Entscheidungen und Verlauf

- 28.11.2026: aus dem CSS der Merkliste von zeit.de übernommen (eigene App unter `/-/merkl/`, Datei `3.Bnpi8Utl.css`) und mit der gespeicherten Merkliste abgeglichen. Klassen umbenannt: `.merkl-categories` heißt hier `.z-filter-chips`, `.merkl-category` heißt `.z-filter-chips__chip`, `.merkl-fadeout` heißt `.z-filter-chips--fadeout`.
- Ergänzt vom Paket: Hover für nicht gewählte Pillen, das versteckte legend als eigene Klasse (zeit.de: `.sr-only`), ein Skript (`filter-chips.js`), das `--active` beim Wählen mitnimmt und das Ausblenden am Ende nur zeigt, solange die Reihe scrollen kann. Das Skript der Merkliste lag nicht vor.
- Die Beschriftungen stehen klein im Markup; das CSS schreibt sie groß (`text-transform: capitalize`), wie auf zeit.de.
