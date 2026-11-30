---
status: draft
summary: Suchformular aus ZDS-Bausteinen — Suchfeld mit Lupe und Button „Suchen“, darunter Filter als beschriftete Gruppen (Zeitraum als Radios, Typ als Checkboxen).
a11y:
  - topic: Rolle
    text: Ein <form> mit role="search" und Namen. Feld, Knopf, Radios und Checkboxen bringen ihre Barrierefreiheit selbst mit.
  - topic: Filter
    text: Jede Gruppe ist ein <fieldset> mit <legend>. Die Radios einer Gruppe teilen sich einen name; Pfeiltasten wechseln zwischen ihnen.
  - topic: Beschriftung
    text: Das Suchfeld hat eine sichtbare Beschriftung („Suchbegriff“), nicht nur einen Platzhalter.
---

## Steckbrief

### Andere Namen

Suche, Suchleiste, Suchmaske, Suchbereich, Filter, `.search-form` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Input](input): das einzelne Feld, aus dem das Suchformular besteht. [Search Counter](search-counter): Trefferzahl und Sortierung unter dem Suchformular.

## Wann verwenden

- Oben auf einer Suchseite oder im Archiv, über den Treffern.
- Mit Filtern, wenn die Treffer nach Zeitraum oder Art eingegrenzt werden sollen; ohne Filter (`filters=none`) für eine einfache Suche.

## Wann nicht

- Für die Suche im Seitenkopf (in der Navigation): dafür gibt es noch keine Komponente.
- Für Formulare, die etwas anderes absenden: dafür [Input](input), [Checkbox](checkbox), [Radio](radio) und [Button](button) einzeln.
- Für eigene Filter: Die Gruppen nach demselben Muster bauen (`fieldset` mit `legend`, darin Radio oder Checkbox), nicht neu gestalten.

## Entscheidungen und Verlauf

- 29.11.2026 (Archivsuche aus Runde 14 im Vergleich mit zeit.de): Gruppen mit Feldern teilen sich die Filterreihe, die Überschrift einer Gruppe ist fett und in Textfarbe, im Stack und Grid kein eigener Außenabstand. Felder (Input) sind jetzt so breit wie ihr Behälter. Offen zur Entscheidung: eine kompakte Variante wie auf zeit.de (getönte Fläche, Feld und Lupe als ein Element, Filter in aufklappenden Knöpfen „Datum eingrenzen“ und „Typ eingrenzen“).

- 29.11.2026: Abstand nach oben --z-ds-space-l. Auf zeit.de steht das Feld 25 px unter dem Seitenkopf; bisher hielt die versteckte h1 der Suchvorlage den Platz, weil .visually-hidden nur in Komponenten erklärt war.
- 28.11.2026 (Audit, Entscheidung Sören): Die id-Eigenschaft heißt in allen Komponenten `id` (vorher ein eigener Name). Steht die Komponente zweimal auf einer Seite, braucht jede eine eigene `id`.
- 27.11.2026: zuerst aus `search.css` von zeit.de übernommen. Das Formular ist dort älter als die ZDS-Komponenten und baut Feld, Knopf, Radios und Checkboxen mit eigenem CSS und alten Farbvariablen nach.
- 28.11.2026: neu zusammengesetzt aus [Input](input), [Button](button), [Radio](radio) und [Checkbox](checkbox) (Entscheidung Sören). Grund: „Komponenten vor Eigenbau“ wie bei Astryx; ein Agent, der sich am Suchformular orientiert, soll die Bausteine des Systems lernen, nicht einen Nachbau. Das Suchformular ordnet nur noch an.
- Sichtbar anders als auf zeit.de: keine getönte Fläche, das Feld hat eine sichtbare Beschriftung, der Knopf heißt „Suchen“ statt nur einer Lupe, die Filter stehen offen als Gruppen statt in aufklappenden Kästen (16 statt 11–12 px Schrift, ohne Skript bedienbar).
- Inhalte (Zeiträume, Typen) wie auf der gespeicherten Suchseite.
