---
status: draft
summary: "Abschnitt einer Seite in der Inhaltsbreite von zeit.de, mit Überschrift; zwischen zwei Abschnitten steht eine Linie mit festem Abstand."
a11y:
  - topic: Gliederung
    text: Ein <section> mit Überschrift (h2 oder h3) und aria-labelledby; so erscheint der Abschnitt in der Überschriften-Navigation und als benannter Bereich.
  - topic: Reihenfolge
    text: Die Überschrift steht vor dem Inhalt; die Linie ist rein grafisch (::before) und wird nicht vorgelesen.
---

## Steckbrief

### Andere Namen

Abschnitt, Bereich, Block, Modul, Region, Area, `.cp-area`, `.headed-meta` (Klassen auf zeit.de)

### Nicht verwechseln mit

[Box](box): ein hervorgehobener Kasten im Text. [Grid](grid): mehrere Bausteine nebeneinander innerhalb eines Abschnitts.

## Wann verwenden

- Für jeden inhaltlichen Block einer Seite: Teaser-Liste, Themen, Newsletter, häufige Fragen.
- Wide, wenn Inhalt die ganze Seitenbreite braucht (große Bilder); bleed für ein Karussell (Überschrift und Linie bleiben in der Inhaltsbreite); content für alles andere.

## Wann nicht

- Für einen Hinweis im Fließtext: dafür die [Box](box) oder die [Notice Box](notice-box).
- Als Kasten mit Fläche oder Rahmen: Der Abschnitt trennt mit Abstand und Linie, nicht mit einer Fläche.

## Im Code einbinden

- Den Inhalt an die Stelle des Kommentars in .z-section__body setzen.
- Kein eigener Container mit max-width und margin: auto; die Breite kommt von hier.
- Abstand zwischen Abschnitten nicht selbst setzen: Die Linie mit --z-ds-space-teaser kommt von selbst. Folgt ein Abschnitt ohne Überschrift (headed: false), steht nur der Abstand, keine Linie.
- Bei mehreren Abschnitten je Seite eine eigene headingId.

### So und so nicht

- **So:** Abstand und Linie zwischen Abschnitten der Section überlassen. **Nicht:** eigener margin an .z-section oder ein Stack um mehrere Abschnitte. Sonst stimmt der Abstand nicht mehr mit zeit.de überein oder verdoppelt sich (wird nicht geprüft).
- **So:** Abschnitte mit Linie und Abstand trennen. **Nicht:** Hintergrund, Rahmen oder Schatten am Abschnitt. Sonst wird die Seite eine Spalte aus Kästen, die es auf zeit.de nicht gibt (Fehler `style/restyle-component`).
- **So:** ein Karussell in einer Section mit width: bleed. **Nicht:** in einer Section mit content oder wide. Sonst werden die Folien doppelt eingerückt (Hinweis `carousel/section-bleed`).
- **So:** width: content, solange der Inhalt nicht die ganze Seite braucht. **Nicht:** wide oder full, damit es großzügiger wirkt. Sonst springen die Kanten von Abschnitt zu Abschnitt, und mit full klebt der Text am Bildschirmrand (wird nicht geprüft).
- **So:** Aufmacher und die Standard-Teaser darunter in einer Section. **Nicht:** jeden Teaser oder den Aufmacher in eine eigene Section. Sonst steht eine Linie dazwischen, die zeit.de nicht hat (wird nicht geprüft).
- **So:** headed: false nur in den Fällen unten. **Nicht:** einen neuen Inhalt ohne Überschrift. Sonst fehlt er in der Überschriften-Navigation, und die Linie davor entfällt (wird nicht geprüft).

### Ohne Überschrift (headed: false)

Erlaubt nur, wo die Seitenüberschrift oder der vorige Abschnitt den Inhalt schon benennt, so wie in den Vorlagen:

- Der Aufmacher-Bereich am Anfang der Ressortseite: breiter Teaser und Standard-Teaser darunter (`ressort`).
- Blättern am Ende, an den Abschnitt davor angeschlossen (`ressort`, `archive`).
- Ein Hinweis direkt unter dem Page Header (`account-settings`).
- Der einzige Inhalt, den der Seitenkopf benennt: Newsletter-Liste unter dem Bildkopf (`newsletter`), Heftübersicht (`archive`), Suchformular und Treffer unter der Suchüberschrift (`search`).
- Ein Karussell direkt unter dem Aufmacher, das über `label` benannt ist (`podcasts`).

## Entscheidungen und Verlauf

- 27.11.2026: aus dem zeit.de-CSS übernommen. Auf zeit.de hängt die Linie an `main > * + *`, hier am Abschnitt (`.z-section + .z-section`), damit sie auch außerhalb der Centerpage gilt.
