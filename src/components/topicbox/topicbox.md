---
status: draft
summary: „Mehr zum Thema“ im Artikel — verlinktes Thema mit Spitze und drei weitere Artikel mit Kicker und Titel, zwischen zwei feinen Linien.
a11y:
  - topic: Rolle
    text: Ein <aside> mit Namen (aria-label „Mehr zum Thema“ und das Thema). Das Thema ist eine h2, jeder Artikel ein <article> mit h3.
  - topic: Lesefolge
    text: Kicker und Titel stehen in einer Überschrift, getrennt durch einen versteckten Doppelpunkt.
  - topic: Spitze
    text: Nur Schmuck (aria-hidden); der Link heißt wie das Thema.
---

## Steckbrief

### Andere Namen

Mehr zum Thema, Themenbox, Weiterlesen, verwandte Artikel, `.topicbox` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Article Tags](article-tags): nur Schlagworte ohne Artikel. [Teaser](teaser): einzelner Artikelverweis mit Bild.

## Wann verwenden

- Im Text eines Artikels, zwischen zwei Absätzen: drei weitere Artikel zum selben Thema.

## Wann nicht

- Am Seitenende für viele Artikel („Weiterlesen“, weiterführende Artikel): dafür [Teaser](teaser) im Layout Liste.
- Für eine Reihe von Themen-Links auf einer Übersichtsseite: dafür die Vorlage Themenreihe (`zds template topic-row`) aus [Topic](topic).
- Ohne Themenseite zum Verlinken.

## Entscheidungen und Verlauf

- 28.11.2026: aus `content.css` von zeit.de übernommen und mit der gespeicherten Artikelseite abgeglichen. Klassen umbenannt: `.topicbox-item` heißt hier `.z-topicbox__item`, `.topicbox-item__title` heißt `.z-topicbox__item-title`.
- Weggelassen: Teaser in der Box, die ZEITmagazin-Fassung mit Logo und das Z+-Logo im Kicker. Ergänzt: Link-Reset, Abschalten der Übergänge bei „Bewegung reduzieren“.
