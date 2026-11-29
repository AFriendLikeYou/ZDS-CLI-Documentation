---
status: draft
summary: Klebende Leiste auf der Seite einer Ausgabe im Archiv — links die Ausgabe mit kleiner Titelseite, die ein Menü mit weiteren Ausgaben öffnet, rechts „Inhalt“ mit dem Inhaltsverzeichnis nach Ressorts.
a11y:
  - topic: Rolle
    text: Ein nav mit Namen „Ausgabennavigation“; die Menüs sind Popover mit schlichten Listen und Namen (Ausgaben, Inhaltsverzeichnis).
  - topic: Knöpfe
    text: Buttons mit popovertarget und aria-expanded (setzt volume-navbar.js); „Inhalt“ behält seinen Namen, auch wenn auf dem Handy nur das Symbol zu sehen ist.
  - topic: Aktuelle Ausgabe
    text: Im Menü mit aria-current="page" und Häkchen.
  - topic: Tastatur
    text: Escape und ein Klick daneben schließen die Menüs (Popover des Browsers); ein Sprung zu einem Ressort schließt das Inhaltsverzeichnis.
---

## Steckbrief

### Andere Namen

Ausgabenleiste, Ausgabennavigation, Ausgabe wählen, Inhaltsverzeichnis, Inhalt der Ausgabe, Ressorts der Ausgabe, `.volume-navbar`, `.slim-volume`, `.navbar-teaser` (Klassen auf zeit.de)

### Nicht verwechseln mit

[Volume Header](volume-header): der Kopf der Ausgabe mit Titelseite und Titelthema. [Date Picker](date-picker): wählt einen Jahrgang. [Header](header): Kopf der ganzen Seite.

## Wann verwenden

- Auf der Seite einer Ausgabe im Archiv, direkt unter dem [Volume Header](volume-header); sie klebt beim Scrollen oben.

## Wann nicht

- Auf der Übersicht eines Jahrgangs: dafür [Date Picker](date-picker) und [Volume Overview](volume-overview).

## Entscheidungen und Verlauf

- 28.11.2026: aus `volume-navbar.css` von zeit.de übernommen und mit der Seite der Ausgabe 51/2026 abgeglichen. Klassen umbenannt: `.volume-navbar` heißt hier `.z-volume-navbar`, `.slim-volume` heißt `.z-volume-navbar__volume`, `.navbar-teaser` heißt `.z-volume-navbar__teaser`. Das Beispiel zeigt eine Auswahl: vier Ausgaben und drei Ressorts.
- Paket: schlichte Listen statt `role="menu"` und `menuitem` (ohne Pfeiltasten-Bedienung wäre das Menü-Muster falsch); Kicker und Titel als span statt `p role="heading"`; der Zustand des Knopfs über `aria-expanded` statt `--toggled`; das Öffnen über `:popover-open` und `max-height`, die Lage per `volume-navbar.js`. Hover nur bei Geräten mit Maus.
