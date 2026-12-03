---
status: draft
summary: "Kurze Rückmeldung am Fensterrand, nachdem etwas passiert ist: gespeichert, gemerkt, fehlgeschlagen."
a11y:
  - topic: Ziel
    text: "WCAG 2.2 AA. Was beim Einsetzen und Texten gilt, steht unter Verwenden, Inhaltstypen und Wording: Eine Aktion, ein Toast. Fehler bleiben stehen. Der Text versteht sich ohne Icon und wird nicht abgeschnitten."
  - topic: 1.1.1 Non-text Content
    text: "Das Icon ist dekorativ und wird nicht angesagt."
  - topic: 1.4.3 / 1.4.11 Kontrast
    text: "Text mindestens 4,5 : 1, X und Fokus mindestens 3 : 1 zur Fläche des Toasts, auch beim Fehler. Abweichung: Verfehlen heutige Werte die Vorgaben, werden sie erst in Phase 2 korrigiert (D-51). Code heute: Warnung im hellen Modus 1,3 : 1 (weiß auf Gelb), Erfolg im dunklen Modus 4,0 : 1; Info und Fehler erfüllen es in beiden Modi."
  - topic: 1.4.4 / 1.4.10 / 1.4.12 Text und Zoom
    text: "Der Toast wächst mit dem Text, keine feste Höhe. Bei 320 px Breite steht er über die ganze Breite."
  - topic: 2.1.1 Keyboard
    text: "X und Action sind mit der Tastatur erreichbar. Escape schließt den Toast, in dem der Fokus liegt. Code heute: Escape fehlt noch."
  - topic: 2.2.1 Timing Adjustable
    text: "Die Dauer ist einstellbar, auch „nie automatisch ausblenden“. Mauszeiger oder Fokus im Stapel halten alle Timer an. Abweichung App: Bis die App die Einstellung der Dauer hat, verschwinden Toasts nach fester Zeit. Das trifft Menschen, die langsam lesen, mit Vergrößerung arbeiten oder mit Screenreader erst zur Action navigieren müssen. Code heute: 4 Sekunden, nicht einstellbar; Zeigen oder Fokus halten den Countdown an."
  - topic: 2.2.2 Pause, Stop, Hide
    text: "Der Timer-Ring läuft länger als 5 Sekunden. Das X blendet ihn aus."
  - topic: 2.4.3 Focus Order
    text: "Der Toast nimmt sich nie den Fokus. Nach dem Schließen kehrt der Fokus zum Auslöser zurück. Nach „Rückgängig“ liegt er auf dem wiederhergestellten Element."
  - topic: 2.4.7 Focus Visible
    text: "Fokus in der inversen Fokusfarbe, weil die Fläche dunkel ist. Code heute: weißer Ring um das Kreuz; das Token focus/outline-inverse gibt es noch nicht."
  - topic: 2.4.11 Focus Not Obscured
    text: "Der Toast verdeckt keine Navigation. Er lässt sich mit Escape schließen, ohne den Fokus zu bewegen. Abweichung: Der Toast kann Seiteninhalt verdecken. Wir gehen davon aus, dass Escape das löst. Nicht gesichert."
  - topic: 2.5.1 Pointer Gestures
    text: "App: Toasts, die nicht von selbst verschwinden, haben ein X zusätzlich zur Geste. Abweichung: Temporäre Toasts schließt man nur per Geste. Wir gehen davon aus, dass das reicht, weil sie ohnehin verschwinden. Nicht gesichert."
  - topic: 2.5.8 Target Size
    text: "X und Action mindestens 24 × 24 px. App: 44 × 44 pt (iOS), 48 × 48 dp (Android). Code heute: Das X ist 26 × 26 px; die Action hat keine Mindestgröße."
  - topic: 4.1.2 Name, Role, Value
    text: 'Das X heißt für Screenreader „Hinweis schließen“ (natives <button> mit aria-label, das Kreuz selbst ist aria-hidden). Eine Action, die woanders hinführt, ist ein Link („Merkliste öffnen“). Eine Action, die etwas ausführt, ist ein Button („Rückgängig“, „Neu laden“).'
  - topic: 4.1.3 Status Messages
    text: "Jeder Toast wird ohne Fokuswechsel angesagt: Event-Text und Action. Fehler sofort, alle anderen höflich. Im Stapel jeder einmal, in der Reihenfolge seines Erscheinens. Code heute: Die Meldung liegt als Popover im Top-Layer; toast-message.js sagt die Nachricht zusätzlich über eine höfliche Live-Region an (aria-live=\"polite\"), role=\"alert\" für Fehler fehlt."
  - topic: Reduced Motion
    text: "Ist in Browser oder System reduzierte Bewegung eingestellt, wird der Toast nur ein- und ausgeblendet, ohne Bewegung. WCAG 2.3.3 ist Level AAA und geht über das Ziel AA hinaus; die Systemeinstellung zu respektieren ist aber etablierte Konvention."
---

## Steckbrief

### Zweck

Ein Toast informiert über einen veränderten Zustand, ohne zu unterbrechen. Er kann eine Action anbieten, die nie Pflicht ist.

### Andere Namen

Toast (gängiger Begriff), Drop Message (ZEIT Apps), Snackbar (M3), Optionaler Hinweis (Einstellungsseite von zeit.de), Meldung, Rückmeldung, Notification (früherer Name im Paket), Status Message (früherer Name in Figma)

