---
status: draft
summary: Seitenzahlen unter langen Listen, etwa im Archiv oder auf Themenseiten — dazu ein Button zur nächsten Seite.
a11y:
  - topic: Rolle
    text: Ein <nav> mit aria-label. Die Seitenzahlen sind eine Liste von Links.
  - topic: Aktuelle Seite
    text: Kein Link, sondern Text mit aria-current="page". So hören Screenreader, wo man gerade ist.
  - topic: Auslassung
    text: Das „…“ ist nur Schmuck (aria-hidden). Die letzte Seite steht danach als Zahl.
  - topic: Kontrast
    text: Die übrigen Seiten stehen in text-40. Noch nicht nachgemessen; gegen AA prüfen.
---

## Steckbrief

### Andere Namen

Pagination, Seitennavigation, Blättern, voriger Jahrgang, `.pager` und `.area-pagination` (Klassen auf zeit.de)

### Nicht verwechseln mit

[Alphabet-Pager](alphabet-pager): springt nach Anfangsbuchstaben, nicht nach Seitenzahl.

## Wann verwenden

- Unter Listen, die über mehrere Seiten gehen: Ressort- und Themenseiten, Archiv, Suchergebnisse.
- Wenn man gezielt zu einer bestimmten Seite springen will.
- Im Archiv eines Jahrgangs mit `layout: volume`: nur der Link „Jahrgang 2025 ›“ zum vorigen Jahrgang, ohne Seitenzahlen, wie auf zeit.de.

## Wann nicht

- Für Listen, die beim Scrollen nachladen: dafür einen [Button](button) „Mehr laden“.
- Für Schritte in einem Ablauf, etwa der Kasse.
- Wenn es nur eine Seite gibt: dann keinen Pager.

## Entscheidungen und Verlauf

- 27.11.2026: aus dem zeit.de-CSS übernommen (`centerpage.css`, Klasse `.pager`). Klassen auf `z-` umbenannt, damit Prüfung und Suche des Pakets sie finden.
- Weggelassen: der Seitenrahmen (`max-width` mit `--z-gap` und `--z-ds-content-width`). Den setzt die Seite, nicht der Pager.
- Ergänzt: `list-style: none` an der Liste. zeit.de setzt das vermutlich im globalen Reset.
- Markup mit der gespeicherten Suchseite abgeglichen: Liste mit Links, aktuelle Seite und Auslassung als `<span>`, rechts ein Primary-[Button](button) „Nächste Seite“. zeit.de setzt zusätzlich die Klasse `pager--paginated` (ohne eigene Regel im vorliegenden CSS).
- Ergänzt vom Paket: `<nav>` mit aria-label statt `<div>` und `aria-current="page"` an der aktuellen Seite. zeit.de hat beides nicht; ohne sie erkennen Screenreader weder die Navigation noch die aktuelle Seite.
- 28.11.2026: `layout: volume` nach `.area-pagination` der Archivseite „Jahrgang 2026“: ohne Linie, nur ein Text Button mit Pfeil rechts. Gemessen mit der Archiv-Vorlage, 0 Abweichungen.
- 28.11.2026: Seitenzahlen wählbar mit `current` und `total` statt der festen Fälle „Erste Seite“ und „Mittendrin“ (12 Seiten). Angezeigt werden die erste und letzte Seite und ein Fenster um die aktuelle, wie „1 2 3 4 5 … 99“ auf zeit.de und in Figma; auf der letzten Seite fällt „Nächste Seite“ weg. Anlass: Ein Agent musste das Markup für eine Archivsuche mit einer Seite von Hand kürzen.
