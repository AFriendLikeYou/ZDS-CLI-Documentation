---
status: ready
summary: Icons aus @zeitonline/icons, eingebunden wie auf zeit.de — als Symbol aus einem Sprite, Linien-Icons in der Textfarbe.
a11y:
  - topic: Schmückend
    text: Neben einem Text (z. B. im Text Button) ist das Icon Beiwerk — aria-hidden="true".
  - topic: Allein stehend
    text: Trägt das Icon die Bedeutung allein, bekommt es role="img" und ein aria-label.
  - topic: Farbe
    text: Linien-Icons folgen der Textfarbe und damit Hell/Dunkel; manche Icons sind fest schwarz oder weiß gezeichnet.
---

## Steckbrief

### Andere Namen

Symbol, Piktogramm

## Wann verwenden

- Neben einer Beschriftung, um eine Aktion schneller erkennbar zu machen (Merken, Teilen, Kommentar).
- Allein nur dort, wo das Symbol eindeutig ist — und dann mit `aria-label`.

## Wann nicht

- Als einziger Hinweis auf eine Funktion, deren Symbol nicht allgemein verständlich ist: die Beschriftung sichtbar daneben schreiben, etwa im [Text Button](text-button); ein `aria-label` allein genügt nicht.
- Bei den Bezahlarten: nicht umfärben, die Icons bleiben in den Farben der Anbieter, denn es sind deren Logos.

## Häufige Fragen

**Wie kommt das Icon auf die Seite?**
zeit.de bindet ein verstecktes Sprite ein — ein SVG mit allen Symbolen (`<symbol id="svg-bookmark">`) — und verweist darauf mit `<use href="#svg-bookmark">`. Das Paket liefert dieses Sprite als `dist/icons-sprite.svg`, dazu jedes Icon als Einzeldatei.

**Welche Größe hat ein Icon?**
`.z-icon` setzt 18 × 18 Pixel. Die Kern-Icons gibt es zusätzlich in 14, 20 und 24 Pixel als Dateien; die Übersicht zeigt alle.
