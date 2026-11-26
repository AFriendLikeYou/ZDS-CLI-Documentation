---
status: draft
summary: Toggle für eine Einstellung, die sofort wirkt — zum Beispiel „Benachrichtigungen“ an oder aus.
a11y:
  - topic: Rolle
    text: Natives <input type="checkbox"> mit role="switch". Screenreader sagen „Schalter, an“ oder „Schalter, aus“; den Zustand liefert das Element selbst.
  - topic: Beschriftung
    text: Der Text steht im selben <label>. Ein Klick darauf schaltet um, und der Toggle hat einen Namen.
  - topic: Tastatur
    text: Tab erreicht den Toggle, die Leertaste legt ihn um.
  - topic: Fokus
    text: Ring von 2px in focus-100 um die Schiene, nur bei Tastaturbedienung (:focus-visible).
  - topic: Kontrast
    text: Die ausgeschaltete Schiene (Background/20) ist auf weißem Grund sehr hell, sie erreicht keine 3:1. Der Text daneben sagt, was der Schalter tut; offen ist, ob ein Rand nötig ist.
  - topic: Zielgröße
    text: Die ganze Zeile ist anklickbar und mindestens 44px hoch, auch wenn die Schiene nur 26 × 16 px misst.
  - topic: Bewegung
    text: Der Knopf gleitet in 150 ms. Wer weniger Bewegung eingestellt hat, sieht ihn sofort umspringen.
---

## Steckbrief

### Andere Namen

Schalter, Switch, Umschalter

### Nicht verwechseln mit

[Checkbox](checkbox): gilt erst nach dem Absenden eines Formulars.

## Wann verwenden

- Wenn eine Einstellung **sofort wirkt**, ohne dass jemand „Speichern“ drückt: Benachrichtigungen an, Dunkelmodus, Newsletter pausieren.
- Für genau zwei Zustände: an oder aus.
- Mit einer kurzen Beschriftung, die die Einstellung nennt („Benachrichtigungen“), nicht den Zustand („An“).

## Wann nicht

- In einem Formular, das erst mit „Absenden“ gilt: dafür eine [Checkbox](checkbox).
- Wenn mehrere Dinge zur Auswahl stehen: dafür [Checkboxen](checkbox) oder Radio-Buttons.
- Für eine Aktion wie „Löschen“: dafür einen [Button](button).

## Häufige Fragen

**Was ist der Unterschied zur Checkbox?**
Ein Toggle wirkt sofort, wenn man ihn umlegt. Eine Checkbox ist eine Angabe, die erst mit dem Absenden des Formulars zählt.

**Wo steht die Beschriftung?**
Standardmäßig rechts vom Toggle. Mit `labelStart` steht sie links, zum Beispiel in einer Liste mit Einstellungen, in der alle Toggles am rechten Rand untereinander sitzen.

**Gibt es eine Fassung für iOS?**
In Figma ja (Platform=iOS, größer, 51 × 31 px). Im Code gibt es nur die Web-Fassung.

**Darf der Toggle ohne Text stehen?**
Nein. Ohne Beschriftung weiß niemand, was er schaltet. Die Regel `toggle/label` meldet das.

## Entscheidungen und Verlauf

**25.11.2026, Entwurf nach Figma.** In der Figma-Datei gibt es drei Component-Sets „Toggle“. Gewählt ist `2397:5201`:

| Set | Befund | Entscheidung |
|---|---|---|
| `2397:5201` Toggle | Web 26 × 16 px, Farben an Variablen gebunden (Text/100, Background/20, White-100) | gewählt |
| `22600:160` Toggle | gleiche Maße, aber die Farben sind die Dunkel-Werte derselben Variablen (Background/20 = #2e2e2e, Text/55 für An) | Dunkelfassung desselben Sets, im Code übernimmt das die Token-Umschaltung |
| `34283:14906` Toggle iOS | 40 × 18 px, feste Farben ohne Variablen (iOS-Grün #34c759, Grau #787878 bei 20 %) | nicht übernommen: keine Tokens, iOS-Optik |

- Hover, Fokus und Disabled sind in Figma nicht gezeichnet. Hover (dunklere Schiene), Fokusring und abgeblendeter Zustand sind eigene Annahmen.
- zeit.de-CSS lag nicht vor, der Abgleich mit zeit.de ist offen.
- Offen: Kontrast der ausgeschalteten Schiene (siehe Barrierefreiheit).
