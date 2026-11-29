---
status: draft
summary: Kopf der Übersichtsseite eines Podcasts — Name, Kicker, Beschreibung, Erscheinungsrhythmus, Cover und Knopf „Podcast folgen“ auf einer Fläche in der Farbe des Podcasts.
a11y:
  - topic: Überschrift
    text: Der Name ist eine h2 (auf zeit.de liegt die h1 im Seitenkopf); der Kicker steht davor als Text.
  - topic: Folgen
    text: Ein Button mit aria-pressed; gefolgt heißt er „Gefolgt“.
  - topic: Farbe
    text: Die Fläche zeigt die Podcast-Farbe nur zu 30 %, der Text bleibt in den Textfarben. Bei sehr dunklen Farben den Kontrast prüfen.
  - topic: Cover
    text: alt="" – der Name steht als Text daneben.
---

## Steckbrief

### Andere Namen

Podcast-Kopf, Serienkopf, Podcastheader, `.podcastheader` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Image Header](image-header): Bildkopf einer Übersichtsseite. [Audio Player](audio-player): spielt eine Folge ab.

## Wann verwenden

- Oben auf der Übersichtsseite einer Podcast-Serie, über der Liste der Folgen.

## Wann nicht

- Für eine einzelne Folge: Dort steht der Kopf des Podcast-Artikels mit Player.
- Für die Übersicht aller Podcasts: dafür [Image Header](image-header).

## Entscheidungen und Verlauf

- 28.11.2026: aus `podcastheader.css` von zeit.de übernommen und mit der gespeicherten Übersichtsseite von „Alles gesagt?“ abgeglichen. Klassen umbenannt: `.podcastheader__title` heißt hier `.z-podcast-header__title`. Die Farbe je Podcast (zeit.de `--podcastheader-background`, inline) heißt `--z-podcast-header-color` und kommt aus `color`.
- Der Folgen-Knopf ist der [Follow Button](follow-button) (zeit.de `.follow-button`), gefolgt mit Rahmen statt Fläche. Weggelassen: der versteckte Merken-Knopf, Seitenregeln, die Textlinks unter dem Kopf und die kleine Bildfassung.
