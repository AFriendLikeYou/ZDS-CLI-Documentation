---
status: draft
summary: Ein Bild der Bildergalerie mit Bildunterschrift und Copyright — die Folie im Karussell der Galerie, etwa im Podcast-Artikel.
a11y:
  - topic: Alternativtext
    text: Jedes Bild beschreibt, was es zeigt (alt). zeit.de setzt dort den Titel des Artikels für alle Bilder gleich; das sagt Screenreadern nichts.
  - topic: Bildunterschrift
    text: Eine figcaption, das Copyright als Text mit ©.
---

## Steckbrief

### Andere Namen

Galeriebild, Bildergalerie, Galerie, Bilderstrecke, Fotostrecke, `.gallery__media` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Article Header](article-header): das Aufmacherbild des Artikels mit eigener Bildunterschrift. [Teaser](teaser): Bild mit Link auf einen Artikel.

## Wann verwenden

- Als Folie im [Carousel](carousel), Variante Einzeln, für eine Bildergalerie im Artikel.

## Wann nicht

- Für ein einzelnes Bild im Text: dafür [Article Image](article-image).
- Für das Aufmacherbild: dafür [Article Header](article-header).

## Entscheidungen und Verlauf

- 28.11.2026: aus `zon-carousel.css` ([variant=gallery]) und `content.css` (.figure__caption) von zeit.de übernommen und mit der Galerie des gespeicherten Podcast-Artikels (33 Bilder) abgeglichen. Klassen umbenannt: `.gallery__media` heißt hier `.z-gallery-image`, `.figure__caption` heißt `.z-gallery-image__caption`.
- Paket: Die Regeln hängen nicht am Karussell (zeit.de: `zon-carousel[variant=gallery] .gallery__media`), damit das Bild auch allein richtig steht. Der Abstand an den Seiten der Bildunterschrift auf dem Handy kommt auf zeit.de von der randlosen Galerie (`.article__item--rimless`); hier gilt er immer.
- Zähler und Knöpfe der Galerie gehören zum [Carousel](carousel).
