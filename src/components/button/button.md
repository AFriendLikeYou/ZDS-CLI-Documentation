---
status: ready
summary: Löst eine Aktion aus. Default für nachrangige Aktionen, Primary für die Hauptaktion, Z+ als Premium-Akzent (ZEIT+).
a11y:
  - topic: Rolle
    text: "Natives <button>: Rolle, Fokus und Tastatur kommen vom Element."
  - topic: Tastatur
    text: Tab erreicht ihn, Enter und Leertaste lösen aus.
  - topic: Fokus
    text: 2px-Outline in focus-100 bei :focus-visible.
  - topic: Zielgröße
    text: 40px Höhe — unter der Empfehlung von 44px; auf Touch-Flächen Abstand einplanen.
---

## Steckbrief

### Andere Namen

Schaltfläche, Knopf, Call to Action, CTA, Absenden, Abschicken, Senden, Submit, Speichern, Bestellen

### Nicht verwechseln mit

[Text Button](text-button): ohne Fläche, für nachrangige Aktionen. Link: führt zu einer anderen Seite, statt etwas auszulösen.

## Wann verwenden

- Für die wichtigste Aktion in einem Kontext: **Primary**, je Abschnitt höchstens einmal. „Nächste Seite“ im Pager zählt nicht mit.
- Für klar auslösende Aktionen: Speichern, Senden, Bestätigen.
- **Z+** für Aktionen im Abo-Kontext (ZEIT+).

## Wann nicht

- Für reine Navigation oder einen Seitenwechsel: dafür einen Link.
- Mehrere gleichwertige Aktionen nebeneinander: Eine bleibt Primary, die übrigen werden Default oder [Text Button](text-button).

## Häufige Fragen

**Kann ich den Button als Link verwenden?**
Ja, `.z-button` sitzt genauso auf einem `<a href>`. Wer die Seite wechselt, braucht ein `<a>`, wer eine Aktion auslöst, ein `<button>`. `:disabled` greift auf einem Link nicht.

**Warum bricht ein langes Label nicht um?**
Das Pattern setzt `white-space: nowrap`. Ein umbrechendes Label liest sich als Fließtext; kurze Verb-Labels sind die Lösung.

**Wie mache ich ihn über die volle Breite?**
Mit `.z-button--fullwidth`. Die Breite kommt vom umgebenden Container; die Begrenzung gehört ins Layout.
