---
title: Interaktion und Bedienungshilfen
summary: "Anforderungen an interaktive Elemente und Touch Targets, die Tastaturbedienbarkeit sowie Umgang mit systemseitigen Bedienungshilfen."
category: Accessibility
order: 16
mark: "⇥"
updated: Mai 2026
source: "Figma ☞ ZDS Guidelines (WIP) / Foundations / Accessibility / Interaktion und Bedienungshilfen"
figma: https://www.figma.com/design/1BG47xGN5ygQ5eZdWSj6fV/%E2%98%9E-ZDS-Guidelines--WIP-?node-id=12-3162
---

## Interaktive Elemente u. Touch Targets

### Hintergrund

Interaktive Elemente müssen zuverlässig erreichbar und bedienbar sein.

### Touch Targets

Interaktive Flächen (Buttons, Links, Icons) sind so groß, dass sie auch auf Touch-Geräten sicher getroffen werden können. (Oder sind responsive → auf kleinen Devices größer, als auf großen Devices)

- Empfohlen wird eine Mindestgröße von 44 x 44 px, mindestens jedoch 24 x 24 px bei ausreichendem Abstand zu anderen Elementen.
- Kritische Aktionen (zB. “Löschen”) sollten nicht in einem sehr kleinen Target liegen.

### Abstand

Zwischen einzelnen interaktiven Elementen ist genügend Abstand vorzusehen, damit Fehlklicks bzw. Fehl-Taps vermieden werden.

Kleine Ziele (z.B. Icon-Buttons) werden nicht direkt nebeneinander platziert, wenn sie unterschiedliche oder kritische Funktionen auslösen.

### Erkennbarkeit

Interaktive Elemente sind klar als klick- bzw. tippbar erkennbar (z.B. durch Form, Farbe, Label, Fokus- und Hoverzustände)

Icons ohne Text werden nur eingesetzt, wenn die Funktion eindeutig ist und über ein aria-label benannt wird.

## Bedienungshilfen

### Systemeinstellungen

Betriebssysteme und Browser bieten Bedienungshilfen wie hohen Kontrast, vergrößerte Schrift oder reduzierte Bewegung.

Anwendungen sollen diese Einstellungen nicht überschreiben, sondern möglichst unterstützen (z.B. skalierbare Schriftgrößen).

### Tastatur

Interfaces lassen sich mithilfe einer Tastatur navigieren und scannen. Alle interaktiven Elemente (Links, Buttons, Formularelemente, Steuerelemente) sind mit der Tastatur erreichbar und bedienbar.

### Screenreader

Ein Screenreader gibt Inhalte als Sprache oder Braille aus und nutzt dafür Struktur, Rollen, Labels und Zustände aus dem DOM→.

### Fokus

Der Fokus markiert das Element, das aktuell per Tastatur aktiv ist. Das ist für das Auslesen von Interfaces notwendig.

### Fokusindikator

Der Fokusindikator ist die sichtbare Hervorhebung dieses Elements.

### Reduced Motion

Nicht notwendige bewegte Inhalte und Animationen werden reduziert oder ganz abgeschaltet.

## Tastaturbedienbarkeit

### Hintergrund

Tastaturbedienbarkeit ist eine zentrale Voraussetzung für barrierefreie digitale Produkte. Viele Personen sind dauerhaft oder situativ darauf angewiesen, Inhalte ohne Maus zu nutzen. Diese Personen bedienen Interfaces mit Tastatur oder Screenreader.

Tastaturbedienbarkeit bildet die Grundlage für Bedienungshilfen wie Screenreader oder der Sprachsteuerung.

Der Fokusindikator ist die sichtbare Hervorhebung des Elements, das aktuell den Tastaturfokus besitzt. Ein gut sichtbarer Fokus bildet dabei die Grundlage für die Orientierung auf der Seite.

### Anforderungen

Für die Bedienbarkeit mit einer Tastatur ist entscheidend, dass die Inhalte einer Anwendung oder Seite erreichbar und logisch navigierbar sind. Der Fokusindikator sollte stets sichtbar sein, um die Position auf der Seite zu visualisieren.

