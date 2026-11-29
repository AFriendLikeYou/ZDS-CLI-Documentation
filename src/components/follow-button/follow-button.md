---
status: draft
summary: Knopf „Podcast folgen“ neben einer Bereichsüberschrift oder im Kopf einer Serie — ein Umschalter, gefolgt nur noch mit Rahmen.
a11y:
  - topic: Rolle
    text: Ein Button mit aria-pressed; gefolgt heißt er „Gefolgt“.
  - topic: Name
    text: Der Text sagt, wem man folgt („Podcast folgen“), nicht nur „Folgen“.
  - topic: Fokus
    text: 2px-Rahmen in focus-100 bei Tastaturbedienung, auch im gefolgten Zustand.
---

## Steckbrief

### Andere Namen

Folgen, Abonnieren, Podcast folgen, Follow, `.follow-button` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Bookmark](bookmark): merkt einen einzelnen Artikel. [Popover](popover): „Abonnieren“ eines Podcasts bei Spotify und Co. [Button](button): Aktion ohne Zustand.

## Wann verwenden

- Neben der Überschrift eines Bereichs mit einer Serie oder einem Podcast, auf zeit.de etwa auf der Startseite: einmal mit `placement=heading` in die Stelle „Aktion“ der [Section](section), einmal mit `placement=below` unter den Bereich. So steht er ab 48em neben der Überschrift und auf dem Handy in eigener Zeile darunter.
- Im [Podcast Header](podcast-header) der Übersichtsseite einer Serie.

## Wann nicht

- Für eine einmalige Aktion ohne Zustand: dafür [Button](button).

## Entscheidungen und Verlauf

- 28.11.2026: `placement` nach zeit.de (`.headed-meta .follow-button` ab 48em, `.headed-follow-button-wrapper` auf dem Handy). Figma (❖ ZDS, Folgen-Button / Web) nennt den gefolgten Zustand „Gefolgt“ und hat eine Fassung nur mit Icon; seit 28.11.2026 heißt der gefolgte Zustand auch hier „Gefolgt“ (Entscheidung Sören). Die Fassung nur mit Icon fehlt noch.
- 28.11.2026: aus `base.css` von zeit.de übernommen (`.follow-button`) und mit der gespeicherten Startseite abgeglichen. Klasse umbenannt in `.z-follow-button`, der Zustand `.followed` heißt `--followed`.
- Weggelassen: Glocke (Benachrichtigung) und Menü, die zeit.de im gefolgten Zustand einblendet; ihr Markup lag nicht vor. Paket: Der Fokusrahmen bleibt sichtbar, obwohl zeit.de outline auch für den Rahmen nutzt.