### Nicht verwechseln mit

Benachrichtigung (Push): Nachricht des Systems außerhalb der Seite. [Modal](modal): verlangt eine Entscheidung. [Notice Box](notice-box): steht fest im Text.

### Plattformen

Web, App (Plattformunterschiede)

### Library

ZDS Core

### Abgrenzung

Ist eine Aktion nötig? Wenn ja: Alert in Apps und [Modal](modal) im Web.

### Inhaltstypen

Bestätigung, Bestätigung mit Weg zum Ziel, Bestätigung mit Rückgängig, Stehender Hinweis, Fehler

## Wann verwenden

- Eine Aktion der Person hat ein Ergebnis, das man leicht übersieht oder gar nicht sieht.
- Es gibt eine sinnvolle Folgeaktion: zum Ergebnis gehen oder die Aktion rückgängig machen.
- An dem, was die Person gerade sieht, hat sich etwas geändert, und sie kann es per Action sichtbar machen.
- Eine Aktion ist fehlgeschlagen und hat keinen eigenen Ort für eine Meldung.

Bevor ein Toast erscheint, sollte klar sein, ob es ihn braucht. Viele Toasts melden etwas, das man ohnehin sieht oder nicht wissen muss.

## Wann nicht

- Ein Prozess läuft im Hintergrund, die Person hat ihn nicht ausgelöst (Beispiel: Downloads abgeschlossen): Zustand am Element zeigen, z. B. am Download-Icon.
- Eine Aktion löst Folgeprozesse aus (Beispiel: Ein Audio kommt in die Warteschlange und wird dadurch heruntergeladen): ein Toast für die Aktion, keiner für die Folgen.
- Das Ergebnis ist unübersehbar (Beispiel: Eine neue Seite öffnet sich): nichts.
- Niemand sieht die Meldung (Beispiel: Einschlaf-Timer beendet): nichts.
- Die Meldung hat keinen Bezug zur Aktion (Beispiel: Angebot, Empfehlung, Abo-Hinweis): eigener Platz im Layout, kein Toast.
- Eine Entscheidung ist nötig (Beispiel: Downloads entfernen): Alert, siehe Abgrenzung.
- Die (Fehler-)Meldung gehört zu einem Feld (Beispiel: fehlerhafte Texteingabe, etwa eine ungültige E-Mail-Adresse): Fehler-Meldung am Textfeld.

### Beispiele

![Web: Bestätigung mit Weg zum Ziel auf der Startseite, nach dem Merken eines Artikels](/media/toast-message/verwenden-weg.jpg)

![App: Bestätigung im Audioplayer, „Einschlaf-Timer gestellt“](/media/toast-message/verwenden-app.jpg)

![Stehender Hinweis „Neue Artikel verfügbar“ mit „Neu laden“, im Web und in der App](/media/toast-message/verwenden-stehend.jpg)

## Abgrenzung

Ein Toast informiert. Ein Alert verlangt eine Entscheidung.

### Muss die Person entscheiden oder bestätigen, bevor es weitergeht?

Alert. Das gilt auch, wenn mehr als eine Action nötig ist.

### Gehört die Meldung zu einem bestimmten Feld oder Bereich?

Hinweis direkt dort. Beispiel: unter dem Kommentarfeld.

### Ist es okay, wenn die Meldung übersehen wird?

Ja: Toast. Fehler sind die Ausnahme, siehe Inhaltstypen.

### Rückgängig statt Rückfrage

Lässt sich eine Aktion umkehren, wird sie ohne Rückfrage ausgeführt. Der Toast bietet danach Rückgängig an. Lässt sie sich nicht umkehren, fragt vorher ein Alert nach.

> **Don’t**
>
> ![Toast Message „Downloads entfernen?“ mit Action „Ja, entfernen“](/media/toast-message/dd-abg-1-dont.jpg)
>
> Toast Message: Eine Aktion, die sich nicht umkehren lässt, als Toast. Wer ihn übersieht, hat nicht entschieden.

> **Do**
>
> ![Downloads entfernen? Artikel und Audios sind danach nur noch online verfügbar. „Entfernen“ „Abbrechen“](/media/toast-message/dd-abg-1-do.jpg)
>
> Alert: Ein Alert fragt vor einer Aktion, die sich nicht umkehren lässt.

> **Don’t**
>
> ![Modal über Kommentaren: „Der Link wurde in die Zwischenablage kopiert.“ mit Knopf „Okay“](/media/toast-message/dd-abg-2-dont.jpg)
>
> Alert / Modal: Eine Bestätigung im Modal. Sie unterbricht und muss weggeklickt werden, obwohl es nichts zu entscheiden gibt.

> **Do**
>
> ![Toast Message „Link kopiert“](/media/toast-message/dd-abg-2-do.jpg)
>
> Toast Message: Eine Bestätigung als Toast. Sie informiert, ohne zu unterbrechen.

> **Don’t**
>
> ![Toast Message „Kommentar wurde nicht abgeschickt“](/media/toast-message/dd-abg-3-dont.jpg)
>
> Toast Message: Ein Fehler zu einem Eingabefeld als Toast. Er erscheint weit weg vom Feld und sagt nicht, was zu tun ist.

> **Do**
>
> ![Der Kommentar ist zu lang. Bitte kürzen Sie ihn auf 1.200 Zeichen.](/media/toast-message/dd-abg-3-do.jpg)
>
> Inline-Hinweis (Entwurf): Der Hinweis steht direkt am Feld und nennt Grund und Lösung.