- **Erreichbarkeit** stellt sicher, dass alle interaktiven Elemente (z.B. Links, Buttons und Formularelemente) mit der Tastatur erreicht und bedient werden können.
- **Navigation** der Inhalte erfolgt über [etablierte Tastenkombinationen](https://webaim.org/techniques/keyboard/)
- **Fokusreihenfolge** folgt der logischen Lesereihenfolge (WCAG 2.4.3)
- **Fokus** zeigt die aktuelle Position und hebt das aktuell ausgewählte Element klar hervor (WCAG 2.4.7)

### Tastenkombinationen (Auszug)

Seiten werden mit der Tastatur in der Regel mit der Tab-Taste durchlaufen: Tab geht vorwärts, Shift + Tab rückwärts. Der Fokus springt dabei von einem interaktiven Element zum nächsten (z.B. Link, Button, Formularfeld).

Aktionen werden mit Eingabetaste oder Leertaste ausgelöst, z.B. bei Buttons oder Kontrollkästchen. In Elementgruppen wie Radiobuttons oder Menüs wird mit den Pfeiltasten zwischen den Optionen gewechselt.

Komponenten sollen diese etablierten Tastenmuster einhalten, damit Tastatur- und Screenreader-Nutzung erwartungskonform funktioniert.

![Schaubild: Tab: Vorwärts; +; Shift + Tab: Rückwärts; Enter + Space: Aktion auslösen](/media/a11y/12-3224.png)

### Tastaturbedienbarkeit prüfen

Die Tastaturbedienbarkeit ist in verschiedenen Browsern und auf unterschiedlichen Betriebssystemen zu prüfen. Je nach System ist ggf. eine Aktivierung der Tastatursteuerung erforderlich.

- MacOS: Tastatursteuerung in den Bedienungshilfen aktivieren
- Windows: Die Tastatursteuerung ist automatisch aktiv

Ohne aktivierte Tastatursteuerung ist der Test nicht aussagekräftig

Vorgehensweise:

- Mit der Tab-Taste durch die Seite bewegen
- Prüfen, ob alle interaktiven Elemente erreichbar sind und der Fokus sichtbar bleibt.
- Tastaturfallen ausfindig machen (Bereiche, in die der Fokus gelangt, aus denen aber nicht mehr mit Tastatur herausnavigiert werden kann)
- Mit den dokumentierten Tastenkombinationen (Eingabe, Leertaste, Pfeiltasten) Funktionen im Detail testen

### Sonderfälle

Die Bedienbarkeit einer Anwendung/Website sollte ebenfalls mit verschiedenen Zoomstufen (bis 200 %) und Fenstergrößen (z.B. 1280 x 960 px) erfolgen, da viele Seiten bei einer bestimmten Zoomstufe bzw. Fenstergröße auf die mobile Darstellung wechseln und Navigationselemente verschachtelt und u.U. nicht zugänglich sind.

- Navigationselemente dürfen bei kleineren Viewports nicht so verschachtelt werden, dass sie mit der Tastatur nicht mehr erreichbar sind (z. B. Off-Canvas-Menüs ohne Tastaturzugang)
- Die Tastaturbedienbarkeit muss auf allen Viewports (Desktop, Tablet, Mobile) gewährleistet sein.

## Fokusindikator

> **Fokus**
>
> Der Fokus bezeichnet das Element in der Oberfläche, das aktuell von der Tastatur oder einem Screenreader angesprochen wird. Nur das fokussierte Element reagiert auf Eingaben wie EINGABE oder LEERTASTE. Der sichtbare Fokusindikator zeigt an, welches Element gerade im Fokus steht.

Ein Fokusindikator ist die sichtbare Hervorhebung des gerade aktiven Elements: dieser zeigt an, welches Bedienelement aktuell den Tastaturfokus hat und als Nächstes ausgelöst werden kann.

Der Fokusindikator ist auf einer Website durch das Drücken der TAB-Taste erreichbar.

Folgende Regeln gelten für den Fokusindikator:

- Fokus ist immer sichtbar, wenn ein Element per Tastatur erreicht wird
- Kontrast Fokus vs. Hintergrund: mindestens 3:1.´
- Kontrast Fokus vs. umgebende Elemente: mindestens 3:1
- Bei Rahmen-Indikatoren: mind. 2 px Stickstärke

[BFIT Handreichung zum Fokusindikator](https://handreichungen.bfit-bund.de/barrierefreie-uie/0.4/fokusindikator.html#darstellung)

![Abbildung zu „Fokusindikator“: zeit.de / Artikel / Auslesereihenfolge](/media/a11y/12-3261.png)
