---
status: draft
summary: "Rahmen für einen Artikel wie auf zeit.de: Textspalte von höchstens 41,25rem, Fließtext in der Serifenschrift, Zwischenüberschriften, Links im Text; breitere Elemente in Inhaltsbreite, Seitenrahmen oder randlos."
a11y:
  - topic: Gliederung
    text: Ein <article> mit genau einer h1 im Kopf (dem Titel); Zwischenüberschriften im Text sind h2, darunter h3. So lässt sich der Text per Überschriften-Navigation überspringen.
  - topic: Links im Text
    text: Links sind unterstrichen (Linie unten) und nicht nur farbig, damit sie auch ohne Farbsehen erkennbar sind.
  - topic: Lesbarkeit
    text: Die Textspalte begrenzt die Zeilenlänge auf etwa 70 Zeichen; der Text bleibt bei 200 % Zoom ohne seitliches Scrollen lesbar.
---

## Steckbrief

### Andere Namen

Artikel, Artikeltext, Fließtext, Textspalte, Lesetext, Prose, `.article`, `.article__item`, `.paragraph` (Klassen auf zeit.de)

### Nicht verwechseln mit

[Section](section): ein Abschnitt einer Übersichtsseite mit Überschrift und Linie. [Page](page): der Rahmen der ganzen Seite, in dem der Artikel steht.

## Wann verwenden

- Für jeden Lesetext: Artikel, Podcast-Text, längere Erklärseiten.
- Für Elemente im Text, die breiter sein dürfen: mit z-article__item--wide (Inhaltsbreite), --large (Seitenrahmen) oder --rimless (auf dem Handy bis an den Rand).

## Wann nicht

- Für Übersichtsseiten mit Teasern: dafür [Section](section).
- Für kurze Texte in Formularen oder Einstellungen: Die Serifenschrift gehört nur zum Lesetext.

## Im Code einbinden

- Der Artikel steht in `main` der [Page](page), ohne Section drumherum.
- Absätze (p), Zwischenüberschriften (h2) und Listen (ul, ol) direkt in .z-article__body, ohne eigene Klassen: Schrift, Spalte und Abstände kommen von hier.
- Keine Hülle (div, Stack) um Textteile; sonst gelten die Textstile nicht.
- Bausteine im Text (Box, Newsletter-Anmeldung) stehen ebenfalls direkt darin und bekommen die Textspalte.

## Entscheidungen und Verlauf

- 28.11.2026: nach der gespeicherten Artikelseite und content.css von zeit.de übernommen. Auf zeit.de trägt jedes Element die Klasse .article__item; hier gilt die Spalte für alle Kinder von .z-article__body, damit schlichtes Markup genügt. Die Schrift FranziskaWebPro liegt dem Paket nicht bei; ohne sie zeigt der Browser Georgia (wie im zeit.de-Stapel).
