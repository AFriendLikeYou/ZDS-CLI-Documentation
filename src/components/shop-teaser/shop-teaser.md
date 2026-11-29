---
status: draft
summary: Angebot aus dem ZEIT Shop als Karte — Bild, Titel, kurzer Text und Knopf „Mehr erfahren“, alles ein Link. Steht im Karussell des Shops auf der Startseite.
a11y:
  - topic: Link
    text: Die ganze Karte ist ein Link; der Knopf ist nur ein span mit Aussehen eines Buttons, damit keine zwei Ziele ineinander liegen.
  - topic: Fokus
    text: Rahmen in focus-100 um die ganze Karte (focus-within).
  - topic: Bild
    text: alt="" – der Titel sagt, worum es geht.
---

## Steckbrief

### Andere Namen

ZEIT Shop, Shop-Karte, Produkt, Angebot, Produktbühne, `.teaser-shop` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Kiosk Item](kiosk-item): ein Heft am Kiosk, nur Titelseite und Name. [Teaser](teaser): Artikel. [Card](card): Test-Komponente des Pakets.

## Wann verwenden

- Als Folie im [Carousel](carousel) des ZEIT Shops auf der Startseite.

## Wann nicht

- Für Artikel oder Abos: dafür [Teaser](teaser) bzw. die Bausteine der Bestellstrecke.

## Entscheidungen und Verlauf

- 28.11.2026: aus `centerpage.css` von zeit.de übernommen (`.teaser-shop`) und mit dem Shop-Karussell der gespeicherten Startseite abgeglichen. Klassen umbenannt in `.z-shop-teaser`. Figma (❖ ZDS, Widgets: ZEIT Shop / _Card) zeigt dieselbe Karte mit grauem Knopf „Mehr erfahren“.
- Paket: „Mehr erfahren“ statt „Mehr Erfahren“ (Schreibweise); kein sichtbarer Fokus am Link selbst, weil die Karte ihn trägt.
