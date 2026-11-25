---
title: Texte und Schrift
summary: "Verständliche Sprache, gut lesbare Typografie und eine klare Struktur der Inhalte sind die Grundlage dafür, dass Informationen schnell erfasst und von möglichst vielen Nutzer:innen genutzt werden können."
category: Accessibility
order: 15
updated: Mai 2026
source: "Figma ☞ ZDS Guidelines (WIP) / Foundations / Accessibility / Texte und Schrift"
figma: https://www.figma.com/design/1BG47xGN5ygQ5eZdWSj6fV/%E2%98%9E-ZDS-Guidelines--WIP-?node-id=12-3046
---

## Typografie

### Hintergrund

Schrift ist in Interfaces das primäre Medium, über das Inhalte wahrgenommen, verarbeitet und verstanden werden. Jede Schrift bringt eigene formale Eigenschaften mit sich, die beeinflussen, wie leicht sich Text lesen lässt.

### Lesbarkeit und Verständlichkeit

In der UX wird zwischen Legibility, Readability und Comprehension unterschieden. Diese drei Bausteine sind die Grundvoraussetzung für eine effektive Informationsvermittlung.

- **Legibility** zielt auf die Wahrnehmbarkeit und Unterscheidbarkeit einzelner Buchstaben von Texten ab und ist bildet das Fundament der Textverständlichkeit.
- **Readability** ist ein Maß dafür, wie einfach ein Text zu lesen ist. Hierzu zählen z.B. Satzlänge und Wortwahl.
- **Comprehension** gibt an, wie gut ein Text von Nutzer:innen verstanden wird. Sprich: Ergibt der Textinhalt im Nutzungskontext Sinn?

### Leitlinien

WCAG formuliert folgende Leitlinen für den Umgang mit Text:

- **Normaler Text** (\< 19px, nicht bold) mit Kontrastverhältnis von 4.5:1 (WCAG 1.4.3, AA)
- **Großer Text** (\>24px bzw. 19px bold) mit Kontrastverhältnis von 3:1 (WCAG 1.4.3, AA)
- **Nicht-Text-Inhalte** mit Kontrastverhältnis von 3:1 (WCAG 1.4.11, AA)
    - Hierzu zählen Inhalte, die für die Bedienung bzw. das Verständnis der Anwendung benötigt werden. z.B. Icons, Grafiken, interaktive Flächen wie Buttons, Toggles, Slider

### Praktische Anwendung

Leitfaden für eine verbesserte Wahrnehmbarkeit und Lesbarkeit von Texten:

- Für Fließtext wird eine Mindestschriftgröße von 14 px empfohlen, 12 px ist die Untergrenze. Kleinere Schriftgrößen sind nur für sekundäre Labels zulässig
    - Eigenschaften, wie z. B. die Schriftgröße sind vom eingesetzten Medium abhängig. 10px sind auf einem Handy einfacher zu lesen als auf einem großen Monitor mit größerem Betrachtungsabstand.
- Für Interface-Elemente ist die Verwendung gut lesbarer Schriften essenziell: serifenlose Schriften wirken außerdem moderner und klarer und lassen das Interface aufgeräumt und strukturierter wirken.
- Versalien, Kapitälchen und kursive Schriftarten sollten für Fließtext vermieden werden.
- Kursivtext und Fettungen müssen sparsam eingesetzt werden.
- Unterstreichungen sind in digitalen Medien für Links reserviert.
- Sätze sollten maximal 80 Zeichen lang sein
- Zeilenabstand von min. 1,2 (bevorzugt 1.5)
- Flattersatz anstelle von Blocksatz
- Silbentrennung vermeiden, da diese bei gesprochenen Ausgaben häufig zu Problemen führen.

> **Do**
>
> ![Dunkler Button „Speichern“ und Textlink „Zur Seite“ in serifenloser Schrift mit ausreichend Kontrast](/media/a11y/12-3082-1.png)
>
> - Serifenlose Schrift
> - ausreichend Grauwert bzw. Kontrast

> **Don’t**
>
> ![Button „Speichern“ und Textlink „Zur Seite“ in Serifenschrift mit zu wenig Kontrast, durchgestrichen](/media/a11y/12-3088-1.png)
>
> - Serifen-Schrift
> - nicht ausreichend Grauwert bzw. Kontrast

> **Do**
>
> ![Beispieltext in serifenloser Schrift, linksbündig, mit kurzen Zeilen, luftigem Zeilenabstand und Link „weiterlesen“](/media/a11y/12-3097-1.png)
>
> Verbesserte Leserlichkeit durch Flattertext, angemessener Schriftgröße und Zeilenabstand. Keine Versalien und übermäßige Hervorhebungen.

> **Don’t**
>
> ![Beispieltext in Versalien mit langen Zeilen, engem Zeilenabstand und Blocksatz, durchgestrichen](/media/a11y/12-3101-1.png)
>
> Verminderte Lesbarkeit durch Versalien, lange Zeilen, geringen Zeilenabstand und Blocksatz. Der Text wirkt dicht, unruhig und ist bei Vergrößerung schwer zu scannen.

### Zoom und Skalierung

Inhalte sollen sich bis mindestens 200 % vergrößern lassen (WCAG 2.2 1.4.4), ohne dass Informationen verloren gehen oder Funktionen nicht mehr bedienbar sind. Layout und Typografie sind so zu gestalten, dass

- Zeilen nicht abgeschnitten werden und kein horizontales Scrollen für Fließtext erforderlich ist
- Bedienelemente auch im vergrößerten Zustand vollständig sichtbar und nutzbar bleiben
- Inhalte sich flexibel anpassen (responsive Layouts, keine festen Pixel-Höhen für Textblöcke)

