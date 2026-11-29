---
status: draft
summary: Leiste von A bis Z, mit der man auf Themen- und Autorenseiten zu einem Anfangsbuchstaben springt.
a11y:
  - topic: Rolle
    text: Ein <nav> mit aria-label, darin eine Liste von Links.
  - topic: Aktueller Buchstabe
    text: Trägt aria-current="page".
  - topic: Fokus
    text: zeit.de färbt beim Fokus nur die Schrift dunkler und zeichnet keinen eigenen Rahmen. Der Browser-Rahmen bleibt sichtbar, sofern die Seite ihn nicht entfernt.
  - topic: Zielgröße
    text: Die Buchstaben sind schmal (Zeilenhöhe 32 px, Breite nur die Glyphe). Auf Touch-Geräten knapp.
---

## Steckbrief

### Andere Namen

A–Z-Navigation, Buchstabenleiste, Register, `.alphabetpager` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Pager](pager): blättert nach Seitenzahl.

## Wann verwenden

- Über langen, alphabetisch sortierten Listen: Themen von A bis Z, Autorinnen und Autoren.

## Wann nicht

- Für Listen, die nach Datum oder Relevanz sortiert sind: dafür den [Pager](pager).
- Als Filter, der eine Liste auf derselben Seite eingrenzt. Jeder Buchstabe ist ein Link auf eine eigene Seite.

## Entscheidungen und Verlauf

- 27.11.2026: aus dem zeit.de-CSS übernommen (`centerpage.css`, Klasse `.alphabetpager`). Klassen auf `z-` umbenannt.
- Weggelassen: der Seitenrahmen und die Zentrierung unter einem Seitenkopf. Beides gehört zum Seitenlayout.
- Das Markup ist aus den Klassen abgeleitet. Ob zeit.de Buchstaben ohne Einträge ausgraut oder weglässt, ist nicht bekannt.
