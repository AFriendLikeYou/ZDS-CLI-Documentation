---
status: draft
summary: Kurzer Text in Serifenschrift auf Übersichtsseiten, meist mittig unter dem Seitenkopf — etwa „Abonnieren Sie hier die Newsletter der ZEIT.“ Auch mit fetter Titelzeile oder als Liste.
a11y:
  - topic: Struktur
    text: Absätze und Listen in echtem HTML (p, ul). Der Titel ist eine fette Zeile, keine Überschrift.
  - topic: Links
    text: Mit feiner Linie unten, nicht nur über die Farbe erkennbar; im Hover rot.
  - topic: Ausrichtung
    text: Mittig nur für kurze Texte; längere Texte links ausrichten, sie lesen sich so leichter.
---

## Steckbrief

### Andere Namen

Einleitung, Intro, Fließtext, Textmodul, `.markup` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Box](box): hervorgehobener Hinweis im Artikel. Der Text im Artikel selbst gehört zur Layout-Komponente des Artikels.

## Wann verwenden

- Als Einleitung unter dem Kopf einer Übersichtsseite, zum Beispiel unter dem [Image Header](image-header) der Newsletter-Seite.
- Für kurze Textabschnitte zwischen Teaser-Bereichen.
- Aufklappbar (`collapsible=true`) für die Kernpunkte einer Themenseite, wenn sie länger werden können: Ein [Wrappable](wrappable) im Text Block klappt auf rund sechs Zeilen zu.

## Wann nicht

- Für Artikeltext: Den setzt die Layout-Komponente des Artikels.
- Für Hinweise, die auffallen sollen: dafür [Box](box) oder [Notice Box](notice-box).

## Entscheidungen und Verlauf

- 30.11.2026: `collapsible` nach der Themenseite: `.markup` außen, darin `.wrappable` um `.markup__text`. Vorher stand der ganze Text Block im Wrappable und schrumpfte bei kurzem Text auf die Textbreite.
- 28.11.2026: aus `markup.css` von zeit.de übernommen und mit der gespeicherten Newsletter-Seite abgeglichen. Klassen umbenannt: `.markup` heißt hier `.z-text-block`, `.markup__text` heißt `.z-text-block__text`, die Ausrichtungen `--left` und `--right` bleiben.
- Paket: Die Titelfarbe (`--z-ds-color-text`, auf zeit.de nirgends definiert) ist `text-100`; der Listenpunkt (`--z-color-60--beyond`, hell #99999c) ist `text-40`. Link-Reset und Abschalten der Übergänge bei „Bewegung reduzieren“ ergänzt.
- Die Schrift FranziskaWebPro liegt nicht vor; der Stapel fällt auf Georgia zurück, wie auf zeit.de vorgesehen.
