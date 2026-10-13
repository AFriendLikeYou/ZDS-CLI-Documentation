---
status: draft
summary: "Kurze Rückmeldung am Fensterrand, nachdem etwas passiert ist: gespeichert, gemerkt, fehlgeschlagen."
a11y:
  - topic: Ansage
    text: "Die Meldung liegt als Popover im Top-Layer; das wird nicht verlässlich vorgelesen. notification.js sagt die Nachricht deshalb zusätzlich über eine Live-Region an (aria-live=\"polite\")."
  - topic: Schließen
    text: 'Natives <button> mit aria-label="Hinweis schließen"; das Kreuz selbst ist aria-hidden.'
  - topic: Fokus
    text: Die Meldung nimmt keinen Fokus, die Leserichtung bleibt, wo sie war. Der Schließen-Knopf ist per Tab erreichbar.
  - topic: Zeit
    text: "Der Countdown schließt nach 4 Sekunden und pausiert nicht bei Maus oder Fokus. Wer langsamer liest, verpasst die Meldung — deshalb nur für Bestätigungen ohne Link."
  - topic: Kontrast
    text: "Warnung im hellen Modus 1,3 : 1 (weiß auf Gelb), Erfolg im dunklen Modus 4,0 : 1; nötig sind 4,5 : 1. Info und Fehler erfüllen es in beiden Modi."
  - topic: Bewegung
    text: Einblenden in 180 ms; prefers-reduced-motion schaltet die Bewegung ab.
---

## Wann verwenden

- Als Bestätigung nach einer Handlung: „Zur Merkliste hinzugefügt“, „Einstellungen gespeichert“.
- Für Fehler, die keine Eingabe blockieren: „Verbindung unterbrochen, bitte erneut versuchen“.

## Wann nicht

- Für Fehler in einem Formular: die stehen direkt am Feld.
- Für Inhalte, die man lesen muss, bevor es weitergeht: dafür ein Dialog.
- Für Werbung oder Hinweise, die niemand ausgelöst hat.

## Häufige Fragen

**Woher kommt das Markup?**
Aus den Klassen im zeit.de-CSS abgeleitet. Das Paket ruft keine Seiten von zeit.de ab; ob die Produktion genau dieses Markup schreibt, ist nicht nachgemessen. Deshalb steht die Komponente noch auf „Entwurf“.

**Was ist mit z-toast-bottom?**
zeit.de hat dafür eine ältere, zweite Umsetzung (z-toast-bottom, z-toast-inline) mit fast denselben Aufgaben. Dokumentiert ist hier nur die neuere Notification; die beiden sollten zusammengeführt werden.

**Wie zeige ich eine Meldung?**
Markup erzeugen (`npx zds render notification --set nachricht="Gespeichert"`), ins Dokument setzen und `zeigeNotification(element)` aus notification.js aufrufen. Das Skript öffnet das Popover, sagt die Nachricht an und startet den Countdown, falls gesetzt.

**Was ist z-notification-inline?**
Die kleine Schwester ohne feste Position: ein Hinweis direkt an einem Element, etwa „Link kopiert“ neben dem Teilen-Knopf.
