---
status: draft
summary: Ein Heft im Karussell „Jetzt für Sie am Kiosk“ der Startseite — Titelseite im Hochformat, darunter klein der Name.
a11y:
  - topic: Link
    text: Titelseite und Name bilden einen Link; der Name ist eine h3.
  - topic: Titelseite
    text: alt nennt das Heft („Titelseite ZEIT GESCHICHTE“).
---

## Steckbrief

### Andere Namen

Kiosk, Printkiosk, Heft, Magazin, Titelseite, Zeitschrift, `.zon-printkiosk` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Shop Teaser](shop-teaser): Angebot aus dem ZEIT Shop mit Text und Knopf. [Volume Overview](volume-overview): Ausgaben eines Jahrgangs im Archiv.

## Wann verwenden

- Als Folie im [Carousel](carousel) mit `variant=kiosk` (Folien 12,25 rem) auf der Startseite.

## Wann nicht

- Für einzelne Ausgaben der ZEIT im Archiv: dafür [Volume Overview](volume-overview).

## Entscheidungen und Verlauf

- 28.11.2026: aus `centerpage.css` von zeit.de übernommen (`.zon-printkiosk`) und mit dem Karussell der gespeicherten Startseite abgeglichen. Klassen umbenannt in `.z-kiosk-item`; das Bildformat 4:5 kommt auf zeit.de von den Teaser-Klassen (`--desktop-tile`), hier von der eigenen Klasse.
- Paket: h3 statt h4, `alt` mit dem Namen des Hefts statt leer. Figma (❖ ZDS, Widgets: Kiosk) zeigt dasselbe Karussell mit Überschrift „Jetzt für Sie am Kiosk“.
