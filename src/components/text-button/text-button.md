---
status: ready
summary: Dezenter Button ohne Fläche für nachrangige Aktionen — mit Größen und Schriftstärke sowie einer Variante für dunkle Bildflächen.
a11y:
  - topic: Rolle
    text: Natives <button> — Rolle, Fokus und Tastatur kommen vom Element.
  - topic: Tastatur
    text: Tab erreicht ihn, Enter und Leertaste lösen aus.
  - topic: Fokus
    text: 2px-Outline in focus-100 bei :focus-visible (so in der Produktion).
  - topic: Kontrast
    text: "Text #444444 auf Weiß 9,74 : 1 (AAA); gesperrt #69696c auf Weiß 5,47 : 1 (AA)."
  - topic: Auf Bildern
    text: Weiß mit 60 % Deckkraft — nur auf ausreichend dunklen Bildflächen einsetzen.
  - topic: Zielgröße
    text: 34px hoch — unter der Empfehlung von 44px; auf Touch-Flächen Abstand einplanen.
---

## Steckbrief

### Andere Namen

Ghost Button, Tertiary Button, Textknopf

### Nicht verwechseln mit

[Button](button): mit Fläche, für die Hauptaktion. Link: führt zu einer anderen Seite.

## Wann verwenden

- Für nachrangige, dezente Aktionen neben einem Button: „Mehr anzeigen“, „Teilen“, „Merken“.
- In dichten Layouts wie Listen, Werkzeugleisten und Teasern.
- Auf Bildern in der Variante **On Image**.

## Wann nicht

- Für die wichtigste Aktion: dafür einen [Button](button) (Primary).
- Für reine Navigation: dafür einen Link.

## Häufige Fragen

**Welche Varianten gibt es in der Produktion noch?**
Zwei weitere Modifier: `--icon` für einen Button nur mit Icon (Innenabstand 4px, braucht `aria-label`) und `--unpadded`, der den Innenabstand per negativem Rand ausgleicht, damit der Button bündig mit Text steht. Beide brauchen ein Icon aus dem Icon-System (`z-icon`), das hier noch nicht dokumentiert ist.

**Wie sperre ich einen Text Button, der ein Link ist?**
`disabled` wirkt auf `<a>` nicht. Die Produktion kennt dafür `z-text-button--disabled` und `data-disabled="true"` — dazu `aria-disabled="true"` und `tabindex="-1"`, damit der Link auch für Tastatur und Screenreader gesperrt ist.

**Gibt es einen Lade-Zustand?**
Nein. Das Bestands-Modell nannte einen, aber weder Figma noch das Stylesheet von zeit.de kennen ihn.