## Noch nicht umgesetzt

Was Figma vorgibt und der Code heute anders macht. Unser CSS stammt von zeit.de; die Abweichungen sind offen und im Code nicht geändert.

| Thema | Figma | Code heute |
|---|---|---|
| Typen | Standardfassung und Fehler | zusätzlich Erfolg (grün) und Warnung (gelb) aus dem CSS von zeit.de; auf dieser Seite ausgeblendet (offen: aus dem Paket entfernen?) |
| Dauer | 6 Sekunden, einstellbar auf 12, 24 oder nie | 4 Sekunden, nicht einstellbar (offen) |
| Timer bei Maus oder Fokus | hält an, läuft danach neu | läuft weiter (offen) |
| Ring | nur bei Dauer über 5 Sekunden | immer bei Countdown; Laufrichtung gegen den Uhrzeigersinn nicht nachgemessen (offen) |
| Stapel | bis zu drei Meldungen; kommt eine vierte, verschwindet die älteste | nur eine Meldung (offen) |
| Position | oben bzw. oben rechts; unten nur, weil dort Bedienelemente liegen | Standard unten, oben und oben rechts als Variante (offen: Standard ändern?) |
| Breite auf kleinen Fenstern | unter 520 px volle Breite mit 16 px Rand, darüber 180 bis 600 px | 90 % der Breite unter 520 px (offen) |
| Umbruch | Text bricht um, Action darunter; Icon und Kreuz oben | Kreuz sitzt rechts mittig, Action nur daneben (offen) |
| Escape, Fokus zurück | Escape schließt; Fokus geht zum Auslöser | nicht umgesetzt (offen) |
| Ansage | role="alert" bei Fehlern, sonst role="status"; Container von Anfang an im DOM | nur höfliche Live-Region (offen) |
| Fokusring | inverse Fokusfarbe auf dunkler Fläche (focus/outline-inverse) | weißer Ring um das Kreuz; Token noch nicht vorhanden |
| Klickfläche | mindestens 24 × 24 px | Kreuz 26 × 26 px; Action ohne Mindestgröße (offen) |
| Kontrast | Text 4,5 : 1, X und Fokus 3 : 1; heutige Fehlwerte erst in Phase 2 korrigiert | Warnung hell 1,3 : 1, Erfolg dunkel 4,0 : 1 (siehe Barrierefreiheit) |
| Aufbau | Icon, Text, Action, Kreuz; Pflicht-Icon je Art | Icon ist ein Schalter; Kreuz steht im Markup nach der Action, optisch absolut rechts |
| Arten | Bestätigung, mit Weg zum Ziel, mit Rückgängig, stehender Hinweis, Fehler | Typen Info, Erfolg, Warnung, Fehler; Rückgängig und stehender Hinweis nicht als eigene Beispiele (offen) |
| Apps | Toasts ohne Timer haben ein X zusätzlich zur Wischgeste | nur Web, nicht Teil des Pakets |

Auch die Tokens weichen ab. Die Komponente „Toast“ in Figma hängt an den neuen Variablen, das Paket an den Namen aus dem CSS von zeit.de. Der Abschnitt „Tokens“ auf dieser Seite zeigt, was das Paket heute nutzt. Abgelesen an der Figma-Komponente am 02.12.2026.

*Tokens: Figma und Paket*

| Stelle | Figma | Paket heute |
|---|---|---|
| Fläche | `color/surface/inverse/overlay` | `color-text-100` |
| Fläche bei Fehler | `color/surface/error` | Mischung aus `color-error-70` und `color-text-100` |
| Event-Text | `color/text/on-tint-inverse/primary`, Tablet Gothic Bold 14 px | `color-background-0`, `fontsize-14`, fett |
| Action | `color/text/on-tint-inverse/secondary`, Textstil Label / Regular / 14px | `color-border-100`, `fontsize-14` |
| Icon und Kreuz | `color/Icon/on-tint-inverse/secondary` | Textfarbe der Fläche (`currentColor`) |
| Innenabstand | `dimension/16` an allen vier Seiten | `space-12` oben und unten, `space-16` links, `space-56` rechts (Platz für das Kreuz) |
| Abstand zwischen den Teilen | `dimension/8` | `space-6` |
| Abstand Text zu Kreuz | `space/12` ab 520 px, `space/8` darunter | steckt im rechten Innenabstand |
| Radius | `radius/4` | `border-radius-4` |
| Schatten | Effektstil „Status Message“ | kein Schatten |
| Ring des Timers (Grund) | `Color/White/40%` | kein Token |

Erfolg und Warnung gibt es in Figma nicht; ihre Tokens `color-background-success` und `color-background-warning` stehen nur wegen dieser beiden Typen in der Liste.

## Varianten

Die fünf Inhaltstypen aus Figma. Im Aussehen gibt es zwei Fassungen, die Standardfassung (Info) und Fehler; die Inhaltstypen unterscheiden sich nach Inhalt, Action und Dauer.

Für alle Inhaltstypen gilt: Höchstens eine Action. Keine Action ist Pflicht. Was ohne die Action nicht weitergeht, ist ein Alert.

![Aufbau im Web und in den Apps: Icon, Event, Action, im Web zusätzlich Schließen und Timer](/media/toast-message/typen-aufbau.jpg)

