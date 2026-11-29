---
status: draft
summary: Angaben zu einer Podcast-Serie in Abschnitten — Info, Links zum Abonnieren (Spotify, Apple Podcasts, Deezer, RSS), Erscheinungsrhythmus und Kontakt, getrennt durch feine Linien.
a11y:
  - topic: Struktur
    text: Jeder Abschnitt hat eine Überschrift; im Paket h3 unter der h2 des Podcast-Kopfs (zeit.de nutzt h4).
  - topic: Plattformen
    text: Links mit sichtbarem Namen; das Logo ist Schmuck (aria-hidden).
---

## Steckbrief

### Andere Namen

Podcast-Infos, Abonnieren, Podcast abonnieren, Plattformen, `.podcastmetadata` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Podcast Header](podcast-header): Kopf der Serie mit Name und Folgen-Knopf.

## Wann verwenden

- Auf der Übersichtsseite einer Podcast-Serie, unter den Folgen.

## Wann nicht

- Für eine einzelne Folge: Deren Angaben stehen im Kopf des Podcast-Artikels.

## Entscheidungen und Verlauf

- 28.11.2026: aus `podcastmetadata.css` von zeit.de übernommen und mit der gespeicherten Übersichtsseite von „Alles gesagt?“ abgeglichen. Klassen umbenannt: `.podcastmetadata__section` heißt hier `.z-podcast-metadata__section`.
- Abweichungen des Pakets: Logos aus dem Sprite (`podcast-spotify`, `podcast-itunes`, `podcast-deezer`, `podcast-subscribe`) statt eingebetteter SVG; Abschnittstitel als h3 statt h4. Weggelassen: der Seitenrahmen (setzt die Section).
