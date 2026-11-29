---
status: draft
summary: Seitenkopf einer Übersichtsseite mit Bild im Kinoformat über die ganze Breite und weißem Titel darauf — auf zeit.de etwa über der Newsletter-Seite. Ohne Bild eine zentrierte Überschrift.
a11y:
  - topic: Überschrift
    text: Kicker und Titel bilden die h1, getrennt durch einen versteckten Doppelpunkt.
  - topic: Kontrast
    text: Das Bild ist mit 30 % Schwarz abgedunkelt, damit der weiße Titel lesbar bleibt. Bei sehr hellen Bildern trotzdem prüfen.
  - topic: Bild
    text: Meist nur Stimmung, dann alt="". Zeigt es etwas, das im Titel fehlt, beschreiben.
---

## Steckbrief

### Andere Namen

Bildkopf, Seitenkopf mit Bild, Hero, Titelbild, `.header-image` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Article Header](article-header): Kopf eines Artikels mit Anriss, Autor und Aktionen. [Page Header](page-header): Kopf einer Übersichtsseite ohne Bild.

## Wann verwenden

- Oben auf einer Übersichtsseite mit eigenem Bild, etwa der Newsletter-Seite oder einer Themen- oder Serienseite.

## Wann nicht

- Für Artikel: dafür [Article Header](article-header) (auch mit Bildkopf).
- Ohne passendes Bild: dafür [Page Header](page-header).

## Entscheidungen und Verlauf

- 28.11.2026: aus `centerpage.css` von zeit.de übernommen (`.header-image`) und mit der gespeicherten Newsletter-Seite abgeglichen. Es ist ein eigener Block, nicht die Mechanik des Artikel-Bildkopfs. Klassen umbenannt: `.header-image__title` heißt hier `.z-image-header__title`; die Tiemann-Fassung (auf zeit.de über `.main--tiemann` an der Seite) ist hier ein Schalter.
- Ergänzt vom Paket: das Format 5:2 direkt am Bildrahmen (zeit.de über `.variant--desktop-cinema`), `margin: 0` an der figure, ein leerer Kicker nimmt keinen Platz ein.
