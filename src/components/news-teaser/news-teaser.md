---
status: draft
summary: Kurze Meldung im Bereich „Schlagzeilen“ der Startseite — Thema, Schlagzeile und wann sie kam, ohne Bild und Aktionen.
a11y:
  - topic: Überschrift
    text: Thema und Schlagzeile bilden eine h3 im Link; der Doppelpunkt ist sichtbar.
  - topic: Zeit
    text: Ein time mit datetime; der Text ist relativ („vor 9 Minuten“).
---

## Steckbrief

### Andere Namen

Kurznachricht, Meldung, Newsticker, Ticker-Meldung, Schlagzeilen auf der Startseite, `.zon-newsteaser` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Teaser](teaser) mit `layout=news`: Meldung auf der eigenen Schlagzeilen-Seite, mit Quelle. [Teaser](teaser) `list`: Artikel mit Bild und Anriss.

## Wann verwenden

- Im Bereich „Schlagzeilen“ der Startseite, mehrere untereinander; ab 980 px in zwei Spalten ([Grid](grid) `halves`, zeit.de `.cp-area-newsticker-wrapper`: 16 px Abstand untereinander, 32 px zwischen den Spalten).

## Wann nicht

- Auf der Schlagzeilen-Seite selbst: dort [Teaser](teaser) mit `layout=news` und Quelle.
- Für Artikel: dafür [Teaser](teaser).

## Entscheidungen und Verlauf

- 28.11.2026: aus `centerpage.css` von zeit.de übernommen (`.zon-newsteaser`) und mit dem Bereich „Schlagzeilen“ der gespeicherten Startseite abgeglichen. Klassen umbenannt in `.z-news-teaser`.
