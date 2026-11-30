---
status: draft
summary: "Kurze Rückmeldung am Fensterrand, nachdem etwas passiert ist: gespeichert, gemerkt, fehlgeschlagen."
a11y:
  - topic: Ansage
    text: "Die Meldung liegt als Popover im Top-Layer; das wird nicht verlässlich vorgelesen. toast-message.js sagt die Nachricht deshalb zusätzlich über eine Live-Region an (aria-live=\"polite\")."
  - topic: Schließen
    text: 'Natives <button> mit aria-label="Hinweis schließen"; das Kreuz selbst ist aria-hidden.'
  - topic: Fokus
    text: Die Meldung nimmt keinen Fokus, die Leserichtung bleibt, wo sie war. Der Schließen-Knopf ist per Tab erreichbar.
  - topic: Zeit
    text: "Der Countdown schließt nach 4 Sekunden und pausiert nicht bei Maus oder Fokus. Wer langsamer liest, verpasst die Meldung — deshalb nur für Bestätigungen ohne Link."
  - topic: Kontrast
    text: "Warnung im hellen Modus 1,3 : 1 (weiß auf Gelb), Erfolg im dunklen Modus 4,0 : 1; nötig sind 4,5 : 1. Info und Fehler erfüllen es in beiden Modi."
  - topic: Tastatur und Fokus (in Figma beschrieben, im Code offen)
    text: "Figma: Die Meldung nimmt nie den Fokus. Beim Schließen geht der Fokus zurück zum Auslöser, nach „Rückgängig“ auf das wiederhergestellte Element. Escape schließt die Meldung, in der der Fokus liegt. Im Code fehlt Escape noch, ebenso die Rückgabe des Fokus."
  - topic: Ansage (in Figma beschrieben, im Code offen)
    text: "Figma: Angesagt werden Nachricht und Action, nicht das Kreuz und nicht das Icon. Fehler mit role=\"alert\" und sofort, alles andere mit role=\"status\" und höflich. Der Container steht schon beim Laden im DOM. Im Code gibt es nur die höfliche Live-Region."
  - topic: Klickfläche
    text: "Figma: X und Action mindestens 24 × 24 px (WCAG 2.5.8). Das X ist bei uns 26 × 26 px; die Action hat keine Mindestgröße."
  - topic: Bewegung
    text: Einblenden in 180 ms; prefers-reduced-motion schaltet die Bewegung ab.
---

## Steckbrief

### Andere Namen

Toast, Meldung, Rückmeldung, Notification (früherer Name im Paket), Status Message (früherer Name in Figma), Snackbar (Android), Drop Message (ZEIT-Apps)

### Nicht verwechseln mit

Push-Benachrichtigung: Nachricht des Systems außerhalb der Seite. [Modal](modal): verlangt eine Entscheidung. [Notice Box](notice-box): steht fest im Text.

## Wann verwenden

- Als Bestätigung nach einer Handlung: „Zur Merkliste hinzugefügt“, „Einstellungen gespeichert“.
- Für Fehler, die keine Eingabe blockieren: „Verbindung unterbrochen, bitte erneut versuchen“.
- Wenn das Ergebnis einer Handlung leicht zu übersehen ist: ein kopierter Link in der Zwischenablage, ein gefülltes Lesezeichen.
- Wenn es einen sinnvollen nächsten Schritt gibt: zum Ergebnis gehen („Merkliste öffnen“) oder die Handlung zurücknehmen („Rückgängig“).
- Wenn sich etwas an dem geändert hat, was die Person gerade sieht, und sie es mit einer Action sichtbar machen kann („Neu laden“).

Faustregel: Ist es in Ordnung, wenn die Person die Meldung nicht bemerkt? Dann passt sie. Sie informiert, sie unterbricht nicht, und eine Action ist nie Pflicht.

## Wann nicht

- Für Fehler in einem Formular: die stehen direkt am Feld.
- Für Inhalte, die man lesen muss, bevor es weitergeht: dafür ein [Dialog](modal).
- Für Werbung oder Hinweise, die niemand ausgelöst hat.
- Wenn das Ergebnis nicht zu übersehen ist, etwa weil sich eine neue Seite öffnet: dann gar keine Meldung.
- Für einen Vorgang im Hintergrund, den die Person nicht ausgelöst hat („Downloads abgeschlossen“): den Zustand am Element zeigen, zum Beispiel am Download-Icon.
- Für die Folgen einer Handlung: Es gibt eine Meldung für die Handlung, keine für alles, was daraus folgt.
- Wenn die Person entscheiden oder bestätigen muss, bevor es weitergeht, auch bei mehr als einer Action: dafür ein [Dialog](modal). Eine Handlung, die sich nicht zurücknehmen lässt, bekommt vorher eine Rückfrage, nicht hinterher eine Meldung.

