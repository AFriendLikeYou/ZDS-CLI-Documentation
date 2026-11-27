---
status: draft
summary: "Kurzer Hinweis auf getönter Fläche, ohne Titel: für eine Zusatzinformation, die im Fließtext nicht untergehen soll."
a11y:
  - topic: Rolle
    text: Ein einfacher Absatz in einer Fläche, keine Live-Region und kein Landmark. Screenreader lesen ihn an seiner Stelle im Text vor, ohne Ansage.
  - topic: Kontrast
    text: Standard (Textfarbe auf Background/10) und betont (helle Schrift auf Textfarbe) liegen in Hell und Dunkel deutlich über 4,5 zu 1.
---

## Steckbrief

### Andere Namen

Hinweis-Box, Hinweis, Callout

### Nicht verwechseln mit

[Box](box): mit Titel oder Schließen-Knopf. [Toast Message](toast-message): Rückmeldung nach einer Handlung.

## Wann verwenden

- Für einen kurzen Zusatz neben dem Fließtext: eine Einordnung, einen Stand, eine Quelle.
- Betont nur für das eine Wichtigste auf einer Seite.

## Wann nicht

- Wenn der Hinweis einen Titel oder einen Schließen-Knopf braucht: dafür die [Box](box).
- Als Rückmeldung auf eine Handlung (gespeichert, gemerkt): dafür die [Toast Message](toast-message).
- Für Fehler in Formularen: Die stehen direkt am Feld.

## Entscheidungen und Verlauf

Neu im Paket (13.10.2026) als Beispiel für `npm run new`. In Figma und auf zeit.de gibt es kein Vorbild; Werte nur aus Tokens.

Ob Notice Box und Box zusammengeführt werden, ist offen.
