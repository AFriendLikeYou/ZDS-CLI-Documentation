---
status: draft
summary: Kleine Markierung auf Teasern und Bildern, zum Beispiel „Podcast“ oder ein Icon. Sie sagt, was etwas ist, und lässt sich nicht anklicken.
a11y:
  - topic: Rolle
    text: Reiner Text in einem <span>. Kein Link, kein Button, keine eigene Rolle.
  - topic: Icon-Tag
    text: Das Icon ist nur Schmuck (aria-hidden). Der Name steckt im versteckten Text daneben, den Screenreader vorlesen.
  - topic: Kontrast
    text: Noch nicht nachgemessen. Vor der Freigabe prüfen, besonders die durchscheinende Variante auf hellen Bildern.
---

## Steckbrief

### Andere Namen

Label, Badge, Marke, Markierung, Kategorie-Markierung, Kennzeichnung

### Nicht verwechseln mit

[Topic](topic): führt zu einer Themenseite; ein Tag lässt sich nicht anklicken.

## Wann verwenden

- Um etwas kurz zu benennen: „Podcast“, „Neu“, „Plus“.
- Auf einem Bild die durchscheinende Variante, damit das Wort lesbar bleibt.
- Das Icon-Tag, wenn der Platz knapp ist und das Icon allein verstanden wird.

## Wann nicht

- Für ein Schlagwort, das zu einer Themenseite führt: dafür das [Topic](topic).
- Für mehrere Themen am Ende eines Artikels: dafür [Article Tags](article-tags).
- Für etwas, das man anklicken soll: dafür einen Link oder [Button](button).
- Für ganze Sätze oder lange Wörter: Der Text gehört in den Teaser selbst; ein Tag hat ein, höchstens zwei kurze Wörter.

## Häufige Fragen

**Darf ich ein Tag anklickbar machen?**
Nein. Ein Tag ist nur eine Markierung. Soll es zu einer Seite führen, ist es ein Topic.

**Braucht das Icon-Tag einen Text?**
Ja. Sehende sehen nur das Icon. Blinde Leserinnen und Leser hören den Text. Er steht im Markup, ist aber unsichtbar.

**Welche Variante nehme ich?**
Standard auf ruhigen, hellen Flächen. Durchscheinend auf Bildern.

## Entscheidungen und Verlauf

- 25.11.2026: nach Figma gebaut (Tag 643:673). Das zeit.de-CSS lag nicht vor, ein Abgleich mit zeit.de fehlt noch.
- Übernommen aus Figma: Höhe 30 px, Innenabstand 12 px seitlich, Schrift 14 px, volle Rundung. Standard: Fläche background-10, Text text-55. Durchscheinend: Fläche general-black-60, Text general-white-80. Icon-Tag: Kreis 30 px, Icon 14 px.
- Das Icon in Figma ist nur ein Platzhalter. Im Beispiel steht das Icon „audio“.
- Offen: Es gibt kein Radius-Token für eine volle Rundung, deshalb steht im CSS 9999px. Kontrast, Dark-Modus der durchscheinenden Variante und Zeilenumbruch sind nicht geprüft.
