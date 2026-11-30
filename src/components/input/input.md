---
status: draft
summary: Einzeiliges Feld für kurzen Text, mit Beschriftung, optionalem Hinweis und Fehlertext.
a11y:
  - topic: Beschriftung
    text: "Das Feld hat ein sichtbares <label for>, verbunden über die id. Der Platzhalter ersetzt sie nicht: Er verschwindet beim Tippen und ist oft zu blass."
  - topic: Hinweis und Fehler
    text: "Beide Texte hängen per aria-describedby am Feld, damit Screenreader sie mit vorlesen. Im Fehlerfall steht aria-invalid=\"true\" am Feld."
  - topic: Fehler nicht nur in Farbe
    text: "Der Fehler steht als Text unter dem Feld. Die rote Kontur allein reicht nicht."
  - topic: Fokus
    text: "Ein 2px-Ring in focus-100 bei :focus-visible, dazu ein dunklerer Rahmen."
  - topic: Zielgröße
    text: "40px Höhe, unter der Empfehlung von 44px. Die Beschriftung gehört zur klickbaren Fläche."
---

## Steckbrief

### Andere Namen

Eingabefeld, Textfeld, Text Field, Suchfeld, E-Mail-Feld, Namensfeld, Name, Vorname, Nachname, Ort, Wohnort, Adresse, Straße, Telefon, Formularfeld, Zahlenfeld, Jahresfeld, Jahreszahl, Postleitzahl

### Nicht verwechseln mit

[Stepper](stepper): für kleine Mengen mit Plus und Minus. [Date Picker](date-picker): wählt einen Jahrgang aus einer Liste; für eine frei eingegebene Jahreszahl das Input mit `type=number`.

## Wann verwenden

- Wenn jemand einen kurzen Text eingeben soll: Name, Ort, E-Mail-Adresse, Suchbegriff.
- Mit `type` die passende Art wählen, zum Beispiel E-Mail. Dann zeigt das Handy die passende Tastatur.
- Mit Lupe vor dem Text für eine Suche.
- Mit `type=number` für Ziffern: Jahreszahl, Postleitzahl, „Jahr von“ und „Jahr bis“ als zwei Felder nebeneinander.

## Wann nicht

- Für längeren Text über mehrere Zeilen: [Textarea](textarea) (Entwurf).
- Für eine Auswahl aus festen Möglichkeiten (Auswahlfeld, Dropdown): [Select](select) (Entwurf); bei wenigen Möglichkeiten [Radio](radio).
- Für Passwörter: noch nicht abgedeckt, es fehlt das Anzeigen und Verbergen.

## Häufige Fragen

**Reicht der Platzhalter als Beschriftung?**
Nein. Er verschwindet, sobald jemand tippt, und ist oft schwer lesbar. Die Beschriftung bleibt immer stehen. Der Platzhalter ist nur ein Beispiel.

**Wie schreibe ich einen guten Fehlertext?**
Sage, was falsch ist und was zu tun ist: „Bitte geben Sie einen Ort ein.“ Nur „Fehler“ hilft niemandem.

**Wann nehme ich den Hinweis?**
Wenn vorab etwas unklar sein könnte, zum Beispiel das Format. Der Hinweis steht unter dem Feld und bleibt auch im Fehlerfall sichtbar.

**Warum stehen Hinweis und Fehlertext im Markup, obwohl sie fehlen?**
Sie sind per `hidden` versteckt, damit sich die Zustände ohne Umbau schalten lassen. Wer sie nie braucht, entfernt den Absatz samt Verweis in `aria-describedby`. Ein verstecktes Element mit Text wird von manchen Screenreadern trotzdem vorgelesen.

**Was ist mit Löschen-Kreuz und Auswahl-Pfeil?**
In Figma gibt es beides (Clear Icon, Dropdown). Im Code ist beides nicht umgesetzt: Das Kreuz bräuchte Skript, der Pfeil gehört zu einem Auswahlfeld. Die Suche (`type` = search) zeigt in manchen Browsern ein eigenes Kreuz.

## Entscheidungen und Verlauf

- 28.11.2026 (nach Agenten-Runde 14): `type=number` für Ziffern (Jahr von/bis). Es rendert ein Textfeld mit `inputmode="numeric"` und `pattern="[0-9]*"`, kein `type="number"`: Dort ändern Mausrad und Pfeiltasten den Wert unbemerkt, Screenreader lesen es uneinheitlich, und führende Nullen gehen verloren (Empfehlung von GOV.UK).
- 25.11.2026: Nach Figma gebaut (Input 477:3021, Form Item 948:964). Beschriftung, Hinweis und Fehlertext stammen aus dem Form Item und gehören hier zur Komponente.
- Es gab kein zeit.de-CSS. Der Abgleich mit zeit.de ist offen, deshalb Entwurf.
- Hover ist in Figma nicht vorhanden und im Code nicht gestaltet.
- Figma-Zustand „Active“ ist im Code der Fokus.
- Fehlerfarbe: `error-70` (in Figma `Feedback/Error`).
- Nicht in Figma: `type`, `value`, Hinweis- und Fehlertext als Eigenschaften des Inputs selbst (dort nur im Form Item).
