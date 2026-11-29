---
status: draft
summary: Kopf einer Podcast-Folge — Serie, Titel, großer Abspielknopf und Cover auf einer Fläche in der Farbe des Podcasts, darunter Abonnieren und Alle Folgen.
a11y:
  - topic: Überschrift
    text: Kicker und Titel bilden eine Überschrift, im Podcast-Artikel die h1. Ein versteckter Doppelpunkt trennt sie für Screenreader.
  - topic: Abspielen
    text: Der Audio Player (size=large) ist ein Button mit Namen „Folge abspielen“; die Dauer steht sichtbar daneben.
  - topic: Abonnieren
    text: Ein Popover mit aria-haspopup="dialog" und aria-expanded; Escape schließt es.
  - topic: Farbe
    text: Die Fläche zeigt die Podcast-Farbe nur zu 40 %, der Text bleibt in den Textfarben. Bei sehr dunklen Farben den Kontrast prüfen.
  - topic: Cover
    text: alt="" – die Serie steht als Text im Kicker.
---

## Steckbrief

### Andere Namen

Podcast-Kopf der Folge, Folgen-Player, `.podcast-player` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Audio Player](audio-player): der Abspielknopf allein, auf Teasern und im Artikelkopf. [Podcast Header](podcast-header): Kopf der Übersichtsseite einer Serie, ohne Abspielen.

## Wann verwenden

- Oben im Artikel einer Podcast-Folge, an Stelle des Artikelkopfs.

## Wann nicht

- Auf der Übersichtsseite der Serie: dafür [Podcast Header](podcast-header).
- In einer Liste von Folgen: dafür [Teaser](teaser) mit layout=list und audio=true.

## Entscheidungen und Verlauf

- 28.11.2026: aus `podcast-player.css` von zeit.de übernommen und mit dem gespeicherten Podcast-Artikel („Alles gesagt?“) abgeglichen. Klassen umbenannt: `.podcast-player__title` heißt hier `.z-podcast-player__title`. Die Farbe kommt als Hexwert aus `color` (zeit.de: RGB-Tripel `--podcast-player-background--rgb`) und wird mit color-mix gemischt, wie im [Podcast Header](podcast-header).
- Abspielen ist der [Audio Player](audio-player) in Größe large, Abonnieren das [Popover](popover). Die Schrift setzt der Player nicht selbst, sie kommt von der Seite.
- Die Maße im Artikelkopf (zeit.de `content.css`, `.article-header--podcast .podcast-player`) gelten mit `articleHeader=true`, der Vorgabe. Ohne den Schalter bleiben die Grundwerte aus `podcast-player.css` (Cover 180/160 px, Titel 30/32 px).
- Paket: `box-sizing: border-box` am Cover-Bild, damit sein Innenabstand im Quadrat bleibt.