Lässt sich eine Handlung zurücknehmen, führt man sie ohne Rückfrage aus und bietet danach „Rückgängig“ an.

## Noch nicht umgesetzt

Was Figma vorgibt und der Code heute anders macht. Unser CSS stammt von zeit.de; die Abweichungen sind offen und im Code nicht geändert.

| Thema | Figma | Code heute |
|---|---|---|
| Dauer | 6 Sekunden, einstellbar auf 12, 24 oder nie | 4 Sekunden, nicht einstellbar (offen) |
| Timer bei Maus oder Fokus | hält an, läuft danach neu | läuft weiter (offen) |
| Ring | nur bei Dauer über 5 Sekunden | immer bei Countdown; Laufrichtung gegen den Uhrzeigersinn nicht nachgemessen (offen) |
| Stapel | bis zu drei Meldungen, vierte ersetzt die erste | nur eine Meldung (offen) |
| Position | oben bzw. oben rechts; unten nur, weil dort Bedienelemente liegen | Standard unten, oben und oben rechts als Variante (offen: Standard ändern?) |
| Breite auf kleinen Fenstern | unter 768 px volle Breite | 90 % der Breite unter 520 px (offen) |
| Umbruch | Text bricht um, Action darunter; Icon und Kreuz oben | Kreuz sitzt rechts mittig, Action nur daneben (offen) |
| Escape, Fokus zurück | Escape schließt; Fokus geht zum Auslöser | nicht umgesetzt (offen) |
| Ansage | role="alert" bei Fehlern, sonst role="status"; Container von Anfang an im DOM | nur höfliche Live-Region (offen) |
| Fokusring | inverse Fokusfarbe auf dunkler Fläche (focus/outline-inverse) | weißer Ring um das Kreuz; Token noch nicht vorhanden |
| Klickfläche | mindestens 24 × 24 px | Kreuz 26 × 26 px; Action ohne Mindestgröße (offen) |
| Kontrast | Text 4,5 : 1, X und Fokus 3 : 1; heutige Fehlwerte erst in Phase 2 korrigiert | Warnung hell 1,3 : 1, Erfolg dunkel 4,0 : 1 (siehe Barrierefreiheit) |
| Aufbau | Icon, Text, Action, Kreuz; Pflicht-Icon je Art | Icon ist ein Schalter; Kreuz steht im Markup nach der Action, optisch absolut rechts |
| Arten | Bestätigung, mit Weg zum Ziel, mit Rückgängig, stehender Hinweis, Fehler | Typen Info, Erfolg, Warnung, Fehler; Rückgängig und stehender Hinweis nicht als eigene Beispiele (offen) |
| Apps | Toasts ohne Timer haben ein X zusätzlich zur Wischgeste | nur Web, nicht Teil des Pakets |

## Wording

In Figma beschrieben. Der Code prüft nur Teile davon (siehe Regeln der Komponente).

**Nachricht (Event-Text)**

- Sagt, was passiert ist: Objekt plus Partizip, zum Beispiel „Artikel gemerkt“ oder „Link kopiert“. Kein „wurde erfolgreich“.
- Nimmt die Wörter des Auslösers auf. Für Listen gilt ein Muster: „Zur Merkliste hinzugefügt“, „Aus der Merkliste entfernt“, ebenso „Zur Warteschlange hinzugefügt“.
- So allgemein wie möglich, so genau wie nötig: „Zur Merkliste hinzugefügt“ passt für Artikel, Audios und Podcasts. Den Inhaltstyp nennt man nur, wenn sonst unklar ist, was gemeint ist.
- Eine Zeile, höchstens zwei. Der Text wird nicht abgekürzt oder abgeschnitten. Eine feste Zeichengrenze gibt es noch nicht; sie kommt, wenn Schriftgröße und kleinste Breite (320 px) feststehen.
- Der Text versteht sich ohne Icon. Das Icon hilft, es ersetzt nichts.
- Kurzformen ohne Punkt, ganze Sätze mit Punkt. Fehler bestehen meist aus ganzen Sätzen.

