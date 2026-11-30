---
status: draft
summary: Zwei bis vier Knöpfe auf einer getönten Leiste, von denen genau einer gewählt ist — zum Umschalten zwischen Ansichten derselben Liste.
a11y:
  - topic: Rolle
    text: Eine Liste von Buttons mit aria-pressed. Der gewählte trägt aria-pressed="true".
  - topic: Fokus
    text: zeit.de zeigt den Fokus nur als dunklere Fläche wie im Hover. Ein deutlicher Fokusrahmen fehlt; vor der Freigabe prüfen.
  - topic: Kontrast
    text: Nicht gewählte Teile in text-55 auf background-10. Noch nicht nachgemessen.
---

## Steckbrief

### Andere Namen

Segmented Control, Umschalter, Ansichtswahl, `.buttongroup` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Button](button): löst eine einzelne Aktion aus. [Toggle](toggle): schaltet eine Einstellung an oder aus.

## Wann verwenden

- Als Links (`element=link`), um zwischen zwei, drei verwandten Seiten zu wechseln, etwa „Alle Schlagzeilen“ und „Die wichtigsten Nachrichten“.
- Um zwischen zwei bis vier gleichrangigen Möglichkeiten umzuschalten, von denen genau eine gilt — auf zeit.de das Erscheinungsbild „Automatisch“, „Hell“, „Dunkel“ im Menü.
- Wenn alle Möglichkeiten gleichzeitig sichtbar sein sollen und genau eine gilt.

## Wann nicht

- Für mehr als vier Möglichkeiten oder lange Wörter: Die Leiste bricht nicht um, sie scrollt.
- Für Aktionen wie „Speichern“: dafür den [Button](button).
- Zum Filtern einer Liste oder eines Rasters nach Kategorien („Alle / Wortspiele / Quiz“): dafür die [Filter Chips](filter-chips).
- Für eine Auswahl in einem Formular, die erst mit dem Absenden gilt.

## Entscheidungen und Verlauf

- 28.11.2026 (abends): Link-Fassung (`element=link`) nach der gespeicherten Schlagzeilen-Seite: „Alle Schlagzeilen“ als aktueller Teil (span) und „Die wichtigsten Nachrichten“ als Link. Das Paket ergänzt `aria-current="page"` und ein `<nav>` mit Namen um die Liste.

- 27.11.2026: aus dem zeit.de-CSS übernommen (`base.css`). Klassen auf `z-` und BEM umbenannt: `.buttongroup-item` heißt hier `.z-button-group__item`, `.buttongroup-button` heißt `.z-button-group__button`.
- Markup mit gespeicherten Seiten abgeglichen: Auf zeit.de steht die Button Group einmal, als Umschalter „Erscheinungsbild“ im Menü (`<ul class="buttongroup">`, Buttons mit `value`). Darüber steht dort ein Absatz `.buttongroup-title`, der nur im Menü gestaltet ist und deshalb nicht zur Komponente gehört.
- Die Klasse `--active` setzt auf zeit.de ein Skript. `aria-pressed` und `type="button"` ergänzt das Paket.
- Das CSS kennt auch `<a>` als Knopf. Wechselt jeder Teil auf eine eigene Seite, sind Links mit `aria-current="page"` richtig.
