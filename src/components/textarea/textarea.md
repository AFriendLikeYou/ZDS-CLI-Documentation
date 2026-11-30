---
status: draft
summary: "Mehrzeiliges Feld für längeren Text (Entwurf ohne Figma) — vor dem Livegang in Figma bauen, Aufbau wie Input."
a11y:
  - topic: Beschriftung
    text: "Ein sichtbares <label for>, verbunden über die id. Der Platzhalter ersetzt sie nicht."
  - topic: Hinweis und Fehler
    text: "Beide hängen per aria-describedby am Feld; im Fehlerfall aria-invalid=\"true\" und der Fehler als Text."
  - topic: Größe
    text: "Die Höhe kommt aus rows; das Feld lässt sich nach unten ziehen, damit man längeren Text überblickt."
---

## Steckbrief

> **Entwurf ohne Figma-Vorlage.** Entstanden aus den Agenten-Tests vom 29.11.2026. Vor dem Livegang in Figma bauen (nach Input 477:3021, mehrzeilig) und vom Team freigeben lassen. `zds check` meldet jeden Einsatz (`zds/proposal`).
>
> Abgleich 30.11.2026: zeit.de hat ein mehrzeiliges Feld, die Rückmeldung zur Zusammenfassung im Artikel (`.summy__feedback-textarea`). Fläche, Rahmen (1 px, border-100), Radius 4 px und Schrift 16 px stimmen mit diesem Entwurf überein; der Innenabstand von 12 px ist von dort übernommen. Beschriftung, Hinweis und Fehler zeigt zeit.de dort nicht; sie folgen dem Input.

### Andere Namen

Mehrzeiliges Feld, Textfeld mehrzeilig, Textarea, Nachricht, Brieftext, Kommentarfeld, Freitext

### Nicht verwechseln mit

[Input](input): eine Zeile für kurzen Text.

## Wann verwenden

- Für Text über mehrere Sätze: Leserbrief, Nachricht, Begründung, Kommentar.

## Wann nicht

- Für Name, Ort, E-Mail oder andere kurze Angaben: [Input](input).

## Entscheidungen und Verlauf

- 29.11.2026: Als Entwurf angelegt (Entscheidung Sören: neue Bausteine aus den Agenten-Tests als Entwurf, klar gekennzeichnet, mit Erinnerung an Figma). In den Runden 21 und 22 setzten Agenten dreimal eine Lücke „mehrzeiliges Feld“. Rahmen und Schrift wie Input.
