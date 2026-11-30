---
status: draft
summary: "Ranglisten als Akkordeon — „Meistgelesen“, „Beliebt bei Abonnenten“, „Meistkommentiert“, „Weitere Themen“, je drei Teaser mit Rangzahl, immer nur einer offen."
a11y:
  - topic: Struktur
    text: "Jeder Kopf ist eine h2 mit einem <button>; der Inhalt ist eine region, benannt über aria-labelledby nach dem Kopf. Die Teaser darin haben h3."
  - topic: Tastatur
    text: "Tab erreicht die Köpfe, Enter und Leertaste klappen auf. Öffnet sich ein Abschnitt, schließt der vorige."
  - topic: Ohne JavaScript
    text: "Alle Abschnitte stehen offen untereinander (das Accordion klappt erst mit Skript zu)."
  - topic: Bewegung
    text: "prefers-reduced-motion schaltet die Übergänge des Accordion ab."
---

## Steckbrief

Nach dem Stylesheet und der gespeicherten Themenseite von zeit.de (30.11.2026). Dort steht der Bereich unter dem Blättern, vor den Meldungen. Jeder Abschnitt ist ein [Accordion](accordion) mit drei [Teasern](teaser) im Layout ranked: Platz 1 mit Bild groß links, Platz 2 und 3 rechts untereinander, auf dem Handy untereinander. Der erste Abschnitt ist offen.

### Andere Namen

KPI-Bereich, Ranglisten aufklappbar, mehrere Bestenlisten

### Nicht verwechseln mit

Block „Meistgelesen“ (Vorlage most-read): eine einzelne Rangliste mit Überschrift, ohne Aufklappen.

## Wann verwenden

- Unten auf Themen- und Schwerpunktseiten, unter dem Blättern: mehrere Ranglisten, von denen man eine auf einmal liest.

## Wann nicht

- Für eine einzelne Rangliste: Block „Meistgelesen“ (Vorlage most-read).
- Für Fragen und Antworten: [Accordion](accordion).

## Wording

- Abschnitte wie auf zeit.de: „Meistgelesen“, „Beliebt bei Abonnenten“, „Meistkommentiert“, „Weitere Themen“.

## Noch nicht umgesetzt

- **Zugriffszahl im Teaser:** zeit.de zeigt bei „Meistgelesen“ die Zahl der Aufrufe (zon-teaser__kpi) neben den Kommentaren; der Teaser layout=ranked hat sie nicht.
- **Zustand merken:** Mit der Klasse restore-state speichert zeit.de, welcher Abschnitt offen ist; nicht übernommen.

## Entscheidungen und Verlauf

- 30.11.2026: Angelegt nach centerpage.css und der gespeicherten Themenseite. Auslöser: Die Vorlage „Themenseite“ hatte den Bereich nicht. Eigener Baustein statt Block, weil der Inhalt des Accordion nur Text aufnimmt und das Raster „first / second / third“ eigenes CSS braucht. Die Teaser nehmen das vorhandene Layout ranked (zeit.de: zon-teaser--kpi-accordion).
