---
title: Technischer Hintergrund
summary: "Die technische Umsetzung legt fest, wie Inhalte „unter der Haube“ aufgebaut sind. Für Barrierefreiheit ist das genauso wichtig wie Layout und Text, weil Screenreader, Tastatur und andere Hilfsmittel genau auf diese Struktur zugreifen."
category: Accessibility
order: 17
mark: "</>"
updated: Mai 2026
source: "Figma ☞ ZDS Guidelines (WIP) / Foundations / Accessibility / Technik"
figma: https://www.figma.com/design/1BG47xGN5ygQ5eZdWSj6fV/%E2%98%9E-ZDS-Guidelines--WIP-?node-id=12-1912
---

## Struktur

### ELI5

Eine Webseite besteht nicht nur aus dem, was zu sehen ist, sondern auch aus einer unsichtbaren Struktur im Hintergrund.

- Im **Code** wird festgelegt, welche Elemente es gibt: Überschriften, Absätze, Bilder, Buttons, Formulare usw.
- Der **Browser** baut daraus eine Art Baumstruktur, das sogenannte DOM (Document Object Model). Man kann sich das wie ein Inhaltsverzeichnis vorstellen: Seite → Bereich → Abschnitt → Element
- Jedes Element hat dabei eine **Rolle** im Code (z.B. `role="button`"), die sagt, wofür es da ist.

Diese Struktur und Rollen sind entscheidend für Barrierefreiheit, weil sie bestimmen:

- in welcher Reihenfolge Inhalte (vor-)gelesen werden
- wie die Tastatur und Screenreader sich durch die Seite bewegen
- und welche Elemente als Navigation, Inhalt oder Bedienelement erkannt werden.

Für Barrierefreiheit ist deshalb nicht nur wichtig, wie etwas aussieht, sondern auch, welches `Rolle` ein Element im Code hat und an welches Stelle es im DOM→ steht.

### Überschriftenhierarchie

Überschriften geben einer Seite ihre inhaltliche Gliederung. Sie helfen Menschen und Screenreadern, schnell zu erkennen, worum es auf einer Seite geht und wie Inhalte zueinander stehen. Für Überschriften werden im Code die Rollen H1 – H6 vergeben.

- Pro Seite wird eine H1 verwendet, die das Hauptthema beschreibt.
- Untergeordnete Bereiche nutzen H2, H3 usw. in einer logischen Reihenfolge (keine Sprünge von H1 direkt zu H4)
- Überschriften haben nicht nur optisch (größer, fett) einen Purpose, sondern werden außerdem mit echten Heading-Elementen ausgezeichnet

> **Do**
>
> ![Do-Beispiel zu „Überschriftenhierarchie“: H5](/media/a11y/12-1935.png)
>
> Inhaltliche Gliederung über absteigende semantische und optische Differenzierung.
>
> Die Reihenfolge gilt insb. für SEO. Im Design können anstelle von Hierarchiestufen feste Größen und Anwendungsrichtlinen festgelegt werden. Das verhindert, dass Hierarchien im Design und in der Entwicklung verwechselt werden.

> **Don’t**
>
> ![Don’t-Beispiel zu „Überschriftenhierarchie“](/media/a11y/12-1961.png)
>
> Fehlende Hierarchie durch Sprünge zwischen den Hierarchiestufen sind nicht zulässig.

### Auslesereihenfolge

> **DOM**
>
> DOM steht für Document Object Model. Es beschreibt die strukturierte Darstellung einer Webseite im Browser: in welcher Reihenfolge und Hierarchie Elemente (Überschriften, Absätze, Buttons usw.) im Code stehen und wie sie miteinander verschachtelt sind. Screenreader und Tastatur­steuerung orientieren sich an dieser DOM-Struktur.

Der DOM legt fest, in welcher Reihenfolge Inhalte im Code stehen. Diese Reihenfolge bestimmt, wie Screenreader und Tastatur durch die Seite gehen.

- Die visuelle Reihenfolge der Inhalte entspricht nach Möglichkeit der Reihenfolge im DOM
- Die Tab-Reihenfolge folgt der natürlichen Lesereihenfolge. Künstliche Sprünge über `tabindex` werden vermieden
- Elemente, die visuell verborgen, aber für Screenreader relevant sind (z.B. „Zum Inhalt springen“), werden gezielt und sparsam eingesetzt.

![Abbildung zu „Auslesereihenfolge“: zeit.de / Artikel / Auslesereihenfolge](/media/a11y/12-1984.png)

> **Fokus**
>
> Bei der Tastaturbedienung wird der Fokus mittels TAB immer zur nächsten Interaktionsfläche bewegt und folgt dabei einer **logischen Reihenfolge**.

### Screenreader-Unterstützung

Screenreader lesen nicht „Pixel“, sondern Struktur, Rollen, Texte und Zustände aus. Sie sind auf klare Semantik und gut gepflegte Attribute angewiesen.

- Relevante Inhalte sind programmatisch erkennbar: sinnvolle Rollen, Labels, Alternativtexte und Zustände.
- dynamische Meldungen (z.B. Alerts) werden als Live-Regionen ausgezeichnet, damit sie automatisch vorgelesen werden können.

## Semantik

### Hintergrund

Semantik beschreibt, was ein Element ist, nicht allein, wie es aussieht. Eine saubere semantische Struktur ist die Grundlage dafür, dass Hilfsmittel Inhalte korrekt erkennen und vorlesen.

- Inhalte werden mit passenden HTML-Elementen ausgezeichnet, z.B. Listen, Tabellen, Zitate, Buttons
- wichtige Bereiche einer Seite werden über Landmarks und Rollen gekennzeichnet (z.B. `header`, `nav`, `main`, `footer`)
- Interaktive Elemente werden als solche umgesetzt (z.B. `button` statt klickbares `div`), damit sie für Tastatur und Screenreader erkennbar sind.
