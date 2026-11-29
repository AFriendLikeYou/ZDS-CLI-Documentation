---
status: draft
summary: Abspielknopf mit Dauer für vorgelesene Artikel und Podcast-Folgen; beim Abspielen Fortschritt, Restzeit und Geschwindigkeit — auf Teasern, im Artikelkopf und im Podcast-Player.
a11y:
  - topic: Knopf
    text: Ein <button> mit Namen (aria-label, besser mit Inhalt „Artikel vorlesen“); das Icon ist Schmuck, die Dauer steht sichtbar daneben.
  - topic: Bedienung
    text: Der Knopf heißt beim Abspielen „Pausieren“, sonst „Wiedergabe“. Der Fortschritt ist ein Schieberegler (role slider) mit Wert und Zeit als Text („1:07 von 3:12“); Pfeiltasten springen 10 Sekunden, Bild auf und ab 60, Pos1 und Ende an Anfang und Schluss.
  - topic: Ohne Skript
    text: Das <audio> steht im Markup, ist aber ausgeblendet; ohne Skript bleibt nur der Knopf ohne Wirkung. Der Text im <audio> nennt die Datei für alte Browser.
  - topic: Bewegung
    text: Die Breite ändert sich beim Start weich (0,2 s); bei „Bewegung reduzieren“ ohne Übergang.
---

## Steckbrief

### Andere Namen

Audioplayer, Vorlesen, Anhören, Podcast abspielen, Hörfassung, `.audio-player`, `.z-audio-button` (Klassen auf zeit.de)

### Nicht verwechseln mit

[Text Button](text-button): leise Aktion ohne Abspielen. Der große Player einer Podcast-Folge ist eine eigene Komponente (Podcast Player).

## Wann verwenden

- In den Aktionen eines [Teasers](teaser) oder des [Artikelkopfs](article-header), wenn es eine Hörfassung gibt: normal mit Dauer, als Vorlesen am Teaser kompakt (`size=condensed`).
- Im Podcast-Player groß (`size=large`).

## Wann nicht

- Für Videos: dafür gibt es noch keine Komponente.
- Für mehrere Folgen in einer Liste mit eigener Steuerung: jede Folge bekommt ihren eigenen Player im Teaser.

## Entscheidungen und Verlauf

- 28.11.2026 (Audit): Der Fortschritt ist ein vollständiger Schieberegler: Pfeiltasten 10 s, Bild auf/ab 60 s, Pos1 und Ende, dazu `aria-valuetext` („1:07 von 3:12“) statt nur Prozent. Der Geschwindigkeitsknopf heißt „Geschwindigkeit 1×“, damit der Name den sichtbaren Text enthält (WCAG 2.5.3).
- 28.11.2026: aus `audioplayer.css` und `.z-audio-button` (base.css) von zeit.de übernommen. Ruhezustand mit gespeicherten Seiten abgeglichen (auf Teasern: normal und kompakt, im Artikel: Vorlesen, im Podcast-Artikel: groß). Klassen umbenannt: `.audio-player` heißt hier `.z-audio-player`; `.z-audio-button` heißt auf zeit.de schon so.
- Abgeleitet, nicht nachgemessen: das Markup beim Abspielen (Knopf mit drei Icons, Fortschritt, Restzeit, Geschwindigkeit) und das Skript (`audio-player.js`). Beides folgt den Klassen und Zuständen (`data-state`) des CSS.
- Weggelassen: die Freebie-Regel, Regeln für zentrierte Teaser. Ergänzt: Übergänge aus bei „Bewegung reduzieren“, `role="slider"` mit Wert am Fortschritt.