![Alle fünf Inhaltstypen im Web und in den Apps](/media/toast-message/typen-uebersicht.jpg)

### Bestätigung

- Action: keine
- Dauer: verschwindet automatisch
- Regel: Wenn das Ergebnis einer Aktion nicht oder nur schwer zu sehen ist. Beispiele: Ein kopierter Link liegt unsichtbar in der Zwischenablage. Ein gefülltes Bookmark-Icon übersieht man leicht. Kein Toast, wenn das Ergebnis unübersehbar ist, z. B. wenn sich eine neue Seite öffnet.

`toast-message message="Link kopiert" iconName="link"`

### Bestätigung mit Weg zum Ziel

- Action: Ziel öffnen
- Dauer: verschwindet automatisch
- Regel: Die Action führt zu dem Ort, an dem das Ergebnis liegt, z. B. zur Merkliste. Nur, wenn dieser Ort gerade nicht sichtbar ist. Die Action führt nie woanders hin, z. B. zu einem Angebot oder einer Empfehlung.

`toast-message message="Zur Merkliste hinzugefügt" action="Merkliste öffnen"`

### Bestätigung mit Rückgängig

- Action: Rückgängig
- Dauer: verschwindet automatisch
- Regel: Für Aktionen, die etwas entfernen oder ändern und am Auslöser nicht einfach umkehrbar sind. Beispiel: Ein Artikel verschwindet aus der Merkliste. „Rückgängig“ stellt den vorherigen Zustand vollständig wieder her, auch die Position in der Liste.

`toast-message message="Aus Merkliste entfernt" action="Rückgängig"`

### Stehender Hinweis

Synonym: Hinweis auf Änderung

- Action: eine, die die Änderung sichtbar macht, z. B. „Neu laden“
- Dauer: bleibt, bis die Action gewählt oder der Hinweis geschlossen wird
- Regel: Ein Hinweis auf Änderung erscheint nur, wenn sich etwas an dem geändert hat, was die Person gerade sieht. Er hat immer eine Action, mit der die Änderung sichtbar wird.

`toast-message message="Neue Artikel verfügbar" action="Neu laden"`

### Fehler

- Action: nur, wenn sie das Problem löst
- Dauer: bleibt bis geschlossen
- Regel: Der Toast bleibt stehen, bis er geschlossen wird. Denn: Ein übersehener Fehler lässt die Person glauben, es habe geklappt. Das auslösende Element zeigt den richtigen Zustand, z. B. bleibt das Bookmark-Icon leer. Eine Action gibt es nur, wenn sie das Problem löst oder das Wiederholen deutlich erleichtert. Sonst sagt der Text, was passiert ist und was die Person tun kann.

`toast-message message="Nicht gemerkt. Bitte Verbindung prüfen." type=error`

## Wording

Aus dem Kontext ergibt sich in aller Regel, warum eine Status Message erscheint. Die Texte darin dürfen bzw. müssen knapp und stichpunktartig sein, dabei aber ausreichend erklären, was passiert ist.

> **In Kürze**
>
> - Der Text versteht sich ohne Icon (WCAG 1.1.1).
> - Der Text ist nicht zu lang und wird nicht abgeschnitten.
> - Ein Toast pro Aktion.
> - Wichtige oder kritische Infos gehören nicht in einen Toast.

> **Offen in Figma**
>
> Unter „Allgemein“ steht in Figma noch: „Bestenfalls ist der Inhalt der Status Message schon allein durch das Icon verständlich“. Weiter unten heißt es dazu selbst: Das widerspricht WCAG 1.1.1 und muss raus.

### Event

1. **Allgemein gültig, so genau wie nötig.** Texte nennen die Liste oder den Ort, nicht den Inhaltstyp, wenn sie dadurch für mehr Fälle passen. „Zur Merkliste hinzugefügt“ passt für Artikel, Audios und Podcasts. Den Inhaltstyp nennt ein Text nur, wenn sonst unklar ist, was gemeint ist.
2. **Sagt, was passiert ist.** Objekt plus Partizip: „Artikel gemerkt“, „Link kopiert“. Kein „wurde erfolgreich“. Dass etwas geklappt hat, sagt schon der Toast selbst.

> **Don’t**
>
> ![Toast Message „Aktualisiert“](/media/toast-message/dd-ev-1-dont.jpg)
>
> Ohne Objekt ist unklar, was sich geändert hat. Das Icon kann das nicht ersetzen.

> **Do**
>
> ![Toast Message „Einstellungen gespeichert“](/media/toast-message/dd-ev-1-do.jpg)

> **Don’t**
>
> ![Toast Message „Der Artikel wurde erfolgreich zu Ihrer Merkliste hinzugefügt.“ mit Action „Merkliste öffnen“](/media/toast-message/dd-ev-3-dont.jpg)
>
> Ein Satz, wo zwei Wörter reichen. „Erfolgreich“ sagt nichts Neues.

> **Do**
>
> ![Toast Message „Zur Merkliste hinzugefügt“ mit Action „Merkliste öffnen“](/media/toast-message/dd-ev-3-do.jpg)

3. **Gleiche Wörter wie der Auslöser.** Der Toast greift Verb und Ziel des Auslösers auf. Für Listen gilt das Paar „hinzugefügt“ und „entfernt“, mit dem Namen der Liste: „Zur Merkliste hinzugefügt“, „Aus der Merkliste entfernt“.

