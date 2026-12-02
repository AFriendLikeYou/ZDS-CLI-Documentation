---
status: ready
summary: "Aufklapper für sekundäre Inhalte: Die Überschrift bleibt sichtbar, der Inhalt erscheint auf Wunsch."
a11y:
  - topic: Rolle
    text: Natives <button> in einem <h2>; per Überschriften-Navigation erreichbar.
  - topic: Tastatur
    text: Tab erreicht den Auslöser, Enter und Leertaste schalten um.
  - topic: Verknüpfung
    text: aria-expanded am Auslöser, aria-controls zeigt auf die Inhaltsfläche.
  - topic: Ohne JavaScript
    text: 'Bleibt zu. Ausweg: is-active + aria-expanded="true" serverseitig rendern.'
  - topic: Seiten-Suche
    text: "Strg+F findet zugeklappte Inhalte nicht (visibility: hidden)."
  - topic: Bewegung
    text: prefers-reduced-motion schaltet die Übergänge ab.
---

## Steckbrief

### Andere Namen

Aufklapper, Akkordeon, Ausklappbereich, Disclosure

### Nicht verwechseln mit

Tabs: wechseln zwischen gleichrangigen Ansichten; dafür gibt es noch keine Komponente.
Wrappable (`wrappable`, über `text-block` mit `collapsible=true`): zeigt den Anfang eines Textes und versteckt nur den Rest („Mehr anzeigen“), etwa für Kernpunkte oder eine Zusammenfassung oben im Artikel.

## Wann verwenden

- Lange Listen gleichartiger Abschnitte kürzen: FAQ, Hilfe, Rechtliches.
- Sekundäre Details neben einer Hauptaussage unterbringen.

## Wann nicht

- Für primäre Inhalte einer Seite: die stehen offen.
- Für Navigation zwischen gleichrangigen Ansichten: dafür Tabs.
- Für eine Zusammenfassung oder Kernpunkte, deren Anfang sichtbar bleiben soll (etwa „Das Wichtigste in Kürze“ über einem Liveblog): dafür den Text Block mit `collapsible=true` (Wrappable).

## Häufige Fragen

**Schließen sich mehrere Aufklapper gegenseitig?**
Nein. Jeder schaltet für sich. Der Figma-Entwurf beschreibt das Gegenteil; was die Produktion tut, ist noch nicht nachgemessen.

**Wie lange dauert die Bewegung?**
200 ms, ease-out, an der Produktion gemessen. Der Figma-Entwurf nennt 300 ms. Bei `prefers-reduced-motion` entfällt der Übergang.

**Funktioniert er ohne JavaScript?**
Nein, ohne Skript bleibt er zu. Wer den Inhalt ohne JavaScript erreichbar braucht, rendert `is-active` samt `aria-expanded="true"` mit.
