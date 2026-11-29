---
status: draft
summary: Jahrgangswahl im Archiv — ein Knopf „Jahrgang 2026“ öffnet ein Fenster mit 20 Jahrgängen in fünf Spalten, durch die man blättert.
a11y:
  - topic: Rolle
    text: Der Auslöser ist ein <button> mit aria-haspopup="dialog" und aria-expanded. Die Auswahl steht in einem <dialog> mit Namen.
  - topic: Gewähltes Jahr
    text: Hervorgehoben (Text Button --active) und mit aria-pressed="true". Jahre vor dem ersten Heft sind gesperrt.
  - topic: Blättern
    text: Die Pfeile sind Icons mit Namen („ältere Jahrgänge“, „neuere Jahrgänge“), so wie auf zeit.de. Am Ende ist der Pfeil gesperrt und unsichtbar.
  - topic: Tastatur
    text: Der Dialog öffnet modal (showModal); der Browser hält den Fokus darin, Escape schließt. Nach dem Schließen geht der Fokus zurück auf den Auslöser.
---

## Steckbrief

### Andere Namen

Jahreswahl, Jahrgangswahl, Jahrgang wählen, Jahr wählen, Archivwahl, Year Picker, `.date-picker` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Pager](pager): blättert Seiten einer Liste. [Button Group](button-group): für zwei bis vier gleichzeitig sichtbare Möglichkeiten.

## Wann verwenden

- Um im Archiv einen Jahrgang zu wählen, etwa für die Ausgaben der ZEIT.
- Wenn es viele mögliche Jahre gibt, die nicht alle gleichzeitig sichtbar sein müssen.
- Direkt unter den Seitenkopf setzen, wie auf zeit.de: Die Auswahl bringt ihren Rand mit und
  steht mittig, bis 23,4375rem breit. In einem [Stack](stack) schrumpft sie auf die Breite ihres
  Textes.

## Wann nicht

- Für ein genaues Datum mit Tag und Monat: Dafür gibt es noch keine Komponente.
- Für zwei oder drei Jahre: Dann reicht eine [Button Group](button-group).

## Entscheidungen und Verlauf

- 28.11.2026 (Audit, Entscheidung Sören): Die id-Eigenschaft heißt in allen Komponenten `id` (vorher ein eigener Name). Steht die Komponente zweimal auf einer Seite, braucht jede eine eigene `id`.
- 28.11.2026 (Audit): Das Skript setzt beim Vormerken auch `.z-date-picker__year--active` (zeit.de `.date-picker__year--active`, fett); vorher war die übernommene Regel ohne Wirkung. Übergang der Pfeile mit ease-out.
- 27.11.2026: aus dem zeit.de-CSS übernommen (`centerpage.css`, Block `.date-picker`) und am selben Tag mit der gespeicherten Seite „Jahrgang 2026“ abgeglichen. Klassen auf `z-` umbenannt.
- So ist es auf zeit.de gebaut: Der Auslöser ist ein [Text Button](text-button) „Jahrgang 2026“ mit Pfeil. Im Fenster wiederholt er sich oben (aktiv, Pfeil nach oben) und schließt es. Darunter kommen zwei Pfeile zum Blättern, dann Blöcke von je 20 Jahrgängen mit Titel („2007 - 2026“) und unten ein `<form method="dialog">` mit „Abbrechen“ und „Jahrgang übernehmen“.
- Das gewählte Jahr trägt auf zeit.de `z-text-button--active`. Die Klasse `__year--active` (fett) steht im CSS, kommt im Markup aber nicht vor.
- Abweichungen des Pakets: gesperrte Jahre als `<button disabled>` statt `<span>` (ein `.z-text-button` gehört auf `<button>` oder `<a>`), Icons aus dem Sprite statt eingebetteter Pfade, dazu `aria-haspopup`, `aria-expanded`, `aria-controls` und `aria-pressed`.
- Die Pfeile (`__go`) werden gesperrt unsichtbar: zeit.de setzt dann die Schriftfarbe auf transparent.
- 28.11.2026: Skript ergänzt (`date-picker.js`, eingebunden über `behaviors.js`). Das Original von zeit.de lag nicht vor; das Verhalten folgt dem Markup: Klick auf den Auslöser öffnet den Dialog modal und zeigt den Block mit dem gewählten Jahr, die Pfeile blättern um einen Block, ein Jahr wird vorgemerkt, „Jahrgang übernehmen“ schreibt es in den Auslöser und meldet `z-date-picker-change` mit `detail.year`. Wohin es dann geht (auf zeit.de die Seite des Jahrgangs), entscheidet die Seite. „Abbrechen“, Escape und der Kopf-Knopf verwerfen die Vormerkung.
- Gerendert werden wie auf zeit.de alle fünf Blöcke (1927–2026). Vorgabe ist jetzt „zu“ (`open=false`); offen gerendert nur für Vorschau und Doku.
- Ohne Skript blendet zeit.de die ganze Jahrgangswahl aus (`.no-js`).
