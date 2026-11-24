---
title: Farben und Kontraste
summary: "Farben und Kontraste steuern Orientierung, Hierarchie und Zustände im Interface."
category: Accessibility
order: 14
mark: "AA"
updated: Mai 2026
source: "Figma ☞ ZDS Guidelines (WIP) / Foundations / Accessibility / Farben und Kontraste"
figma: https://www.figma.com/design/1BG47xGN5ygQ5eZdWSj6fV/%E2%98%9E-ZDS-Guidelines--WIP-?node-id=12-2522
---

## Grundlegendes

### Hintergrund

Farben und Kontraste steuern Orientierung, Hierarchie und Zustände im Interface. Informationen werden nicht ausschließlich über Farbe vermittelt, sondern zusätzlich über weitere Mittel wie Text, Icons, Linien oder Muster. Ausreichend hohe Kontraste stellen sicher, dass Inhalte auch unter unterschiedlichen Sehbedingungen zuverlässig wahrgenommen werden.

### Farbe

Farbe muss für alle Nutzer:innen verständlich und lesbar eingesetzt werden. Sie dient der Orientierung, Hierarchie und Rückmeldung, ist aber niemals alleiniger Informationsträger. Farbige Zustände werden immer mit zusätzlichen Hinweisen kombiniert (z.B. Icons, Textlabels, Muster), damit Inhalte auch bei eingeschränktem Farbsehen erkennbar bleiben.

### Kontrast

Kontrast beschreibt den Helligkeitsunterschied zwischen Vorder- und Hintergrund. Für gute Lesbarkeit müssen Mindestwerte nach WCAG eingehalten werden:

- Fließtext und UI-Text: mindestens 4.5:1 (AA)
- Großer Text (ab ca. 18 pt / 24 px oder semibold): mindestens 3:1 (AA)
- Nicht-Text-Elemente (z.B. Icons, Bedienelemente): mindestens 3:1 gegenüber angrenzenden Flächen
- Höhere Kontrastanforderungen (AAA) können für spezielle Use Cases relevant sein.

![Schaubild: Lorem Ipsum sit dolor amet.; 13:1; AAA; 4,7:1; AA; 2,4:1; Fail](/media/a11y/12-2567.png)

Es gibt Tools und Plugins→, mit denen sich Kontraste überprüfen lassen.

### Häufige Fehler

Diese Fehler werden häufig gemacht:

- Zu geringer Kontrast zwischen Text und Hintergrund
- Information nur über Farbe vermittelt (z.B. „rote Felder sind Pflichtfelder“)
- Schlecht unterscheidbare Farben in Diagrammen oder Statusanzeigen

### Leitlinien

Fokusindikator

- Der Fokusindikator weist einen ausreichenden Kontrast zum Hintergrund und zur Umgebung auf (mindestens 3:1).
- Fokuszustände sind klar erkennbar und konsistent gestaltet (z.B. deutlich kontrastierender Focus-Rahmen)

Farbschema

- Das Farbschema reagiert auf System- und Browsereinstellungen (z.B. Light/Dark-Mode, hoher Kontrast) und bleibt unter diesen Bedingungen stabil.
- Vorder- und Hintergrundfarben werden sparsam und systematisch definiert, um Konflikte mit Systemfarben zu vermeiden.

Semantische Farben

- Zustandfarben (z.B. Fail/Error, Success, Warnung, Info) haben ausreichend Kontrast und werden nicht allein über Farbe kommuniziert (immer mit Icon oder Label)
- Rot/Grün-Kombinationen werden als alleinige Unterscheidungsmerkmale vermieden

### Ausnahmen

Für rein illustrative oder markenbezogene Inhalte (z.B. Fotos, Logos, Hero-Images) gelten die Kontrastvorgaben nicht unmittelbar. Sie sollten jedoch so eingesetzt werden, dass sie wichtige Informationen nicht überlagern oder verdecken.

## Praktische Anwendung

### Grafiken

Bei Diagrammen und Infografiken müssen sowohl der Kontrast als auch die Unterscheidbarkeit der Farben stimmen. Muster, Linien, direkte Beschriftungen oder Legenden unterstützen die Differenzierung, damit Informationen nicht ausschließlich über Farbe vermittelt werden.

Bei Kreisdiagrammen ist insbesondere darauf zu achten, dass angrenzende Segmente sich klar voneinander unterscheiden: entweder durch ausreichend unterschiedliche Farben, durch Konturlinien oder zusätzliche Muster.

> **Do**
>
> ![Do-Beispiel zu „Grafiken“: Senat; Farbschwäche](/media/a11y/12-2612.png)
>
> - Nicht-Text Inhalte enthalten einen ausreichenden Kontrast von min. 3:1.
> - Inhalt wird über mehrere Wege kommuniziert (z.B. Text u. Farbe)
> - Weiße Umrandungen ermöglichen die Abgrenzung der Elemente
>
> - Insb. bei der Verwendung mehrerer Farben, kann es sinnvoll sein die Flächen um weitere Differenzierungsmerkmale, etwa einer Textur, zu ergänzen.

> **Don’t**
>
> ![Don’t-Beispiel zu „Grafiken“: Senat; Farbschwäche](/media/a11y/12-2922.png)
>
> - Nutzung ähnlicher Farben erschweren ohne zusätzliche Informationen die Differenzierung

### Schrift und Farbe

Das Farbsystem soll mit hohen Kontrasteinstellungen von Browsern und Betriebssystemen kompatibel sein und unter diesen Bedingungen stabil funktionieren.

- Es wird ein ausreichendes Kontrastverhältnis zwischen Vorder- und Hintergrundfarben sichergestellt (insbesondere für Text und interaktive Elemente).
- Vom System oder Browser vorgegebene Farbschemata werden nicht überschrieben. Idealerweise werden möglichst wenige feste Vorder- und Hintergrundfarben definiert.

> **Tests in Browser und Betriebssystem**
>
> Firefox: Menü → Einstellungen → Sprachen und Erscheinungsbild → Farben → „Farben verwalten“ → Farbschema wählen und aktivieren
>
> Windows: Einstellungen → Barrierefreiheit → Kontrastdesigns → „Hoher Kontrast“
>
> macOS: Systemeinstellungen → Bedienungshilfen → Anzeige → „Farben invertieren“ bzw. weitere Kontrast-Optionen
