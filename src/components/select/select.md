---
status: draft
summary: "Auswahlfeld aus festen Möglichkeiten (Entwurf ohne Figma) — vor dem Livegang in Figma bauen, Aufbau wie Input."
a11y:
  - topic: Beschriftung
    text: "Ein sichtbares <label for>, verbunden über die id. Die erste Zeile „Bitte wählen“ ersetzt sie nicht."
  - topic: Natives Auswahlmenü
    text: "Das Menü kommt vom Browser: Tastatur, Screenreader und Handy-Auswahl funktionieren ohne Skript."
  - topic: Hinweis und Fehler
    text: "Beide hängen per aria-describedby am Feld; im Fehlerfall aria-invalid=\"true\" und der Fehler als Text."
---

## Steckbrief

> **Entwurf ohne Figma-Vorlage.** Entstanden aus den Agenten-Tests vom 29.11.2026. Vor dem Livegang in Figma bauen (nach Input 477:3021, Ausprägung Dropdown) und vom Team freigeben lassen. `zds check` meldet jeden Einsatz (`zds/proposal`).

### Andere Namen

Auswahlfeld, Dropdown, Auswahlliste, Select, Ausklappliste, Ressort-Auswahl, Anrede-Auswahl

### Nicht verwechseln mit

[Filter Menu](filter-menu): Filter unter einer Suche, mehrere Häkchen möglich. [Radio](radio): wenige Möglichkeiten, alle sichtbar.

## Wann verwenden

- Für eine Wahl aus festen Möglichkeiten in einem Formular, wenn es mehr als vier sind oder der Platz knapp ist: Ressort, Land. Die Anrede als Select, wenn sie in einem Adressformular neben den Namensfeldern steht.

## Wann nicht

- Für zwei bis vier Möglichkeiten, die man auf einen Blick sehen soll und für die Platz ist: [Radio](radio) als Gruppe.
- Für Filter einer Suche: [Filter Menu](filter-menu).
- Für freie Eingabe: [Input](input).

## Entscheidungen und Verlauf

- 29.11.2026: Als Entwurf angelegt (Entscheidung Sören: neue Bausteine aus den Agenten-Tests als Entwurf, klar gekennzeichnet, mit Erinnerung an Figma). In den Runden 21 und 22 setzten Agenten dreimal eine Lücke „Auswahlfeld“. Maße wie Input; das native Menü bleibt, nur das Feld ist gestaltet.
