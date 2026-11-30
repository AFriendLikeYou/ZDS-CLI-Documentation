---
status: draft
summary: Runder Auswahlknopf mit Beschriftung — aus einer Gruppe ist genau einer gewählt, zum Beispiel ein Zeitraum für die Suche.
a11y:
  - topic: Rolle
    text: Natives <input type="radio"> in einem <label>. Pfeiltasten wechseln innerhalb der Gruppe, das macht der Browser.
  - topic: Gruppe
    text: Mehrere Radios stehen in einem <fieldset> mit <legend>, die sagt, worum es geht („Zeitraum“). Alle tragen denselben name.
  - topic: Fokus
    text: 2px-Rahmen in focus-100 am Kreis.
  - topic: Zielgröße
    text: Der Kreis ist 16 px groß, die Beschriftung gehört zur Klickfläche. Zeilen nicht enger als 24 px setzen.
---

## Steckbrief

### Andere Namen

Optionsfeld, Radiobutton, Einfachauswahl

### Nicht verwechseln mit

[Checkbox](checkbox): mehrere oder keine Auswahl. [Button Group](button-group): Umschalten, das sofort wirkt, ohne Formular.

## Wann verwenden

- In Formularen, wenn genau eine von zwei bis sechs Möglichkeiten gilt und alle sichtbar sein sollen: Zeitraum, Zustellart, Abo-Laufzeit.

## Wann nicht

- Wenn mehrere gleichzeitig gelten dürfen: dafür die [Checkbox](checkbox).
- Für eine Einstellung, die sofort wirkt: dafür den [Toggle](toggle) oder die [Button Group](button-group).
- Für viele Möglichkeiten (mehr als sechs): [Select](select), ein Auswahlfeld (Entwurf ohne Figma-Vorlage).

## Entscheidungen und Verlauf

- 28.11.2026: angelegt für das zusammengesetzte [Suchformular](search-form). Abgeleitet von der [Checkbox](checkbox): gleiche Größe, Linie, Farben und Zustände, rund und mit Punkt. Weder in Figma noch im zeit.de-CSS lag ein Radio vor; der Abgleich mit Figma ist offen.
