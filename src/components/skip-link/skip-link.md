---
status: draft
summary: Unsichtbarer Link „Zum Inhalt springen“ ganz oben auf der Seite. Er erscheint, sobald man mit der Tastatur auf ihn kommt, und springt am Menü vorbei zum Hauptinhalt.
a11y:
  - topic: Zweck
    text: Tastatur- und Screenreader-Nutzende überspringen damit Kopf und Menü (WCAG 2.4.1, Blöcke umgehen).
  - topic: Ziel
    text: href zeigt auf die id von main, bei der Page main. Fehlt das Ziel, springt der Link nirgendwohin.
  - topic: Sichtbarkeit
    text: Versteckt per clip-path, nicht per display none; so bleibt er erreichbar und erscheint mit dem Fokus.
---

## Steckbrief

### Andere Namen

Sprunglink, Zum Inhalt springen, Skiplink, Sprungmarke, `.skiplink` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Header](header): das Menü der Seite, das der Skip Link überspringt. [Page](page): stellt das Sprungziel (main mit id).

## Wann verwenden

- Auf jeder Seite einmal, als erstes Element vor dem [Header](header).

## Wann nicht

- Für Sprünge innerhalb eines Artikels, etwa zu den Kommentaren: dafür ein normaler Link.

## Entscheidungen und Verlauf

- 28.11.2026: aus `base.css` von zeit.de übernommen (`.skiplink`) und mit den gespeicherten Seiten abgeglichen. Klasse umbenannt in `.z-skip-link`.
- Paket: Die Fläche hat die Fokusfarbe als Token (focus-100) statt `#355bde`, die Schrift in background-0 statt Weiß: Im dunklen Modus ist focus-100 hellblau, Weiß darauf wäre zu schwach. Weggelassen: `id="top"`, das auf zeit.de als Ziel von „Nach oben“ dient; der [Footer](footer) braucht es nicht.
