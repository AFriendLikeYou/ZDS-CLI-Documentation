---
status: draft
summary: Kasten eines Partners auf der Startseite — Stellenmarkt (Berufsfelder, mit academics) oder Studiengänge (HeyStudium); Überschrift, Karten mit Links in zwei bzw. vier Spalten und die Logos der Partner.
a11y:
  - topic: Rolle
    text: Ein aside, benannt durch seine Überschrift (aria-labelledby); die Karten stehen in einer Liste.
  - topic: Links
    text: Jede Karte ist ein Link mit dem Namen des Fachs; Lupe und Pfeil sind schmückend (aria-hidden).
  - topic: Logos
    text: SVG mit role="img" und aria-label („ZEIT ONLINE Stellenmarkt“, „academics“, „HeyStudium – Studienorientierung von DIE ZEIT“).
  - topic: Fokus
    text: Rahmen in der Partnerfarbe um die Karte, nur bei Tastaturbedienung (focus-visible).
  - topic: Kontrast
    text: Die lila Überschrift von HeyStudium (#8578e6) erreicht auf background-10 nur etwa 3,1 zu 1 und gilt damit nur als große Schrift (22 px fett).
---

## Steckbrief

### Andere Namen

Stellenmarkt, Jobsuche, Jobangebote, Stellenangebote, academics, Studiengänge, Studiengang finden, Studienorientierung, HeyStudium, Partner-Widget, `.joblisting`, `.studylisting` (Klassen auf zeit.de)

### Nicht verwechseln mit

[Shop Teaser](shop-teaser): ein Angebot aus dem ZEIT Shop. [Topicbox](topicbox): weiterführende Artikel zu einem Thema.

## Wann verwenden

- Auf der Startseite, zwischen den Bereichen, für den Stellenmarkt (`partner=jobs`) oder die Studienorientierung (`partner=studies`).

## Wann nicht

- Für Artikel oder Themen der Redaktion: dafür [Teaser](teaser) oder [Topicbox](topicbox).
- Für Werbung anderer Anbieter: Die Logos und Farben gehören zu den Partnern der ZEIT.

## Entscheidungen und Verlauf

- 28.11.2026: neu nach Figma (❖ ZDS, Widgets: „ZEIT ONLINE Stellenmarkt“, „HeyStudium“). Auf zeit.de baut ein Skript die Kästen aus JSON in der Seite (`.joblisting`, `.studylisting`), ein Stylesheet lag nicht vor; die Berufsfelder, Fächer und Links stammen aus der gespeicherten Startseite.
- Die Logos sind aus Figma als SVG übernommen (Koordinaten auf eine Nachkommastelle gerundet) und liegen als `src/foundations/logo-*.svg`; im Sprite heißen sie `svg-logo-zeit-online-stellenmarkt`, `svg-logo-academics` und `svg-logo-heystudium`. Graue Logos in `currentColor`, HeyStudium in seiner Farbe.
- Paket: Die Partnerfarben sind Markenfarben ohne Token und stehen als `--z-partner-listing-accent` am Kasten. Die Überschrift von HeyStudium nennt die Schrift ABC Ginto Nord, die das Paket nicht mitbringt; ohne sie gilt die Schrift der Seite. Hover nur bei Geräten mit Maus.