**Action**

- Sagt, was passiert, wenn man sie wählt: Verb plus Ziel, zum Beispiel „Merkliste öffnen“, „Neu laden“, „Erneut versuchen“. „Rückgängig“ ist die Ausnahme, es ist allein eindeutig.
- Höchstens zwei Wörter, kein Umbruch.
- Kein „OK“ oder „Okay“: Das schließt nur, und dafür gibt es das Kreuz. Eine Action, die nur schließt, ist keine Action.
- Höchstens eine Action.
- Die Action führt nie woanders hin, etwa zu einem Angebot oder einer Empfehlung.

**Fehler**

Was ist passiert, und was kann die Person tun? Ohne Schuldzuweisung, ohne Fehlercode, ohne „Ups“.

| Besser | Nicht so |
|---|---|
| Zur Merkliste hinzugefügt | Der Artikel wurde erfolgreich zu Ihrer Merkliste hinzugefügt. |
| Aus der Merkliste entfernt, dazu „Rückgängig“ | Aus der Merkliste entfernt, dazu „Okay“ |
| Link kopiert | Erfolgreich |
| Fehler am Eingabefeld direkt am Feld, mit Grund und Lösung | Fehler am Eingabefeld als Meldung weit weg vom Feld |
| Eine Bestätigung als Meldung | Eine Bestätigung im Dialog, den man wegklicken muss |

## Varianten

In Figma beschrieben. Im Code gibt es die Typen Info, Erfolg, Warnung und Fehler; die Arten unten unterscheiden sich nach Inhalt, Action und Dauer.

| Art | Action | Dauer |
|---|---|---|
| Bestätigung | keine | verschwindet von selbst |
| Bestätigung mit Weg zum Ziel | Ziel öffnen, nur wenn der Ort gerade nicht zu sehen ist | verschwindet von selbst |
| Bestätigung mit Rückgängig | Rückgängig; stellt den vorherigen Zustand ganz wieder her, auch die Position in der Liste | verschwindet von selbst |
| Stehender Hinweis („Hinweis auf Änderung“) | immer eine, die die Änderung sichtbar macht, zum Beispiel „Neu laden“ | bleibt, bis die Action gewählt oder der Hinweis geschlossen wird |
| Fehler | nur, wenn sie das Problem löst oder das Wiederholen deutlich leichter macht | bleibt, bis er geschlossen wird |

Fehler bleiben stehen, weil ein übersehener Fehler die Person glauben lässt, es habe geklappt. Das auslösende Element zeigt den richtigen Zustand: Das Lesezeichen bleibt leer.

Das Icon zeigt, was passiert ist, möglichst dasselbe Icon wie am Auslöser im Zustand nach der Handlung. Gibt es keins, gilt ein Standard: Häkchen für Bestätigungen, Info-Icon für stehende Hinweise, Warn-Icon für Fehler. Fehler haben immer das Warn-Icon.

## Verhalten

In Figma beschrieben; was der Code davon noch nicht kann, steht unter „Noch nicht umgesetzt“. Was das Skript des Pakets wirklich tut (Klick, Zeiger, Fokus), steht als Daten im Feld `behavior` der Definition und unter „Bedienung“.

