---
title: Konsistenz
summary: "Konsistenz sorgt dafür, dass sich gleiche Funktionen in jedem Kontext gleich verhalten und ähnlich aussehen. So lässt sich Gelerntes übertragen, Fehler vermeiden und das System schneller verstehen."
category: Accessibility
order: 13
updated: Mai 2026
source: "Figma ☞ ZDS Guidelines (WIP) / Foundations / Accessibility / Konsistenz"
figma: https://www.figma.com/design/1BG47xGN5ygQ5eZdWSj6fV/%E2%98%9E-ZDS-Guidelines--WIP-?node-id=12-2421
---

## Grundlegend

### Hintergrund

Wenn wir mit digitalen Systemen interagieren, bauen wir mentale Modelle auf: Wir lernen, was ein Element bedeutet, wie es sich verhält und wo wir es finden. Konsistenz stellt sicher, dass dieses Wissen übertragbar bleibt: Elemente mit gleicher Funktion sehen gleich aus und verhalten sich gleich: auf jeder Seite, in jedem Kontext. Das reduziert kognitive Last, minimiert Fehler und macht das System vorhersehbar.

### Konsistenz

Konsistenz bei der Gestaltung von Bedienelementen kann in verschiedene Komponenten separiert werden. Hierzu zählen:

- **visuelle Konsistenz,** hilft Nutzer:innen, interaktive Elemente schnell zu erkennen (zB. Buttons, Links, Statusfarben)
- **funktionale Konsistenz,** reduziert Fehlbedienungen, weil gleiche Aktionen überall gleich ausgelöst werden
- **inhaltliche Konsistenz,** sorgt dafür, dass Begriffe und Tonalität eindeutig bleiben (z.B. „Speichern“ heißt überall „Speichern“)

Visuelle Konsistenz zielt auf das Erscheinungsbild ab und betrifft bspw. wiedererkennbare Muster im Layout, den verwendeten Farben und Schriften sowie die einheitliche Verwendung von Icons.

Funktionale Konsistenz zielt primär auf den gleichen Einsatz und die gleiche Funktion bestimmter Bedienelemente ab, etwa bei der Verwendung von Links, Buttons, Toggles etc.

Inhaltliche Konsistenz adressiert u.a. die Tonalität und den Stil der Inhalte, sodass diese sich nahtlos ineinander integrieren.

> **Do**
>
> ![Drei gleich beschriftete Buttons „Speichern“](/media/a11y/12-2453-1.png)
>
> **Inhaltliche Konsistenz**: Begriffe und Tonalität bleiben eindeutig und einheitlich.

> **Don’t**
>
> ![Drei Buttons mit wechselnder Beschriftung („Speichern“, „Sichern“, „Abspeichern“), durchgestrichen](/media/a11y/12-2459-1.png)
>
> **Variierende Benennungen** erschweren Wahrnehmung einheitlicher Aktionen

> **Do**
>
> ![Drei Button-Typen („Speichern“, „Folgen“, „Zur Seite“) mit jeweils eigenem Aktionstyp (Aktion 1 bis 3)](/media/a11y/12-2467-1.png)
>
> **Funktionale Konsistenz:** Jeder Button-Typ hat einen fest definierten Aktionstyp.

> **Don’t**
>
> ![Drei Button-Typen mit jeweils „Folgen“, aber alle mit derselben Aktion (Aktion 2), durchgestrichen](/media/a11y/12-2476-1.png)
>
> **Inkonsistente Funktionszuweisung:** Verschiedene Button-Typen haben die gleiche Aktion.

> **Do**
>
> ![Do-Beispiel zu „Konsistenz“](/media/a11y/12-2488.png)
>
> **Visuelle Konsistenz:** Interaktive Schaltflächen sind klar erkennbar und grenzen sich durch spezifische Gestaltung von anderen Elementen (z.B. Fließtext) ab.

> **Don’t**
>
> ![Don’t-Beispiel zu „Konsistenz“](/media/a11y/12-2498.png)
>
> Interaktive Elemente sind durch uneinheitliche oder fehlende Differenzierung nicht zu erkennen.

### Konsistenz innerhalb der Anwendung

So sichert man Konsistenz im Interface:

- Navigationselemente, die auf mehreren Seiten wiederholt werden, erscheinen immer an derselben Position und in derselben Reihenfolge ([WCAG 3.2.3](https://www.w3.org/WAI/WCAG22/Understanding/consistent-navigation.html)).
    - Die Hauptnavigation befindet sich seitenübergreifend an der gleichen Position
    - "Jump to Content"-Links erscheinen immer an erster Stelle
    - Die Reihenfolge der Navigationselemente bleibt erhalten
- Benennung von Bedienelementen mit gleicher Funktion sollen seitenübergreifend identisch sein ([WCAG 3.2.4](https://www.w3.org/WAI/WCAG21/Understanding/consistent-identification.html)).
    - Benennung von Buttons bleibt einheitlich
    - Benennung von Icons für Bedienungshilfen→ (z.B. aria-label) ist seitenübergreifend identisch
- Elemente mit gleicher Funktion haben seitenübergreifend eine gleiche visuelle Erscheinung.

### Konsistenz außerhalb der Anwendung

Die Gestaltung und Bedienung sollte sich an etablierten Mustern orientieren, die Nutzer bereits aus anderen Anwendungen kennen

(Erwartungskonformität).

Sie orientieret sich also an etablierten Mustern, die Nutzer:innen aus anderen Anwendungen kennen (z. B. „Lupe“ für Suche, „Burger“ für Menü).

## Abgrenzung

Konsistenz bedeutet nicht Gleichheit: Gleiche Funktionen sollten gleich aussehen, aber nicht jedes Bedienelement hat dieselbe Funktion.

Wie gestaltet wird, hängt davon ab, ob Elemente dieselbe Funktion erfüllen, zur selben Kategorie gehören oder sich in ihrer Bedeutung grundlegend unterscheiden.

Nicht jeder Primary Button muss identisch aussehen. Entscheidend ist, dass die visuelle Abweichung etwa funktional begründet ist.

### Konsistenz, Ähnlichkeit, Unterscheidbarkeit

- Konsistent: gleiche Funktion, gleiches visuelles Muster
- Ähnlich: gleiche Kategorie, unterschiedliche Gewichtung (z.B. gleicher Button, unterschiedliche Größe)
- Unterschiedlich: andere Bedeutung → klar abweichende Gestaltung