> **Don’t**
>
> ![Toast Message „Auf Ihrer Merkliste“ mit Action „Merkliste öffnen“](/media/toast-message/dd-ev-4-dont.jpg)
>
> Beschreibt einen Zustand statt der Aktion und verwendet andere Wörter als der Auslöser.

> **Do**
>
> ![Toast Message „Zur Merkliste hinzugefügt“ mit Action „Merkliste öffnen“](/media/toast-message/dd-ev-4-do.jpg)
>
> Greift die Wörter des Auslösers auf. Die Action nennt ihr Ziel.

4. **Eine Zeile, höchstens zwei.** Der Text wird nicht abgekürzt. Abgeschnittener Text fehlt Sehenden, während der Screenreader ihn vollständig vorliest. Eine Zeichengrenze wird erst festgelegt, wenn Schriftgröße und kleinste Breite (320 px) feststehen.
5. **Der Text versteht sich ohne Icon.** Das Icon unterstützt, es ersetzt nichts.
6. **Kurzform ohne Punkt, ganze Sätze mit Punkt.** Kurzformen gibt es bei Bestätigungen und stehenden Hinweisen. Fehler bestehen meist aus ganzen Sätzen.

> **Don’t**
>
> ![Toast Message „Da ist etwas schiefgegangen.“](/media/toast-message/dd-ev-2-dont.jpg)
>
> Sagt weder, was passiert ist, noch, was man tun kann.

> **Do**
>
> ![Toast Message „Nicht gemerkt. Bitte Verbindung prüfen.“](/media/toast-message/dd-ev-2-do.jpg)

7. **Ein Muster für alle Listen.** Zu Listen fügt man hinzu, aus Listen entfernt man: „Zur [Liste] hinzugefügt“, „Aus der [Liste] entfernt“. Beispiele: Zur Merkliste hinzugefügt, Aus der Merkliste entfernt, Zur Warteschlange hinzugefügt, Aus der Warteschlange entfernt.

> **Don’t**
>
> ![Toast Message „Von Ihrer Merkliste entfernt“ mit Action „Rückgängig“](/media/toast-message/dd-ev-5-dont.jpg)

> **Do**
>
> ![Toast Message „Aus Merkliste entfernt“ mit Action „Rückgängig“](/media/toast-message/dd-ev-5-do.jpg)

### Action

1. **Sagt, was passiert, wenn man sie wählt.** Verb plus Ziel: „Merkliste öffnen“, „Neu laden“, „Erneut versuchen“. „Rückgängig“ ist die Ausnahme, weil es allein eindeutig ist.

> **Don’t**
>
> ![Toast Message „Auf Ihrer Merkliste“ mit Action „Ansehen“](/media/toast-message/dd-ac-2-dont.jpg)
>
> „Ansehen“ lässt offen, ob der Artikel oder die Merkliste gemeint ist.

> **Do**
>
> ![Toast Message „Zur Merkliste hinzugefügt“ mit Action „Merkliste öffnen“](/media/toast-message/dd-ac-2-do.jpg)

2. **Kein „OK“ oder „Okay“.** Zum Schließen gibt es das X oder die Geste. Eine Action, die nur schließt, ist keine Action.

> **Don’t**
>
> ![Toast Message „Einstellungen gespeichert“ mit Action „Okay“](/media/toast-message/dd-ac-1-dont.jpg)
>
> „Okay“ ist keine Action, es schließt nur.

> **Do**
>
> ![Toast Message „Einstellungen gespeichert“](/media/toast-message/dd-ac-1-do.jpg)

3. **Höchstens zwei Wörter, kein Umbruch.**

### Icons

Ein passendes Icon hilft Menschen, die langsam lesen oder Schwierigkeiten mit Text haben, die Meldung schneller einzuordnen. Der Text muss trotzdem allein verständlich bleiben.

1. **Das Icon gehört zum Event-Text.** Es zeigt, was passiert ist, und ist möglichst dasselbe Icon wie am Auslöser, im Zustand nach der Aktion. Die Action beschreibt sich selbst über ihr Label.

> **Don’t**
>
> ![Toast Message „Aus Merkliste entfernt“ mit gefülltem Bookmark und Action „Rückgängig“](/media/toast-message/dd-ic-2-dont.jpg)
>
> Das gefüllte Bookmark zeigt den Zustand vor der Aktion.

> **Do**
>
> ![Toast Message „Aus Merkliste entfernt“ mit passendem Icon und Action „Rückgängig“](/media/toast-message/dd-ic-2-do.jpg)

2. **Das Icon ist für Screenreader ausgeblendet.** Alles Wichtige steht im Text.
3. **Kein allgemeines Häkchen, wenn es ein passendes Icon gibt.** Ein Häkchen sagt nur „hat geklappt“, und das sagt schon der Text. Es sollte also bestenfalls ein Icon gewählt werden, das die Aktion beschreibt.

> **Don’t**
>
> ![Toast Message „Neue Artikel verfügbar“ mit Zeitungs-Icon und Action „Neu laden“](/media/toast-message/dd-ic-1-dont.jpg)
>
> Das Icon unterstützt die Aktion nicht und bietet keinen Mehrwert.

> **Do**
>
> ![Toast Message „Neue Artikel verfügbar“ mit Neu-laden-Icon und Action „Neu laden“](/media/toast-message/dd-ic-1-do.jpg)

