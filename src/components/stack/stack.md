---
status: draft
summary: "Bausteine untereinander oder in einer Reihe nebeneinander, mit festem Abstand aus der Skala: Schalter, Formularzeilen, Knopfreihen."
a11y:
  - topic: Reihenfolge
    text: Rein räumlich; die Reihenfolge im Markup bleibt die Lesereihenfolge.
---

## Steckbrief

### Andere Namen

Stapel, untereinander, nebeneinander, Knopfreihe, Liste mit Abstand, VStack, HStack, Cluster, Formularzeilen

### Nicht verwechseln mit

[Grid](grid): Bausteine nebeneinander. [Section](section): Abschnitt mit Überschrift und Linie.

## Wann verwenden

- Mehrere Bausteine untereinander innerhalb eines Abschnitts: Einstellungen mit Schaltern, ein Formular aus Feld, Häkchen und Knopf.
- Mit stretch, wenn Felder die ganze Breite füllen sollen.
- Horizontal für eine Reihe kleiner Bausteine, etwa Hauptknopf und leiser Knopf nebeneinander; bricht um, wenn der Platz fehlt.

## Wann nicht

- Für gleich breite Spalten nebeneinander: dafür das [Grid](grid).
- Für den Abstand zwischen Abschnitten: den setzt die [Section](section) selbst.

## Im Code einbinden

- Kein eigenes display: flex mit flex-direction: column und gap; der Abstand kommt aus gap.

### So und so nicht

- **So:** Felder, Schalter und Knöpfe in einen Stack. **Nicht:** eigenes display: flex mit flex-direction: column und gap. Sonst liegen die Abstände neben der Skala (Hinweis `style/own-layout`).
- **So:** Teaser direkt untereinander in den Abschnitt. **Nicht:** mehrere Teaser in einen Stack. Jeder Teaser bringt seinen Abstand mit, zwischen zwei Teasern im Stack verdoppelt er sich (Hinweis `stack/no-teasers`). Ein einzelner Teaser mit Tag oder Button darunter als Kachel ist erlaubt.
- **So:** gap nach Nähe wählen: small für Feld und Häkchen, medium für Formularzeilen, large zwischen eigenständigen Blöcken. **Nicht:** eigene margins an den Kindern. Sie kommen zum gap dazu, und man sieht nicht mehr, was zusammengehört (nur feste Werte meldet `style/fixed-spacing`).
- **So:** zwei Knöpfe als Stack mit direction: horizontal. **Nicht:** ein Grid mit halves. Dort wird jeder Knopf so breit wie seine Spalte (wird nicht geprüft).
- **So:** Bausteine, die sich selbst mittig setzen (etwa der Date Picker), direkt in den Abschnitt oder in `<main>`. **Nicht:** in einen Stack. Ihr margin: auto lässt sie dort auf Textbreite schrumpfen (wird nicht geprüft).

## Entscheidungen und Verlauf

- 27.11.2026: neu im Paket. In den Agenten-Tests haben Agenten für Einstellungen und Formulare jedes Mal ein eigenes „.stack“ geschrieben. Auf zeit.de gibt es keine eigene Klasse dafür; die Abstände stammen aus der Skala.
