---
status: draft
summary: Kleines Kästchen mit Beschriftung, mit dem man eine Auswahl an- oder abwählt — zum Beispiel „Newsletter abonnieren“.
a11y:
  - topic: Rolle
    text: Echtes <input type="checkbox"> in einem <label>. Screenreader sagen „Kontrollkästchen, angehakt“ und lesen die Beschriftung vor.
  - topic: Beschriftung
    text: Die Beschriftung ist immer sichtbar. Ein Klick auf den Text setzt den Haken ebenfalls — so ist die Fläche größer als das Kästchen.
  - topic: Tastatur
    text: Mit Tab erreichbar, mit der Leertaste an- und abwählbar.
  - topic: Fokus
    text: Beim Fokus per Tastatur erscheint ein 2 px dicker blauer Rahmen um das Kästchen.
  - topic: Zielgröße
    text: Das Kästchen ist 16 px groß, die ganze Zeile mit Beschriftung mindestens 24 px hoch und klickbar.
  - topic: Fehler
    text: "Im Fehlerzustand trägt das Kästchen aria-invalid=\"true\" und zeigt per aria-describedby auf den Fehlertext darunter. Der Fehler zeigt sich nicht nur über die Farbe: Der Text sagt, was fehlt."
  - topic: Link in der Beschriftung
    text: "Ein Klick auf den Link öffnet ihn und setzt keinen Haken. Der Link ist unterstrichen und mit Tab einzeln erreichbar."
  - topic: Gesperrt
    text: Eine gesperrte Checkbox ist blasser und lässt sich nicht ändern. Sie wird von der Tastatur übersprungen.
---

## Steckbrief

### Andere Namen

Kontrollkästchen, Ankreuzfeld, Häkchen, Haken

### Nicht verwechseln mit

[Toggle](toggle): wirkt sofort, ohne Absenden.

## Wann verwenden

- Wenn jemand mehrere Dinge unabhängig voneinander wählen darf, zum Beispiel Themen für einen Newsletter.
- Für eine einzelne Zusage, die man erst mit dem Absenden eines Formulars wirksam macht, zum Beispiel „Ich habe die Hinweise gelesen“.
- Wenn ein Haken erst beim Absenden zählt und man ihn bis dahin ändern kann.

## Wann nicht

- Für Einstellungen, die sofort wirken, etwa „Benachrichtigungen an“: dafür passt ein [Toggle](toggle) besser.
- Wenn nur genau eine Option von mehreren gelten darf: dafür gehört eine Auswahl mit Radio-Buttons her.
- Für eine Aktion wie „Speichern“: dafür einen [Button](button) nehmen.

## Häufige Fragen

**Muss die Beschriftung immer da sein?**
Ja. Ohne Text weiß niemand, wofür der Haken steht, und Screenreader sagen nur „Kontrollkästchen“.

**Wie setze ich den Haken von Anfang an?**
Mit dem Attribut `checked` am `<input>`. Ein eigener Klassenname ist nicht nötig.

**Wie sperre ich eine Checkbox?**
Mit dem Attribut `disabled` am `<input>`. Erkläre in der Nähe kurz, warum sie gesperrt ist.

**Wie zeige ich, dass eine Pflicht-Zusage fehlt?**
Mit `error=true` und einem `errorText`, der sagt, was zu tun ist. Die Seite setzt den Zustand nach dem Absenden und nimmt ihn wieder weg, sobald der Haken gesetzt ist; ein Skript bringt das Paket nicht mit.

**Wie kommt ein Link in die Beschriftung, etwa zur Datenschutzerklärung?**
Mit `linkText` (ein Teil von `label`) und `href`. Nur dieser Teil wird zum Link.

**Gibt es einen Zustand „teilweise gewählt“?**
Nein. In Figma gibt es ihn nicht, deshalb ist er hier nicht umgesetzt.

## Entscheidungen und Verlauf

- 25.11.2026: Nach Figma gebaut (Checkbox 973:945). Gezeichnet sind nur das Kästchen mit Haken und die Zustände Hover, Fokus und gesperrt. Die Beschriftung (Schrift 16 px, Abstand 8 px) ist eine Annahme.
- Der Haken ist per CSS gezeichnet, in Figma ist er ein eigenes Zeichen („Checkmark“).
- Das CSS von zeit.de lag nicht vor. Der Abgleich mit zeit.de steht noch aus.
- 30.11.2026: Fehlerzustand (`error`, `errorText`) und Link in der Beschriftung (`linkText`, `href`), nach den Prüfberichten der Agenten (13-mal vermisst). Eine Checkbox von zeit.de mit Fehler gibt es im Material nicht; belegt sind die Teile: Rand in der Fehlerfarbe wie `input.error` (base.css), Fehlertext wie `.newsletter-signup__error` (14 px, error-70, 0,75 rem Abstand), Link unterstrichen wie `.newsletter-signup__datapolicy a`.
- Die Farbe der Beschriftung bei „gesperrt“ steht nicht in Figma. Gewählt wurde dieselbe blasse Farbe wie beim gesperrten Kästchen.