- Eine Handlung, eine Meldung, höchstens drei Meldungen gleichzeitig. Eine vierte ersetzt die erste, die fünfte die zweite. Neue Meldungen docken unterhalb der vorherigen an; das Ersetzen wird sichtbar animiert.
- Dauer: standardmäßig 6 Sekunden. Nutzer:innen können 12 oder 24 Sekunden oder „nie automatisch“ einstellen. Beim ersten Mal erscheint einmalig eine zweite Meldung, die dorthin führt; sie bleibt stehen, bis man sie schließt. Sie ist die einzige Ausnahme von „Eine Handlung, eine Meldung“.
- Liegt die Maus auf der Meldung oder der Fokus darin, hält der Timer an und läuft danach mit voller Dauer neu.
- Der Ring um das Kreuz (Timer) erscheint nur im Web und nur bei Meldungen, die von selbst verschwinden. Bei „nie“ gibt es keinen Ring.
- Position: auf kleinen Fenstern (unter 768 px) oben, vollbreit, unterhalb der Statusleiste; auf größeren oben rechts. Unten wäre nach WCAG üblich, dort liegen aber Bedienelemente der Apps und mobilen Browser.
- Breite: so breit wie der Inhalt, bis zu einer Höchstbreite, danach bricht der Text um. Unter 768 px über die ganze Breite mit Abstand zum Rand. Keine feste Höhe und keine Höchsthöhe, damit nichts bei Zoom abgeschnitten wird.
- Umbruch: Der Text bricht um, die Action nicht. Passt sie nicht mehr daneben, steht sie unter dem Text. Icon und Kreuz stehen dann auf Höhe der ersten Zeile.
- Reihenfolge, auch im Code: Icon, Text, Action, Kreuz. So sagt es der Screenreader an, und so springt Tab: erst die Action, dann das Kreuz.
- Bewegung: Beim Erscheinen von 16 px weiter oben und durchsichtig auf Platz und deckend, beim Verschwinden umgekehrt; weich ein und aus. Bei reduzierter Bewegung bleibt das Einblenden.
- Darstellung: Web dunkle, eckige Fläche. In Apps helle Fläche, stark abgerundet; dort geht das Plattformgefühl vor.
- Fehler-Fläche: die Fehlerfarbe des Themes, 40 % über dem Hintergrund; graue Teile (Icon, Action) bekommen im hellen Modus „Multiply“, im dunklen „Lighten“, damit der Kontrast reicht. In den Quellen steht dazu an anderer Stelle „Plus lighter“ und „Plus darker“; das ist in Figma noch nicht eindeutig.

## Häufige Fragen

**Was ist mit z-toast-bottom?**
zeit.de hat dafür eine ältere, zweite Umsetzung (z-toast-bottom, z-toast-inline) mit fast denselben Aufgaben. Dokumentiert ist hier nur die neuere Toast Message; die beiden sollten zusammengeführt werden.

**Wie zeige ich eine Meldung?**
Markup erzeugen (`npx zds render toast-message --set message="Gespeichert"`) und in ein `<template>` legen. Beim Anlass klonen und `showToastMessage(klon)` aus toast-message.js aufrufen: `showToastMessage(vorlage.content.firstElementChild.cloneNode(true))`. Fest im Dokument bliebe sie sichtbar stehen. Das Skript öffnet das Popover, sagt die Nachricht an und startet den Countdown, falls gesetzt.

**Wie heißt das in Figma?**
Überall „Toast Message“: in Figma, im Paket und auf der Website (festgelegt am 26.11.). Früher hieß sie im Paket „Notification“, in Figma auch „Status Message“. Die CSS-Klassen heißen weiter `z-notification…`, weil zeit.de sie so ausliefert. Weitere Namen: Drop Message (ZEIT Apps), Snackbar (Material). Nicht verwechseln mit Benachrichtigung (Push). In Figma bestehen sie aus Icon, Text und einer optionalen Action.

**Was ist z-notification-inline?**
Die kleine Schwester ohne feste Position: ein Hinweis direkt an einem Element, etwa „Link kopiert“ neben dem Teilen-Knopf.

## Entscheidungen und Verlauf

- 28.11.2026 (Audit): Zeigen oder Fokus halten den Countdown an, danach läuft die Restzeit weiter (WCAG 2.2.1); der Ring pausiert mit (`--paused`) und steht bei „Bewegung reduzieren“ still. War der Fokus beim Schließen in der Meldung, geht er an das Element zurück, das ihn vorher hatte. Übergänge mit ease-out statt ease-in-out.
**Woher kommt das Markup?**
Aus den Klassen im zeit.de-CSS abgeleitet. Das Paket ruft keine Seiten von zeit.de ab; ob die Produktion genau dieses Markup schreibt, ist nicht nachgemessen. Deshalb steht die Komponente noch auf „Entwurf“.

Abgleich mit der Figma-Doku „ZDS Guidelines (WIP)“, Knoten 89:9718; die Abweichungen stehen unter „Noch nicht umgesetzt“.

In Figma noch ausdrücklich offen oder „nicht gesichert“: ob Escape das Verdecken von Seiteninhalt löst, ob das Schließen nur per Geste bei kurzen Meldungen reicht, die Zeichengrenze für den Text, und ob die Meldung oben unterhalb von Kopfzeile und Navigation erscheinen muss (WCAG 2.4.11).
