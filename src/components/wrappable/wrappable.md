---
status: draft
summary: "Aufklappbarer Text — zeigt zuerst rund sechs Zeilen, darunter „Mehr anzeigen“; kurze Texte stehen ganz da."
a11y:
  - topic: Bedienung
    text: "Eine versteckte Checkbox mit role=\"button\" und ihr label „Mehr anzeigen“: Tab erreicht die Checkbox, die Leertaste klappt auf und zu. Den Fokus-Rahmen zeichnet das label."
  - topic: Zustand
    text: "Wie auf zeit.de ohne aria-expanded: Der Screenreader liest den ganzen Text auch zugeklappt, abgeschnitten wird nur die Ansicht."
  - topic: Ohne JavaScript
    text: "Klappt trotzdem: Die Checkbox braucht kein Skript. Ohne Skript ist auch ein kurzer Text zugeklappt."
  - topic: Bewegung
    text: "prefers-reduced-motion schaltet das Aufklappen ohne Übergang."
---

## Steckbrief

Nach dem Stylesheet und der gespeicherten Themenseite von zeit.de (30.11.2026). Dort umhüllt er die Kernpunkte unter dem Kopf. Zugeklappt ist der Inhalt mindestens 9em hoch, beim Text Block mit 18 px Schrift also 162 px. Ein kleines Skript prüft beim Laden die Länge: Erst wenn der Text mehr als doppelt so hoch ist, erscheint „Mehr anzeigen“.

### Andere Namen

Mehr anzeigen, Weiterlesen, Text aufklappen, Einleitung kürzen, Zusammenfassung aufklappen, Kernpunkte, Das Wichtigste in Kürze, Liveblog-Zusammenfassung

### Nicht verwechseln mit

[Accordion](accordion): Überschrift mit ganz verstecktem Inhalt. Der Wrappable zeigt den Anfang des Textes und versteckt nur den Rest.

## Wann verwenden

- Für die Kernpunkte unter dem Kopf einer Themen- oder Schwerpunktseite, wenn sie länger werden können. Meist über den [Text Block](text-block) mit `collapsible=true`: Wie auf zeit.de steht der Wrappable dann im Text Block um dessen Textfläche.

## Wann nicht

- Nicht um einen ganzen Text Block: Darin schrumpft er bei kurzem Text auf die Textbreite (Prüfregel wrappable/text-block-inside). Stattdessen text-block collapsible=true.
- Für Inhalte, die man erst nach einer Frage braucht: [Accordion](accordion).
- Für Fließtext im Artikel: Der Artikel zeigt den ganzen Text.

## Wording

- „Mehr anzeigen“ und „Weniger anzeigen“, wie auf zeit.de.

## Noch nicht umgesetzt

- **Zähler der Klicks:** zeit.de hängt Messattribute (data-ct-label) an die Beschriftung; das Paket lässt sie weg.

## Entscheidungen und Verlauf

- 30.11.2026: Steht jetzt wie live im Text Block (text-block collapsible=true, .markup > .wrappable). Vorher umhüllte er den ganzen Text Block, der darin bei kurzem Text auf die Textbreite schrumpfte.
- 30.11.2026: Angelegt nach wrappable.css und der gespeicherten Themenseite. Auslöser: Die Vorlage „Themenseite“ zeigte die Kernpunkte bisher ganz, live sind sie aufklappbar. Abweichung: Der Baustein umhüllt den ganzen Text Block, auf zeit.de nur dessen Textfläche.
