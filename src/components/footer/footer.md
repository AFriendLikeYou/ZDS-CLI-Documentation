---
status: draft
summary: Inhalt des Seitenfußes von zeit.de — Logo, „Nach oben“ und die Verlagslinks (Impressum, Hilfe, AGB, Datenschutz …). Steht in der Fußstelle der Page unter den Brotkrumen.
a11y:
  - topic: Rolle
    text: Die Linkliste ist ein <nav> mit Namen („Verlag und Rechtliches“), damit sie sich vom Hauptmenü unterscheidet.
  - topic: Nach oben
    text: Ein Button; footer.js springt an den Anfang und setzt den Fokus auf main. Auf dem Handy ist nur der Pfeil zu sehen, der Name bleibt.
  - topic: Logo
    text: Ein SVG mit role="img" und aria-label „DIE ZEIT“, verlinkt auf die Startseite.
  - topic: Knöpfe
    text: Bildrechte sowie Cookies und Tracking öffnen auf zeit.de Dialoge; ohne verbundenes Skript tun sie nichts.
---

## Steckbrief

### Andere Namen

Seitenfuß, Fußzeile, Footer, Impressum-Leiste, Verlagslinks, Nach oben, `.footer`, `.publisher-links` (Klassen auf zeit.de)

### Nicht verwechseln mit

[Page](page): das Seitengerüst mit der Fußstelle, in die der Footer gehört. [Breadcrumbs](breadcrumbs): stehen im Fuß über dem Footer.

## Wann verwenden

- Auf jeder Seite einmal, in der Fußstelle der [Page](page) (`z-page__footer`) nach den [Breadcrumbs](breadcrumbs).

## Wann nicht

- Für Links innerhalb eines Artikels oder Bereichs: dafür [Text Button](text-button) oder einfache Links.

## Entscheidungen und Verlauf

- 28.11.2026: aus `footer.css` von zeit.de übernommen und mit dem Seitenfuß der gespeicherten Seiten abgeglichen. Klassen umbenannt: `.footer__head` heißt hier `.z-footer__head`, `.footer-brand` heißt `.z-footer__brand`, `.publisher-links__item` heißt `.z-footer__link`.
- Paket: „Nach oben“ ist ein Button mit `footer.js` statt eines Links auf `#top` mit onclick (ein toter Anker, und der Fokus bliebe unten). Die Liste ist ein `<nav>` mit Namen statt eines `<div>`. Weggelassen: der Link „Utiq verwalten“, den zeit.de nur auf dem Handy zeigt, und die Tracking-Attribute.
