---
status: ready
summary: Schlagwort-Link auf eine Themenseite — als umrandete Marke, damit eine Reihe davon als Gruppe lesbar bleibt.
a11y:
  - topic: Rolle
    text: Link (<a href>) — die Marke führt immer auf eine Themenseite.
  - topic: Kontrast
    text: "#69696c auf Weiß 5,47 : 1 (AA); im Hover #252525 auf #eeeeee 13,21 : 1 (AAA)."
  - topic: Fokus
    text: 2px-Outline in focus-100 bei :focus-visible (so in der Produktion).
  - topic: Zielgröße
    text: 26px hoch — unter der Empfehlung von 44px; als Reihe mit Abstand setzen.
---

## Steckbrief

### Andere Namen

Schlagwort, Thema, Themen, Themen-Link, Themen-Links, Themenlinks

### Nicht verwechseln mit

[Tag](tag): markiert nur und lässt sich nicht anklicken. [Page Shortcut](page-shortcut): springt zu einer verwandten Seite.

## Wann verwenden

- Zur Verschlagwortung am Ende eines Artikels — der typische Einsatz auf zeit.de.
- Als Reihe: Mehrere Marken nebeneinander lesen sich als Themenblock.

## Wann nicht

- Für eine Aktion: dafür ein [Button](button) oder [Text Button](text-button); ein Topic ist immer ein Link.
- Als Status- oder Zähl-Marke.
- Als Filter-Umschalter in einer Liste.

## Häufige Fragen

**Warum wirkt der Hover nicht?**
Die Produktion setzt Hover und Fokus nur an `a.z-topic`. Auf einem `<span>` oder `<button>` bleibt die Marke starr — `zds check` meldet das.

## Entscheidungen und Verlauf

**Woher stammen die Werte?**
Wörtlich aus dem Stylesheet von zeit.de. Die frühere Doku hatte sie am gerenderten Element gemessen und dabei eine andere Rahmenfarbe und einen angeblich fehlenden Fokus-Rahmen notiert; beides stimmte nicht.
