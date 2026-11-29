---
status: draft
summary: Bild im Artikel, zwischen den Absätzen, mit Bildunterschrift und Copyright — in der Textspalte, breiter oder randlos, im Format 16:9, 3:2, 1:1 oder 3:4. Ohne Bildunterschrift liegt das Copyright als kleines Schild auf dem Bild.
a11y:
  - topic: Alternativtext
    text: Jedes Bild beschreibt, was es zeigt (alt). zeit.de setzt dort den Titel des Artikels; das sagt Screenreadern nichts.
  - topic: Bildunterschrift
    text: Eine figcaption, das Copyright als Text mit ©. Auch als Schild auf dem Bild bleibt es Text.
  - topic: Kontrast
    text: Das Copyright-Schild ist weiß (80 %) auf einer leicht abgedunkelten, unscharfen Fläche mit Schatten; auf sehr hellen Bildern den Kontrast prüfen.
---

## Steckbrief

### Andere Namen

Artikelbild, Bild im Artikel, Bild im Text, Bildunterschrift, Bildnachweis, Foto im Artikel, Inline-Bild, Abbildung, `.article__media` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Gallery Image](gallery-image): ein Bild der Bildergalerie im Karussell. [Article Header](article-header): das Aufmacherbild im Kopf des Artikels.

## Wann verwenden

- Für ein Bild zwischen den Absätzen eines [Article](article), etwa das erste Bild einer Podcast-Folge vor dem Text.
- Breiter als der Text (`width=wide` oder `large`) für Bilder, die wirken sollen; `rimless=true` auf dem Handy bis an die Kanten, auch zusammen mit `wide`.
- `small` oder `extraSmall` für Hochformate und Porträts, damit sie nicht den ganzen Bildschirm füllen.

## Wann nicht

- Für mehrere Bilder hintereinander: dafür ein [Carousel](carousel) mit `variant=gallery` und [Gallery Image](gallery-image).
- Für das Aufmacherbild über dem Text: dafür [Article Header](article-header) mit `image=true`.

## Entscheidungen und Verlauf

- 28.11.2026: aus `content.css` (.article__media, .figure__caption, .variant--…) und `base.css` (.u-apart) von zeit.de übernommen und mit dem Bild im gespeicherten Podcast-Artikel abgeglichen. Klassen umbenannt: `.article__media` heißt hier `.z-article-image`, `.figure__caption` heißt `.z-article-image__caption`.
- Format und Breite sind zweierlei: `format=wide` ist nur das Seitenverhältnis 16:9 (zeit.de `variant--wide`), die Breite kommt aus `width`. Das erste Bild im gespeicherten Podcast-Artikel ist 16:9, steht aber in der Textspalte (41,25 rem), weil ihm `article__item--wide` fehlt.
- Die Breite regelt der [Article](article) mit seinen Klassen (`z-article__item--wide`, `--large`, `--rimless`), wie auf zeit.de `.article__item`. Klein und Sehr klein (zeit.de `--small`, `--extra-small`) sind Rand links und rechts in der Textspalte.
- Paket: Das Bild füllt das Format mit `object-fit: cover`; zeit.de liefert es passend zugeschnitten aus. Weggelassen: Einblenden beim Scrollen (`data-animate`), Marginalie und die Formate für Handy und Desktop getrennt.
