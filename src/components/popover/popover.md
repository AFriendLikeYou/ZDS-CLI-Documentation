---
status: draft
summary: Kleines Menü an einem Text Button — auf zeit.de „Podcast abonnieren“ (Spotify, Apple Podcasts, Deezer, RSS) und „Teilen“ (Facebook, X, WhatsApp, E-Mail …). Auf dem Handy ein Blatt von unten, ab 48em eine Sprechblase über dem Auslöser.
a11y:
  - topic: Auslöser
    text: Ein Button mit aria-haspopup="dialog" und aria-expanded; popover.js hält aria-expanded aktuell.
  - topic: Dialog
    text: Ein <dialog> mit aria-label. Auf dem Handy modal (showModal) mit abgedunkeltem Hintergrund, ab 48em nicht modal (show).
  - topic: Tastatur
    text: Beim Öffnen geht der Fokus auf den ersten Eintrag. Escape schließt, der Fokus kehrt an den Auslöser zurück.
  - topic: Icons
    text: Die Icons der Einträge sind schmückend (aria-hidden), der Text nennt den Dienst.
---

## Steckbrief

### Andere Namen

Podcast abonnieren, Feed-Menü, Teilen, Teilen-Menü, Share, Social Sharing, Ausklappmenü, `.popover` und `.js-show-podcast-feed` (Klassen auf zeit.de)

### Nicht verwechseln mit

[Modal](modal): ein Dialog für Entscheidungen mitten im Bildschirm. [Header](header): Menü der ganzen Seite.

## Wann verwenden

- Wenn ein Knopf zu wenigen Zielen führt, die zusammengehören, etwa die Dienste, bei denen man einen Podcast abonnieren kann.
- Im Podcast-Player, am Podcast Header und an Podcast-Teasern (`menu=podcastFeed`).
- In den Aktionen eines Artikels zum Teilen (`menu=share`), mit der Adresse des Artikels in `shareUrl`.

## Wann nicht

- Für eine Entscheidung oder ein Formular: dafür [Modal](modal).
- Für ein einzelnes Ziel: ein [Text Button](text-button) als Link genügt.

## Häufige Fragen

### Warum ein Dialog und kein natives popover-Attribut?

zeit.de nutzt `<dialog>`: Auf dem Handy braucht das Blatt einen abgedunkelten Hintergrund und hält den Fokus fest, das kann nur der modale Dialog.

## Entscheidungen und Verlauf

- 28.11.2026: Teilen ergänzt (`menu=share`, zeit.de `.popover.js-sharing-menu` im Artikel). Es ist dasselbe Popover mit anderem Icon und anderen Zielen; Texte des Auslösers und der Überschrift folgen dem Menü, wenn `label` und `title` leer sind. Figma (❖ ZDS, Sheets & Dropdowns: Social Services, Podcast App List) zeigt dieselben Listen; dort steht im Dropdown die Überschrift auch auf dem Desktop, zeit.de zeigt sie nur auf dem Handy.
- 28.11.2026: aus `base.css` von zeit.de übernommen und mit den gespeicherten Podcast-Seiten abgeglichen. Klassen umbenannt (`.popover__link` heißt hier `.z-popover__link`). Das Skript von zeit.de lag nicht vor; `popover.js` folgt dem Markup.
- Paket: ab 48em `right`, `margin` und `padding` des Dialogs zurückgesetzt, sonst zentriert ihn der Browser. Weggelassen: `outline: none` am Eintrag mit autofocus (der Fokus bleibt sichtbar) und die Fassung mit Text (`.popover__content`, Merkliste für Gäste) fehlt noch.
- Für den RSS-Feed gibt es im Sprite kein Icon; dort steht `link`.