4. **Das Warn-Icon unterscheidet Fehler auch ohne Farbe von Bestätigungen.**

Don’ts für Icons: Häkchen bei „Zur Merkliste hinzugefügt“. Gefülltes Bookmark bei „Aus der Merkliste entfernt“, denn es zeigt den Zustand vor der Aktion. Ebenso Icons, die die Aktion nicht unterstützen und keinen Mehrwert bieten: In Figma stehen dafür zwei Paare, „Neue Artikel verfügbar“ mit „Neu laden“ und „Aus Merkliste entfernt“ mit „Rückgängig“, je einmal mit unpassendem und einmal mit passendem Icon.

![Icon je Meldung: Zur Merkliste hinzugefügt, Aus der Merkliste entfernt, Zur Warteschlange hinzugefügt, Link kopiert, Einschlaf-Timer gestellt, Neue Artikel verfügbar, Fehler](/media/toast-message/icons.jpg)

> **Offen im Paket**
>
> Figma zeigt je Meldung ein eigenes Icon (Zur Merkliste hinzugefügt, Aus der Merkliste entfernt, Zur Warteschlange hinzugefügt, Link kopiert, Einschlaf-Timer gestellt, Neue Artikel verfügbar, Fehler). Im Paket ist das Icon bisher nur ein Schalter; alle Beispiele auf dieser Seite zeigen deshalb das Lesezeichen.

## Verhalten

In Figma beschrieben; was der Code davon noch nicht kann, steht unter „Noch nicht umgesetzt“. Was das Skript des Pakets wirklich tut (Klick, Zeiger, Fokus), steht als Daten im Feld `behavior` der Definition und unter „Bedienung“.

### Anatomie

1. **Reihenfolge.** Icon, Event-Text, Action, X. In dieser Reihenfolge stehen die Teile auch im Code. Sie bestimmt, was der Screenreader ansagt und wohin der Fokus mit Tab springt: zuerst die Action, dann das X.
2. **Breite.** Der Toast ist so breit wie sein Inhalt, bis zur maximalen Breite. Danach bricht der Text um. Auf schmalen Viewports steht er über die ganze Breite, mit Abstand zum Rand.
3. **Umbruch.** Der Event-Text bricht um und wird nie abgeschnitten. Die Action bricht nicht um. Passt sie nicht mehr neben den Text, steht sie unter dem Text. Bricht der Text um, stehen Icon und X auf Höhe der ersten Zeile, nicht mittig.
4. **Höhe.** Der Toast wächst mit dem Text. Es gibt keine maximale Höhe, damit Text bei Zoom und größerer Schrift nicht abgeschnitten wird.
5. **Icon.** Jeder Toast hat ein Icon. Es zeigt, was passiert ist, möglichst mit demselben Icon wie am Auslöser, im Zustand nach der Aktion. Gibt es kein passendes Icon, gilt je Inhaltstyp ein Standard: Häkchen für Bestätigungen, Info-Icon für stehende Hinweise, Warn-Icon für Fehler. Fehler haben immer das Warn-Icon.

![Aufbau der Toast Message in den Apps und im Web, ab 520 px und darunter](/media/toast-message/anatomie.jpg)

*Bauteile*

| Bauteil | Aufgabe |
|---|---|
| Icon | Unterstützt die Information visuell |
| Event Titel | Beschreibt kurz und klar das Event |
| Action (optional) | Unterstützende Aktion oder Link |
| Schließen-Icon | Schließen; nur Web |
| Timer | Nur Web, bei Toasts, die automatisch verschwinden |

In Apps gibt es keinen Timer und kein Close-Icon.

### Aussehen

- Web: klassisches ZEIT-Design, dunkle Fläche, eckig.
- Apps: angelehnt an das Erscheinungsbild der Plattform, helle Fläche, stark abgerundet. In der App geht das Plattformgefühl vor ZEIT-Design.

![Toast Message im Web, in iOS und Android, je im Light und im Dark Mode](/media/toast-message/aussehen.jpg)

> **iOS Liquid Glass**
>
> Auf den grauen Elementen (Icons, Action) sollen außerdem Effekte und Filter angewendet werden, um auf den Fehler-Messages ausreichend Kontrast sicherzustellen: im Light Mode Multiply, im Dark Mode Lighten.

### Position im Layout

Der Toast verdeckt keine Elemente der Navigation.

*Position je Plattform*

| Plattform | Position |
|---|---|
| Web < 520 px | oben, unterhalb der Status Bar (vollbreit) |
| Web ≥ 520 px | oben rechts, verdeckt Header |
| Apps | oben, unterhalb der Status Bar (vollbreit) |

![Web: Position unter 520 px, oben unterhalb der Status Bar und vollbreit](/media/toast-message/position-web-schmal.jpg)

![Web: Position ab 520 px, oben rechts über dem Header](/media/toast-message/position-web-breit.jpg)

![Apps: Position unter 768 px, oben unterhalb der Status Bar und vollbreit](/media/toast-message/position-app.jpg)

![Apps: Position ab 768 px auf dem Tablet, oben mittig und so breit wie der Inhalt](/media/toast-message/position-tablet.jpg)

> **WCAG 1.4.10, Zoom**
>
> Bei 320 px Breite steht der Toast über die ganze Breite. Der Text bricht um und wird nicht abgeschnitten, das regelt schon das Wording.

