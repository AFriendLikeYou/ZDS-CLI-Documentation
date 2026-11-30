---
status: draft
summary: "Kopf einer Serienseite — Titel linksbündig, Text, Erscheinungsweise, Folgen-Knopf, Bild rechts."
a11y:
  - topic: Überschrift
    text: "Der Titel ist die h1 der Seite. Den Seitenkopf dann mit logoHeading=false rendern."
  - topic: Folgen
    text: "Der Knopf sagt über aria-pressed, ob man der Serie folgt; die Beschriftung nennt die Art der Seite („Serie folgen“)."
---

## Steckbrief

Nach dem Stylesheet und einer gespeicherten Serienseite von zeit.de (30.11.2026). Die gespeicherte Seite zeigt nur Titel und Folgen-Knopf; Zeile über dem Titel, Text, Erscheinungsweise und Bild stehen im Stylesheet und sind hier Eigenschaften, die leer bleiben dürfen.

### Andere Namen

Serienkopf, Kopf der Serienseite, Centerpage-Kopf, Kopf mit Folgen, Rebrush-Kopf

### Nicht verwechseln mit

[Page Header](page-header): mittiger Kopf einer Übersicht ohne Folgen. [Author Header](author-header): Kopf einer Autorenseite. [Image Header](image-header): Kopf mit großem Bild, etwa für Schwerpunkte.

## Wann verwenden

- Oben auf einer Serienseite. Darunter die Beiträge als Standard-Teaser ohne Zwischenüberschriften (Rezept collection).

## Wann nicht

- Für Ressorts und Übersichten: [Page Header](page-header).
- Für Schwerpunkte mit Bild über die ganze Breite: [Image Header](image-header).

## Wording

Je Art der Seite, nach Figma „Center Pages“ (❖ CP-Elemente, Komponente Header). Live belegt ist die Serie.

| Art | Zeile über dem Titel | Knopf |
|---|---|---|
| Serie | Serie | Serie folgen |
| Kolumne | Kolumne | Kolumne folgen |
| Thema | Thema | Thema folgen |
| Ressort | Ressort | Ressort folgen |
| Podcast | Name der Reihe oder leer | Podcast folgen |
| Newsletter | Name der Reihe oder leer | Abonnieren |

- Autorenseiten nehmen den [Author Header](author-header); dort heißt der Knopf nur „Folgen“.
- Titel auf der gespeicherten Serienseite mit der Art davor: „Serie: Zu Besuch“. Steht die Art schon in der Zeile über dem Titel, nicht doppelt nennen.

## Noch nicht umgesetzt

- **Themen-Links im Kopf** („Schwerpunkte“, „Ähnliche Themen“, „Aktuelle Themen“ mit Topics): in Figma vorgesehen, im Stylesheet von zeit.de noch nicht.
- **Kolumne:** Zeile „Eine Kolumne von“ mit Bild und Name; entspricht der Autorenzeile unten.
- **Autorenzeile** (rundes Bild und Name): steht im Stylesheet, ihr Markup lag nicht vor.
- **Text kürzen** mit „weiterlesen“ wie im Author Header.

## Entscheidungen und Verlauf

- 30.11.2026: Angelegt nach centerpage-header-rebrush.css und der gespeicherten Serienseite. Auslöser: Im Abgleich mit Figma fehlte ein Kopf mit Folgen-Knopf und Zeile über dem Titel.
