---
status: draft
summary: "Mengenwahl: eine Zahl mit je einem Knopf zum Verringern und Erhöhen, etwa für die Anzahl von Exemplaren."
a11y:
  - topic: Gruppe
    text: 'Zahl und Knöpfe sitzen in einer Gruppe (role="group") mit Beschriftung, etwa „Anzahl Exemplare“. So weiß ein Screenreader, was gezählt wird.'
  - topic: Knöpfe
    text: 'Die Knöpfe zeigen nur Plus und Minus. Sie heißen für Screenreader „Weniger“ und „Mehr“ (aria-label); die Zeichen selbst sind aria-hidden.'
  - topic: Zahl
    text: "Die Zahl ist ein echtes Zahlenfeld. Man kann sie tippen, und mit den Pfeiltasten hoch und runter zählen."
  - topic: Fokus
    text: "Knöpfe und Zahl zeigen bei Tastaturbedienung einen 2px-Rahmen in focus-100."
  - topic: Zielgröße
    text: "Die Knöpfe sind 26 × 26 px groß, damit über dem Minimum von 24 px, aber unter der Empfehlung von 44 px. Auf Touch-Flächen Abstand einplanen."
---

## Steckbrief

### Andere Namen

Mengenwahl, Zähler, Plus-Minus-Feld, Number Stepper

### Nicht verwechseln mit

Schrittanzeige („Schritt 2 von 4“): zeigt Fortschritt; dafür gibt es noch keine Komponente. [Input](input): für große Zahlen oder genaue Werte.

## Wann verwenden

- Wenn jemand eine kleine Menge wählt, zum Beispiel wie viele Exemplare oder Tickets.
- Wenn die Zahl nur wenige Schritte von der Startzahl entfernt liegt.

## Wann nicht

- Für große Zahlen oder genaue Werte wie Jahreszahlen: dafür ein normales [Input](input).
- Für eine Auswahl zwischen festen Möglichkeiten: dafür Auswahlfelder oder [Toggle](toggle).
- Für Fortschritt in einer Strecke („Schritt 2 von 4“): das ist eine Schrittanzeige, kein Stepper.

## Häufige Fragen

**Wer zählt hoch und runter?**
Die Seite. Das Paket liefert nur das Markup und das Aussehen. Beim Klick auf „Mehr“ erhöht die Seite den Wert des Zahlenfelds, bei „Weniger“ verringert sie ihn. Dabei beachtet sie die Grenzen `min` und `max` und sperrt den Knopf (`disabled`), wenn die Grenze erreicht ist. Ein Skript im Paket gibt es nicht, weil die Seite meist ohnehin rechnen oder speichern muss.

**Kann man die Zahl auch tippen?**
Ja. Das Feld ist ein normales Zahlenfeld. Die kleinen Pfeile des Browsers sind ausgeblendet, weil die Knöpfe sie ersetzen.

**Warum fehlt das Minus im Icon-Sprite?**
Das Sprite hat ein Plus, aber kein Minus. Der Strich ist deshalb im Markup einzeln gezeichnet. Wenn das Sprite ein Minus bekommt, wird er ersetzt.

## Entscheidungen und Verlauf

**Woher kommt das Aussehen?**
Aus Figma. Das zeit.de-Stylesheet lag nicht vor, deshalb steht die Komponente auf „Entwurf“.

Aufbau am 25.11.2026 nach Figma (ZDS, Seite „Inputs & Forms“, Komponente „Stepper“, vier Varianten: Default, Hover, Focus, Disabled).

Was der Stepper laut Figma ist: ein Rahmen (112 × 38 px) mit Minus-Knopf, der Zahl „2“ (Textebene „Placeholder“) und Plus-Knopf. Es gibt keine Beschriftung und keine Einheit, also ist es eine Mengenwahl und keine Schrittanzeige.

Annahmen:

- Die Zahl ist ein Zahlenfeld (`<input type="number">`), weil die Ebene „Placeholder“ heißt und damit ein veränderbarer Wert gemeint scheint. Ob sie tippbar sein soll, ist nicht geklärt.
- Hover und Fokus liegen in Figma nur auf dem Plus-Knopf, gelten hier aber für beide Knöpfe.
- Im Disabled-Zustand werden Zahl und beide Icons grau (Text/40); der Rahmen bleibt. Hier sperrt das Attribut `disabled` Zahl und Knöpfe.
- Grenzen (`min`, `max`) und die Sperre an der Grenze gibt es in Figma nicht; sie sind ergänzt.
- Texte „Weniger“, „Mehr“ und die Gruppenbeschriftung sind ergänzt.

Offen: Abgleich mit zeit.de, Darstellung an der Grenze (Knopf gesperrt oder nur grau), ein Minus-Icon im Sprite.
