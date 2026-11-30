---
status: draft
summary: "Fenster über der Seite, das eine Entscheidung verlangt, bevor es weitergeht: etwa bestätigen, dass Downloads gelöscht werden."
a11y:
  - topic: Name des Dialogs
    text: "Der Titel benennt den Dialog über aria-labelledby. Die Kennung (Eigenschaft id) muss auf der Seite eindeutig sein, wenn mehrere Dialoge vorkommen."
  - topic: Fokus
    text: "Mit showModal() geöffnet, fängt das <dialog> den Fokus ein: Tab bleibt im Fenster, der Rest der Seite ist nicht bedienbar. Beim Schließen springt der Fokus zurück zum Auslöser."
  - topic: Name
    text: "Das Fenster verweist per aria-labelledby auf seinen Titel (.z-modal__title); Screenreader nennen ihn beim Öffnen."
  - topic: Schließen
    text: 'Esc schließt das Fenster. Der Schließen-Knopf ist ein natives <button> mit aria-label="Dialog schließen"; das Kreuz selbst ist aria-hidden.'
  - topic: Knöpfe
    text: "Die Beschriftung des Hauptknopfs nennt die Handlung („Entfernen“), nicht „OK“."
---

## Steckbrief

### Andere Namen

Dialog, Alert, Overlay, Pop-up, Rückfrage, Nachfrage, Bestätigung, Sicherheitsabfrage, Dialogfenster

### Nicht verwechseln mit

[Toast Message](toast-message): informiert, ohne zu unterbrechen, und verlangt keine Entscheidung.

## Wann verwenden

- Wenn eine Entscheidung nötig ist, bevor es weitergeht: „Downloads entfernen?“
- Wenn eine Handlung sich schwer zurücknehmen lässt und man sie bestätigen soll.

## Wann nicht

- Für Informationen, auf die keine Antwort folgt: dafür eine [Toast Message](toast-message) oder eine [Box](box).
- Für Fehler in einem Formular: die stehen direkt am Feld.
- Für Werbung oder Hinweise, die niemand ausgelöst hat.

## Häufige Fragen

**Wie öffne ich das Fenster?**
Das Markup steht im Dokument; die Seite öffnet es mit `dialog.showModal()` und schließt es mit `dialog.close()`. Das Paket liefert dafür kein Skript, weil das Öffnen Sache der Seite ist. In der Doku-Vorschau trägt das Fenster das Attribut `open`, damit es sichtbar ist; im echten Einsatz weglassen und `showModal()` nehmen, sonst fehlen Fokusfalle und Hintergrund.

**Schließt Esc das Fenster?**
Ja, das macht der Browser von selbst, sobald es mit `showModal()` geöffnet wurde. Ein Klick auf den abgedunkelten Hintergrund schließt es nicht.

**Wohin geht der Fokus?**
Beim Öffnen in das Fenster, beim Schließen zurück zu dem Element, das es geöffnet hat. Auch das übernimmt der Browser.

## Entscheidungen und Verlauf

**Woher kommt das Markup?**
Aus den Klassen im zeit.de-CSS abgeleitet; ob die Produktion genau dieses Markup schreibt, ist nicht nachgemessen. Deshalb steht die Komponente noch auf „Entwurf“.

Abgleich mit Figma am 25.11.2026 (ZDS, Seite „Sheets & Dropdowns“, Komponente „Modal“):

| Punkt | Figma | Hier (zeit.de-Stylesheet) |
| --- | --- | --- |
| Breite | 756 px | höchstens 500 px |
| Titel, Unterzeile | 20 px fett, 14 px in Text/55 | gleich |
| Innenabstand, Radius, Schatten | 16 px, 4 px, leichter Schatten | gleich |
| Inhalt | freie Fläche (Slot) | Text und Knopfzeile |
| Schließen-Kreuz | 18 px in Text/70 | übernommen aus Figma |

Offen: welche Breite gilt, und ob die Knopfzeile Teil der Komponente ist oder in den Inhalt gehört.
