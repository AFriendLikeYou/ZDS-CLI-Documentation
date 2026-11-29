---
status: draft
summary: Zeile über den Suchtreffern — wie viele es sind und wonach sie sortiert werden, mit Umschalter zwischen Aktualität und Relevanz.
a11y:
  - topic: Rolle
    text: Die Trefferzahl ist eine Überschrift (h2). Die Sortierung ist ein <nav>, das die Beschriftung „Sortieren nach“ benennt (aria-labelledby).
  - topic: Gewählte Sortierung
    text: Unterstrichen und mit aria-current="true" (Ergänzung des Pakets).
  - topic: Schriftgröße
    text: Sortierung in 12 px, älter als die Typo-Regeln des ZDS; vor der Freigabe prüfen.
---

## Steckbrief

### Andere Namen

Trefferzahl, Trefferanzahl, Anzahl der Treffer, Suchergebnisse, Sortierung, Sortieren nach, `.search-counter` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Button Group](button-group): schaltet zwischen Ansichten derselben Seite um. Die Sortierung hier besteht aus Links, jede führt auf eine neue Trefferseite.

## Wann verwenden

- Direkt unter dem [Suchformular](search-form) und über den Treffern.

## Wann nicht

- Für mehr als zwei, drei Sortierungen.
- Ohne Suchbegriff, etwa auf einer Ressortseite.
- Für Häufigkeitslisten (Facetten) mit einer Trefferzahl je Eintrag, etwa Ressorts, Autor:innen oder Orte zum Eingrenzen: dafür gibt es noch keine Komponente.
- Für die Treffer selbst: [Teaser](teaser) mit layout list, wie in der Vorlage search.

## Entscheidungen und Verlauf

- 28.11.2026 (Audit, Entscheidung Sören): Die id-Eigenschaft heißt in allen Komponenten `id` (vorher ein eigener Name). Steht die Komponente zweimal auf einer Seite, braucht jede eine eigene `id`.
- 27.11.2026: aus `search.css` von zeit.de übernommen und mit der gespeicherten Suchseite abgeglichen. Klassen auf `z-` umbenannt.
- Paket: alte Farbvariablen durch Tokens ersetzt, Seitenrahmen weggelassen, Link-Reset und Hover ergänzt, `aria-current` an der gewählten Sortierung.
