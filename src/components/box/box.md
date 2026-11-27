---
status: draft
summary: "Hervorgehobener Kasten im Artikel für Hinweise, die Leserinnen und Leser zusätzlich wissen sollten."
a11y:
  - topic: Überschrift
    text: "Der Titel ist eine Überschrift (Standard H3). Die Ebene so wählen, dass sie eine Stufe unter der Zwischenüberschrift liegt, in der die Box steht; so finden Screenreader die Box als Sprungmarke."
  - topic: Schließen
    text: 'Natives <button> mit aria-label="Hinweis schließen"; das Kreuz selbst ist aria-hidden.'
  - topic: Kontrast
    text: "Der Text liegt auf der Fläche background-10. Der Kontrast ist noch nicht nachgemessen, vor der Freigabe in hellem und dunklem Modus prüfen."
---

## Steckbrief

### Andere Namen

Infokasten, Kasten, Infobox

### Nicht verwechseln mit

[Notice Box](notice-box): kurzer Zusatz ohne Titel und ohne Schließen-Knopf. [Toast Message](toast-message): Rückmeldung nach einer Handlung.

## Wann verwenden

- Für einen Hinweis im Artikel, der aus dem Fließtext herausgehoben wird: „Gut zu wissen“, Hinweise zur Recherche, Quellen oder Methode.
- Für Zusatzinformationen, die man auch überspringen kann.

## Wann nicht

- Für eine Rückmeldung nach einer Handlung („Gespeichert“): dafür die [Toast Message](toast-message).
- Für einen kurzen Zusatz ohne Titel und ohne Schließen-Knopf: dafür die [Notice Box](notice-box).
- Für Warnungen, die die ganze Seite betreffen: dafür gibt es noch keine Komponente.
- Für Pflichtinformationen, ohne die der Artikel nicht verständlich ist: die gehören in den Text.

## Häufige Fragen

**Merkt sich die Box, dass sie geschlossen wurde?**
Nein. Der Knopf ist nur Markup; Ausblenden und Merken müsste die Seite selbst übernehmen.

## Entscheidungen und Verlauf

**Wo kommt das Markup her?**
Das CSS stammt aus einer lokalen Kopie des zeit.de-Stylesheets (Stand Februar 2026). Das Markup ist aus den Klassen abgeleitet und nicht an der Produktion nachgemessen. Deshalb steht die Komponente auf „Entwurf“.

Ob Box und Notice Box zusammengeführt werden, ist offen. Die Box kommt aus dem Stylesheet von zeit.de, die Notice Box ist neu im Paket.

Im ZDS-Figma gibt es keine Box (Stand 25.11.2026). Das Schließen-Kreuz folgt deshalb dem Modal aus Figma: 18 px in Text/70, im Hover Text/100.
