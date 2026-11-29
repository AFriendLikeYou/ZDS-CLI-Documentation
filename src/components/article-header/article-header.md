---
status: draft
summary: Kopf eines Artikels — Kicker und Titel als h1, Anriss, Autorenzeile, Datum und eine Leiste mit Vorlesen, Kommentaren, Verschenken, Zusammenfassen und Merken; als Bildkopf mit großem Bild darüber.
a11y:
  - topic: Aufklappen
    text: Zusammenfassen und der Info-Knopf am Datum sind Buttons mit aria-controls und aria-expanded; der Kasten ist eine region mit aria-hidden, das Kreuz darin schließt ihn und gibt den Fokus zurück.
  - topic: Überschrift
    text: Kicker und Titel bilden zusammen die h1 der Seite, getrennt durch einen versteckten Doppelpunkt.
  - topic: Datum
    text: Ein <time> mit datetime.
  - topic: Aktionen
    text: Audio Player zum Vorlesen, dann Text Buttons; nur mit Icon tragen sie ein aria-label („Verschenken“, „Zusammenfassen“), die Kommentarzahl hat ein verstecktes „Kommentare“.
  - topic: Bilder
    text: Das Aufmacherbild braucht einen Alternativtext, der sagt, was zu sehen ist; Bildunterschrift und Nachweis stehen darunter als Text.
---

## Steckbrief

### Andere Namen

Artikelkopf, Kopf, Headline, Bildkopf, `.article-header`, `.article-heading`, `.header-fullwidth` (Klassen auf zeit.de)

### Nicht verwechseln mit

[Header](header): der Seitenkopf mit Logo und Menü über allem. [Page Header](page-header): der Kopf einer Übersichtsseite.

## Wann verwenden

- Einmal oben in jedem Artikel, unter dem [Header](header).
- Den Bildkopf (`layout=fullwidth`) für Artikel mit starkem Bild, wie auf zeit.de bei großen Geschichten; dann den [Header](header) mit `transparent=true` darüber.
- Für Podcast-Folgen `layout=podcast`: oben der [Podcast Player](podcast-player), darunter Anriss, Autorzeile und Serie.

## Wann nicht

- Auf Übersichtsseiten: dafür [Page Header](page-header).

## Entscheidungen und Verlauf

- 28.11.2026 (Audit, Entscheidung Sören): Die id-Eigenschaft heißt in allen Komponenten `id` und ist neu; die inneren ids entstehen daraus. Steht die Komponente zweimal auf einer Seite, braucht jede eine eigene `id`.
- 28.11.2026 (aufklappbare Kästen): „Zusammenfassen“ öffnet die KI-Zusammenfassung (`summaryText`, zeit.de summy) in einer [Box](box); mit `updated` steht „Aktualisiert am“ vor dem Datum und ein Info-Knopf öffnet „Veröffentlicht am …“ (`published`, zeit.de `.metadata__info-button`). Beides klappt `article-header.js` über `aria-controls`, `aria-expanded` und `aria-hidden` auf, wie `.js-showable` auf zeit.de. Weggelassen: die Bewertung der Zusammenfassung (Daumen, Freitext) und das verschlüsselte Datum.
- 28.11.2026 (Podcast-Folge): Layout `podcast` nach dem gespeicherten Podcast-Artikel (`.article-header--podcast`). Oben der [Podcast Player](podcast-player) in einer randlosen Hülle (zeit.de `.u-rimless`); Kicker und Titel des Kopfs gehen in den Player, er trägt die h1. Darunter Anriss, Autorzeile, „Aus der Serie“ vor dem Datum (`series`, `seriesHref`) und Aktionen ohne Vorlesen und Verschenken. Weggelassen: der Info-Knopf zum Veröffentlichungsdatum und eine zweite Autorenangabe.
- 28.11.2026: aus `content.css` und `alternative.css` von zeit.de übernommen und mit der gespeicherten Artikelseite (Bildkopf) abgeglichen. Alles in einem Block: `.article-heading__title` heißt hier `.z-article-header__title`, `.summary` heißt `.z-article-header__summary`, `.header-fullwidth__header` heißt `.z-article-header__hero`, `.figure__caption` heißt `.z-article-header__caption`. Die Textspalte (`.article__item`) bringt der Kopf selbst mit (`.z-article-header__item`).
- Weggelassen: das Verschenken-Menü (Popover mit Link), die KI-Zusammenfassung (aufklappender Kasten), Serien- und Quellenangaben, Autorenbild, Druck.
- Vorlesen ist seit 28.11.2026 (abends) der [Audio Player](audio-player) des Pakets, wie auf zeit.de (vorher ein Text Button „10 Min.“ als Platzhalter). Die Knöpfe stehen da; ihr Verhalten muss die Seite liefern.
- „Zusammenfassen“ ohne Icon und auch auf dem Handy mit Beschriftung: Das Icon von zeit.de ist ein eigenes und fehlt im Icon-Paket.
- Im Bildkopf steht wie im Original der ganze Kopf zentriert: Kicker, Titel, Anriss, Autorenzeile, Datum und Aktionen liegen alle in `.header-fullwidth` (zuerst falsch gelesen und linksbündig gebaut, nach Messung mit evals/zeitde-abgleich.mjs korrigiert).
- Zum Bildkopf gehört der durchsichtige Seitenkopf: [Header](header) mit `transparent=true` liegt über dem Bild, mit weißer Schrift.
- Ergänzt vom Paket: Aufmacherbild im Layout Standard (`image`). Seine Lage unter den Aktionen ist angenommen, die gespeicherte Seite hatte einen Bildkopf. Alte Farbvariablen im Bildkopf durch Tokens ersetzt.