> **Offen in Figma**
>
> Der Toast darf keine Bedienelemente verdecken, die man gerade braucht (WCAG 2.4.11 Focus Not Obscured, AA). Liegt er oben über dem Header oder über der Navigation Bar, kann er dort Elemente verdecken, zum Beispiel den Zurück-Button der App, und das sechs Sekunden lang. Davon hängt ab, ob der Toast unterhalb dieser Leisten erscheinen muss. Für Tablets (Apps ≥ 768 px) gibt es in Figma nur ein Bild, keinen Text: Der Toast sitzt dort oben mittig und ist so breit wie sein Inhalt.

### Interaction States und Gesten

Veränderte Styles und Verhalten bei Interaktion (Hover, Fokus).

- Hover oder gedrückt halten auf der Message pausiert das Ablaufen des Timers.
- Über das X oder eine Drag-Geste lässt sich die Message entfernen.

*Zustände und Gesten*

| Gruppe | Zustand | Plattform |
|---|---|---|
| Hover | Enabled, Hover / Pressed, Focused | Web |
| Gesten | Long Press, Drag / Swipe | Web, Apps |

![Web: Zustände Enabled, Hover / Pressed (auf Message, Action und X) und Focused (auf Action und X)](/media/toast-message/states-hover.jpg)

![Web: Gesten Long Press und Drag / Swipe](/media/toast-message/gesten-web.jpg)

![Apps: Gesten Long Press und Swipe](/media/toast-message/gesten-app.jpg)

> **Offen in Figma**
>
> Info und Verhalten bei Fokus (Accessibility-Empfehlungen) fehlen in Figma noch.

### Layout

Im besten Fall sind Event und Action so kurz, dass beides in eine Zeile passt.

Unter 520 px Viewportbreite (Mobile) ist der Container der Toast Message vollbreit. Ab 520 px Viewportbreite („Desktop“) wird die Containerbreite durch die Textlänge bestimmt. Der Container hat eine Maximalbreite von 600 px und eine Minimalbreite von 180 px.

*Container Width*

| Device-Breite | Container Width | Viewport Padding |
|---|---|---|
| ≥ 520 px | Auto | 24 px |
| < 520 px | 100 % | 16 px |

![Web: Breite des Containers unter und ab 520 px](/media/toast-message/layout-breite.jpg)

Der Event-Text darf umbrechen, der Action-Text darf es nicht. Bei langem Event-Text sitzt die Action unter dem Event-Text.

*Textumbruch*

| Typ | Umbruch |
|---|---|
| Event Titel | Ja |
| Action Text | Nein |

![Web: Position der Action bei kurzem und bei langem Event-Text](/media/toast-message/layout-action.jpg)

### Animation

Keine Effekte, die Aufmerksamkeit erzwingen. Kein Blinken, kein Pulsieren, kein Wackeln.

*Erscheinen und Ausblenden*

| | Initial State | Final State | Easing |
|---|---|---|---|
| Erscheinen | Y 16 px, 0 % Opacity | Y 0 px, 100 % Opacity | ease in and out |
| Ausblenden | Y 0 px, 100 % Opacity | Y 16 px, 0 % Opacity | ease in and out |

- Erscheinen: Der Toast fährt von oben über eine kurze Strecke ein und wird dabei eingeblendet. Ältere Toasts im Stapel rücken sichtbar nach unten. So ist ein neuer Toast als neu erkennbar, auf allen Plattformen.
- Ausblenden: Der Toast wird ausgeblendet, die anderen rücken nach.
- Timer: Der hintere Kreis ist voll, der vordere beginnt mit 1 px Länge und läuft gegen den Uhrzeigersinn. Ist der vordere Kreis vollständig geschlossen, verschwindet die Message. Weich animiert.

`demo:motion`

![Erscheinen: Anfang und Ende der Bewegung](/media/toast-message/animation-erscheinen.jpg)

![Ausblenden: Anfang und Ende der Bewegung](/media/toast-message/animation-ausblenden.jpg)

![Timer: der Ring um das X in seinen Phasen](/media/toast-message/animation-timer.jpg)

> **Reduced Motion**
>
> Ist in Browser oder System reduzierte Bewegung eingestellt, wird der Toast nur ein- und ausgeblendet, ohne Bewegung. Ohne Animation wäre ein neuer Toast im Stapel bei reduzierter Bewegung schlecht erkennbar. Deshalb bleibt das Einblenden.

### Stacking

Mehrere Toasts stehen untereinander. Der neueste steht oben, ältere rücken nach unten. Es stehen höchstens drei Toasts gleichzeitig. Kommt ein vierter dazu, verschwindet der älteste.

`demo:stacking`

![Web: zwei, drei und vier Messages im Stapel; die vierte verdrängt die älteste](/media/toast-message/stacking-anzahl.jpg)

![Web: Vorschau des Stapels auf der Startseite](/media/toast-message/stacking-web.jpg)

![Apps: Beispiel für den Stapel](/media/toast-message/stacking-app.jpg)

![Web: Stapel ab 768 px](/media/toast-message/stacking-breit.jpg)

