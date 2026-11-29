---
status: draft
summary: Die Themen am Ende eines Artikels — eine umbrechende Reihe von Topics, die auf Themenseiten führen.
a11y:
  - topic: Rolle
    text: Ein <nav> mit Namen („Schlagwörter“), darin eine Liste. Versteckte Kommas lassen Screenreader die Schlagworte als Aufzählung lesen.
  - topic: Schlagworte
    text: Jedes ist ein Topic mit rel="tag"; Fokus und Kontrast kommen von dort.
---

## Steckbrief

### Andere Namen

Schlagwörter, Schlagwörter am Ende, Tags, Themen, Verschlagwortung, `.article-tags` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Topic](topic): das einzelne Schlagwort. [Breadcrumbs](breadcrumbs): der Pfad zur Seite.

## Wann verwenden

- Am Ende eines Artikels, nach dem Text: die Themen, zu denen der Artikel gehört, zuletzt „Aktuelle Themen“.

## Wann nicht

- Für ein einzelnes Schlagwort: dafür das [Topic](topic) allein.
- Für Filter über einer Liste: dafür [Filter Chips](filter-chips).

## Entscheidungen und Verlauf

- 28.11.2026: aus `content.css` von zeit.de übernommen (`.article-tags`) und mit der gespeicherten Artikelseite abgeglichen. Die Schlagworte sind dort schon `z-topic`; das Paket setzt die Reihe deshalb aus der [Topic](topic)-Komponente zusammen. Klassen umbenannt: `.article-tags__list` heißt hier `.z-article-tags__list`; die zusätzliche Klasse `.article-tags__link` an jedem Topic hat im CSS keine Regel und fehlt.