> **Zoom**
>
> Das ist so nicht vollständig umsetzbar

## Text und Tonalität

### Hintergrund

Neben dem Einsatz passender Schrift ist entscheidend, was und wie kommuniziert wird: Eine klare, verständliche Sprache und eine nachvollziehbare Struktur der Inhalte sind grundlegende Voraussetzungen für die Nutzbarkeit von Informationen.

### Inhaltliche Richtlinien

Es sollten einfache und klare Sprache für Texte und Beschreibungen sowie für die Bezeichnung interaktiver Elemente verwendet werden:

- **Buttons** sind handlungsorientiert formuliert und beschreiben klar, was ausgelöst wird (z.B. „Formular absenden“, „Änderungen speichern”). Klarheit, Prägnanz und Konsistenz über schönem Wortklang priorisieren.
- **Links** geben Ziel oder Aktion an (z.B. „Datenschutzrichtlinie öffnen“ statt „Mehr erfahren“)
- **Labels** sollten sichtbar platziert und klar formuliert sein: “(Ihre) E-Mail-Adresse”
    - Labels werden von Screenreadern als Feldbezeichnung vorgelesen
- **Beschreibungen** sollten einfach formuliert sein und Hinweise darauf geben, was nun zutun ist.
- **CTAs** sind handlungsorientiert formuliert und beschreiben klar, was passiert (z. B. „Formular absenden“, „Datei herunterladen“, „Einstellungen speichern“)
- Vage Formulierungen wie „Weiter“, „Hier klicken“ oder rein dekorative Texte werden vermieden.
- Pro Oberfläche wird nach Möglichkeit eine primäre Aktion hervorgehoben

> **Do**
>
> ![Button „Tickets kaufen“ und Link „Datenschutzrichtlinie öffnen“ mit klaren Beschriftungen](/media/a11y/12-3123-1.png)
>
> - Klare CTAs
> - Zielort von Links ausformulieren

> **Don’t**
>
> ![Button „Jetzt noch Tickets sichern“ und Link „Mehr“ mit zu langer bzw. vager Beschriftung, durchgestrichen](/media/a11y/12-3129-1.png)
>
> - unnötig lange Button-Texte
> - vage Formulierungen

### Kritische Meldungen

Ein Alert weist auf einen kritischen oder sicherheitsrelevanten Zustand hin, bei dem sofortiges Handeln erforderlich sein kann oder Nutzer:innen eine Entscheidung treffen müssen. Beispiele sind „Zahlung fehlgeschlagen“ oder „Downloads entfernen“.

- kritische Zustände werden als Alerts gekennzeichnet und werden deutlich von normalen Statusmeldungen unterschieden
- Alerts beschreiben klar, was passiert ist bzw. passieren wird und dass (und welche) unmittelbare Aktion erforderlich ist

Alerts sind visuell deutlich hervorgehoben und werden für unterstützende Technologien (Tastatur und Screenreader) so ausgezeichnet, dass sie unmittelbar wahrgenommen werden können.

Je nach Fehlertyp kann eine unmittelbare Handlung erforderlich sein, die eine Fokusverschiebung auslöst, sodass der Tastaturfokus automatisch auf ein anderes (neues) Element springt. Alternativ kann der Screenreader den Inhalt des Alerts ohne Fokusverschiebung vorlesen:

- Dafür müssen Systemmeldungen programmatisch als `live regions` ausgezeichnet (z.B. `role="alert"`), damit sie sofort vorgelesen werden

![Abbildung zu „Kritische Meldungen“: Alert](/media/a11y/12-3142.png)

### Statusmeldungen

Eine Statusmeldung informiert über den aktuellen oder veränderten Zustand eines Systems oder einer Aktion, ohne dass unmittelbares Eingreifen erforderlich ist. Beispiele sind „Artikel zur Merkliste hinzugefügt“ oder „Audio zur Warteschlange hinzugefügt“. Statusmeldungen unterstützen die Orientierung, sind aber in der Regel nicht kritisch.

- Normale Statusmeldungen sollen in Ton und Gestaltung keine Dringlichkeit vermitteln.
- Beschreibungen sollten einfach formuliert sein und Hinweise darauf geben, ob etwas oder was nun zu tun ist.
- Fehlermeldungen kommen direkt zum Punkt, benennen Problem und nächste Handlungsmöglichkeit konkret (z.B. Beispiel: „E-Mail-Adresse fehlt“ statt „Es ist ein Fehler aufgetreten“)
- Überflüssige Einleitungen („Hinweis:“, „Achtung:“) werden vermieden, sofern sie keine zusätzliche Information tragen
- Technische Details werden nur dann angezeigt, wenn sie für die Lösung des Problems erforderlich sind
- Fokus wird in der Regel nicht verschoben

![Abbildung zu „Statusmeldungen“: Statusmeldungen](/media/a11y/12-3149.png)

### Sprache

Damit Inhalte korrekt verstanden (und von Screen Readern vorgelesen) werden können, müssen Sprache und Formate eindeutig und konsistent sein

- Dokument-/ Seiten­sprache muss korrekt gesetzt sein
- Wenn innerhalb eines Textes die Sprache wechselt (z. B. englische Fachbegriffe oder ganze Sätze), wird dieser Teil als eigene Sprache markiert (kein Muss)
- Datums-, Zeit- und Zahlenangaben werden in einem einheitlichen, korrekten deutschen Format angegeben bzw. dargestellt