1. **Ausnahmen.** Stehende Hinweise und Fehler werden nicht verdrängt. Dann verschwindet der älteste Toast, der ohnehin von selbst verschwinden würde. Ein Toast, in dem der Fokus liegt, wird ebenfalls nicht verdrängt.
2. **Dauer im Stapel.** Jeder Toast behält seine eigene Dauer. Ein neuer Toast startet die Timer der anderen nicht neu. Solange Mauszeiger oder Fokus im Stapel sind, halten alle Timer an. So rutscht kein Toast weg, während jemand ihn bedienen will.
3. **Ein neuer Toast ist als neu erkennbar.** Wie, steht unter Animation. Das Verschieben muss animiert sein: Durch die Bewegung muss nachvollziehbar sein, dass eine Message entfernt oder ersetzt wird.
4. **Warum nicht ersetzen?** Ein ersetzter Toast nimmt seine Action mit, z. B. „Rückgängig“. Der Screenreader bricht die Ansage ab. Liegt der Fokus im Toast, geht er verloren. Und stehende Hinweise wären endgültig weg.

> **Offen in Figma**
>
> Im selben Abschnitt steht auch: „Es können 3 Messages gestackt werden. Erscheint eine vierte, ersetzt diese die erste, die fünfte ersetzt die zweite usw.“ Das widerspricht „Warum nicht ersetzen?“.

### Dauer und Einstellung

Toasts, die von selbst verschwinden, stehen standardmäßig 6 Sekunden. Nutzer:innen können einstellen, dass sie nach 12 oder 24 Sekunden ausgeblendet werden oder nie automatisch. Stehende Hinweise und Fehler verschwinden nicht von selbst.

*Dauer je Inhaltstyp*

| Inhaltstyp | Dauer |
|---|---|
| Bestätigung ohne Action | eingestellte Zeit |
| Bestätigung mit Weg zum Ziel | eingestellte Zeit |
| Bestätigung mit Rückgängig | eingestellte Zeit |
| Stehender Hinweis | verschwindet nicht von selbst |
| Fehler | verschwindet nicht von selbst |

- Einstellung: Beim ersten Toast erscheint einmalig ein zweiter Toast, der zur Einstellung der Dauer führt. Er bleibt stehen, bis er geschlossen wird. Er ist die einzige Ausnahme von „Eine Aktion, ein Toast“. Web: auf der Seite Barrierefreiheitserklärung. App: folgt; bis dahin feste Dauer von 6 Sekunden.
- Timer-Ring: nur im Web, nur bei Toasts, die von selbst verschwinden. Bei der Einstellung „nie“ gibt es keinen Ring.
- Pausieren: Liegt der Mauszeiger auf dem Toast oder ist der Fokus darin, hält der Timer an. Danach läuft er mit voller Dauer neu.

> **Offen in Figma**
>
> Der Text nennt 6 Sekunden als Standard, die Tabelle daneben „Standard 5 Sekunden“.

### Ansage

Jeder Toast wird angesagt, ohne den Fokus zu bewegen (WCAG 4.1.3). Angesagt werden der Event-Text und die Action, nicht das X. Beispiel: „Aus der Merkliste entfernt. Rückgängig.“ Das Icon wird nicht angesagt.

Fehler werden sofort angesagt und unterbrechen eine laufende Ansage. Alle anderen Toasts warten, bis der Screenreader fertig ist. Im Stapel wird jeder Toast einmal angesagt, in der Reihenfolge, in der er erscheint.

- Web: `role="alert"` bei Fehlern, sonst `role="status"`. Der Container steht beim Laden im DOM. Der Stapel ist eine benannte Region „Hinweise“, die im DOM direkt nach dem Header steht; Screenreader springen per Landmark hin. Mit Tab muss man von der aktuellen Position zurückgehen.
- App: der Ansage-Mechanismus der Plattform, z. B. Announcement auf iOS oder eine Live Region auf Android.

### Fokus und Tastatur

Ein Toast nimmt sich nie den Fokus. Er erscheint, ohne die Person aus dem zu reißen, was sie gerade tut.

Wird ein Toast geschlossen, während der Fokus darin liegt, kehrt der Fokus zu dem Element zurück, das den Toast ausgelöst hat. Gibt es das nicht mehr, z. B. weil ein Artikel aus der Liste entfernt wurde, geht er zum nächsten Element an dieser Stelle. Nach „Rückgängig“ liegt der Fokus auf dem wiederhergestellten Element.

Der Fokus ist auf dem dunklen Toast sichtbar (WCAG 2.4.7). Das braucht die inverse Fokusfarbe, die als focus/outline-inverse vorgeschlagen ist.

X und Action haben mindestens 24 × 24 px (WCAG 2.5.8, AA). In der App gelten die Plattformwerte, 44 × 44 pt auf iOS und 48 × 48 dp auf Android.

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

- 01.12.2026: Texte dieser Seite mit der Figma-Doku der Toast Message abgeglichen (Steckbrief, Verwenden, Abgrenzung, Inhaltstypen, Inhalte befüllen, Umsetzung, Accessibility); Widersprüche in Figma stehen als „Offen in Figma“ an der jeweiligen Stelle.

Abgleich mit der Figma-Doku „ZDS Guidelines (WIP)“, Knoten 89:9718; die Abweichungen stehen unter „Noch nicht umgesetzt“.

In Figma noch ausdrücklich offen oder „nicht gesichert“: ob Escape das Verdecken von Seiteninhalt löst, ob das Schließen nur per Geste bei kurzen Meldungen reicht, die Zeichengrenze für den Text, und ob die Meldung oben unterhalb von Kopfzeile und Navigation erscheinen muss (WCAG 2.4.11).
