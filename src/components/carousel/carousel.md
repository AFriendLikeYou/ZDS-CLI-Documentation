---
status: draft
summary: "Folien in einer waagrechten Reihe zum Wischen, wie die Karussells auf zeit.de: mit Einrasten, Verläufen an den Rändern und zwei Knöpfen zum Blättern."
a11y:
  - topic: Name und Rolle
    text: Ein Bereich (role="region") mit aria-roledescription „Karussell“ und einem Namen (label), meist die Überschrift des Bereichs.
  - topic: Bedienung
    text: Die Reihe ist mit der Tastatur erreichbar (tabindex="0") und lässt sich mit den Pfeiltasten scrollen; die Knöpfe „Zurück“ und „Weiter“ zeigen per aria-controls auf die Reihe und sind am Anfang bzw. Ende gesperrt.
  - topic: Bewegung
    text: Kein automatisches Weiterlaufen. Weiches Scrollen nur, wenn das System keine reduzierte Bewegung verlangt.
---

## Steckbrief

### Andere Namen

Karussell, Slider, Galerie zum Wischen, Bildergalerie, Teaser-Reihe, `zon-carousel` (Element auf zeit.de)

### Nicht verwechseln mit

[Grid](grid): alle Bausteine sichtbar in Spalten, ohne Wischen.

## Wann verwenden

- Für eine Reihe gleichartiger Teaser, von denen nur einige auf einmal sichtbar sein müssen: Videos, Podcasts, Titelseiten (Variante kiosk).
- Als Bildergalerie im Artikel (Variante gallery): ein Bild über die ganze Breite, darüber „1/N“ und die Knöpfe; die Folien sind Gallery Images.
- Unter einer Bereichs-Überschrift ([Section](section)), die sagt, was in der Reihe steht.

## Wann nicht

- Für Inhalte, die alle gesehen werden müssen: Was nicht sichtbar ist, wird selten angeschaut. Dafür ein [Grid](grid) oder Teaser untereinander.
- Für weniger als drei Folien.
- Für Teaser in den Layouts standard, list, wide oder tile: Als Folien gehen nur Teaser mit layout=poster oder posterTiny, Kiosk Items, Gallery Images und Shop Teaser. Andere Teaser untereinander oder in ein [Grid](grid).

## Im Code einbinden

- Die Folien direkt in .z-carousel__scroll-container setzen, je ein Baustein (etwa ein Teaser mit layout=poster).
- carousel.js (in behaviors.js) schaltet die Knöpfe und Verläufe; ohne Skript lässt sich die Reihe weiter wischen und scrollen.
- Je Seite eine eigene id.

## Entscheidungen und Verlauf

- 29.11.2026: `zds render` füllt Behälter selbst (MCP `children`, CLI `--inner`). Vorher kam das Karussell ohne Folien, und Agenten setzten die Teaser von Hand hinein.
- 28.11.2026 (Audit, Entscheidung Sören): Die id-Eigenschaft heißt in allen Komponenten `id` (vorher ein eigener Name). Steht die Komponente zweimal auf einer Seite, braucht jede eine eigene `id`.
- 28.11.2026: aus zon-carousel.css von zeit.de übernommen, nach der gespeicherten Video-Seite. Die Punkte unter der Reihe und das automatische Weiterlaufen sind weggelassen; die Knöpfe stehen im Markup statt per Skript erzeugt.
- 28.11.2026: Variante gallery nach [variant=gallery][view-mode=single] der Podcast-Folge: Steuerbereich mit Zähler vor den Folien, ab 48em höchstens 41,25rem breit.
- 28.11.2026: Pfeile arrow-left/arrow-right (mit Schaft) statt chevron, Zähler „1/16“ ohne Leerzeichen, beides wie in Figma (Slider / Carousel Controls).
