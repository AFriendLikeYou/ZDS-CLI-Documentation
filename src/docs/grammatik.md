---
title: Grammatik
summary: Was über den einzelnen Baustein hinaus gilt — Rollen, Abstände nach Beziehung, Kompositionsregeln und der Vertrag einer Vorlage. Alles aus einer Quelle, geprüft von zds check und der Plan-Prüfung.
category: Erste Schritte
order: 4
updated: Dezember 2026
---

Ein Baustein weiß, wie er selbst aussieht. Die Grammatik sagt, wie Bausteine zusammen stehen: wie viele, in welcher Reihenfolge, mit welchem Abstand und was voneinander abhängt. Grundsatz: Was nicht falsch sein darf, steht im Schema. Was gut sein soll, steht in Vorlagen und Beispielen.

Die Daten stehen in `dist/grammar.json` und im Feld `grammar` von `zds manifest --json`. Stand: Phase 1 vom 2. Dezember 2026.

## Rollen

Vorlagen und Regeln nennen Rollen, nicht Bausteine. Eine Rolle sagt, wofür etwas an einer Stelle steht.

*Rollen und ihre Bausteine*

| Rolle | Bedeutung | Bausteine |
| --- | --- | --- |
| `field` | Eingabefeld | input, textarea, select, stepper, date-picker |
| `legal` | Rechtliches | checkbox mit Link oder mit Datenschutz, AGB, Einwilligung, Widerruf im Text |
| `primary-action` | Hauptaktion | button mit `variant=primary` |
| `secondary-action` | leise Alternative | text-button, button mit `variant=default` |
| `feedback` | Rückmeldung | notice-box, toast-message |

Dazu `heading`, `body`, `media` und `meta` für Seiten; sie sind benannt, aber noch an keine Regel gebunden.

## Abstand nach Beziehung

Der Abstand folgt daraus, wie zwei Dinge zueinander gehören, nicht aus dem Bauchgefühl. Werte sind immer Stufen, nie Pixel.

*Abstandsmatrix (Vorschlag, noch nicht freigegeben)*

| Beziehung | Beispiel | Rolle | Stufe | Heute im Paket |
| --- | --- | --- | --- | --- |
| gehört zusammen | Label → Feld, Feld → Hinweis | stack | xxs | `--z-ds-space-8`, eine Stufe weiter |
| Geschwister gleicher Art | Feld → Feld | stack | medium | stack `gap=medium` |
| Element → Aktionsreihe | letztes Feld → Knopfreihe | stack | large | meist derselbe stack wie die Felder |
| nebeneinander | Button ↔ Text Button | inline | small | stack horizontal mit `gap=medium` |
| Abschnitt → Abschnitt | Formular → Fußnote | stack | xl | section regelt es selbst |
| Innenabstand | Karte, Box | inset | medium | je Baustein fest im CSS |

> **Offen:** Die Stufen sind der Vorschlag aus dem Brief. Ob sie aus den Spacing-Rollen der „ZDS Überarbeitung“ oder aus dem heutigen `stack` kommen, entscheidet das Team. Bis dahin steht jede Zeile mit `status: proposal` im Manifest, und keine Prüfung hängt daran.

## Kompositionsregeln

Fünf Regeln für Formulare. Jede nennt, warum sie gilt und was stattdessen zu tun ist; `zds component <slug>` liefert sie bei den betroffenen Bausteinen mit.

*Regeln, Stufe und wer prüft*

| Regel | Formel | Stufe | Geprüft von |
| --- | --- | --- | --- |
| `form/one-primary` | `count(role=primary-action) <= 1` | Fehler | zds check |
| `form/order` | `order(field, legal, primary-action)` | Warnung | zds check |
| `form/required-error-text` | `required => errorText` | Warnung | zds check, Plan-Prüfung |
| `form/submit-in-form` | `type=submit => inside(<form>)` | Fehler | zds check |
| `form/link-href` | `linkText => href` | Fehler | Plan-Prüfung |

1. Ein Formular hat höchstens eine Hauptaktion. Die zweite Aktion wird ein Text Button oder ein Button mit `variant=default`.
2. Erst die Felder, dann das Häkchen für Datenschutz oder AGB, dann die Hauptaktion.
3. Ein Pflichtfeld bringt einen eigenen Fehlertext mit, der sagt, was fehlt.
4. Ein Absenden-Knopf steht in einem `<form>`.
5. Ein Link in der Beschriftung eines Häkchens braucht sein Ziel.

`form/link-href` lässt sich nur am Bauplan prüfen: Ohne `href` entsteht im Markup gar kein Link, den man finden könnte.

## Vertrag einer Vorlage

Eine Vorlage im Format v2 trägt einen Vertrag (`contract`). Er legt fest, welche Rolle an welcher Stelle steht, wie oft, mit welchen festen Werten und in welcher Reihenfolge. Texte bekommen eine Höchstlänge und eine Regel.

```json
{
	"slots": {
		"fields": { "role": "field", "slugs": ["input", "textarea", "select"], "min": 2, "max": 6 },
		"consent": { "role": "legal", "slugs": ["checkbox"], "min": 0, "max": 1 },
		"primary": { "role": "primary-action", "slugs": ["button"], "values": { "variant": "primary", "type": "submit" }, "count": 1 },
		"secondary": { "role": "secondary-action", "slugs": ["text-button", "button"], "values": { "variant": ["default"] }, "max": 1 }
	},
	"order": ["fields", "consent", "primary", "secondary"],
	"texts": { "primary.label": { "maxLength": 24, "rule": "Verb + Objekt", "example": "Nachricht senden" } },
	"states": ["empty", "error", "sending", "success"]
}
```

Geprüft wird am Bauplan, bevor Markup entsteht. So bleibt eine Vorlage auch nach dem Umbauen das, was das Team festgelegt hat. Befunde heißen `contract/slot-count`, `contract/slot-slug`, `contract/slot-value`, `contract/order` und `contract/text-length`.

Die erste Vorlage mit Vertrag ist `contact-form` (Kontaktformular) mit vier Zuständen:

*Zustände des Kontaktformulars*

| Zustand | Was man sieht |
| --- | --- |
| `empty` | alle Felder leer, nichts markiert |
| `error` | Fehlertext direkt am Feld, Eingaben bleiben stehen |
| `sending` | der Knopf sagt „Wird gesendet …“ und bleibt bedienbar |
| `success` | Bestätigung an der Stelle des Formulars, mit dem Weg zurück |

## So benutzt man es

```bash
npx zds template contact-form --state error     # ein Zustand als Markup
npx zds template contact-form --plan            # Bauplan mit Vertrag
npx zds component button                        # Regeln des Bausteins, auch die im Zusammenspiel
```

Im MCP: `zds_preview` mit `template: "contact-form"` und `states: true` zeigt alle vier Zustände als Fassungen. Wer den Bauplan ändert, schickt ihn mit `contract: "contact-form"` und bekommt die Befunde zum Vertrag.

## Lücken mit Fallback

Fehlt ein Baustein, bringt das Paket einen gekennzeichneten Entwurf als Ersatz mit, bis das Team ihn in Figma baut und freigibt. `zds check` meldet ihn immer als `zds/proposal`. Heute betrifft das unter anderem `textarea`, das mehrzeilige Feld: Aufbau wie input mit Beschriftung, Hinweis, Fehlertext, `required` und `disabled`, nur aus Tokens.

## Fläche für Fassungen

Auf der Fläche liegen Prototypen und einzelne Bausteine nebeneinander. Jedes Ding ist ein geprüfter Bauplan, kein Bild, und im Browser bedienbar.

```bash
npx zds canvas open --folder zds-canvas/kontaktformular --title "Kontaktformular"
npx zds canvas push --folder zds-canvas/kontaktformular --template contact-form --state error --name "Fehler"
npx zds canvas push --folder zds-canvas/kontaktformular --slug button --set variant=primary --name "button"
npx zds canvas serve --folder zds-canvas/kontaktformular
```

`serve` öffnet die Fläche im Browser. Der Server läuft nur auf dem eigenen Rechner und schreibt in denselben Ordner. Ohne ihn lässt sich `index.html` im Ordner ansehen, aber nichts speichern.

### Was auf der Fläche geht

- **Bewegen:** die Fläche am Grund ziehen oder mit dem Mausrad schieben, mit Strg oder Cmd und Mausrad zoomen. Ein Ding an seinem Namen verschieben; es rastet auf 8 px ein.
- **Aufbau:** oben links der Name der Fläche (öffnet „Alle Flächen“), oben mittig wenige Werkzeuge (Auswählen, Kommentieren, Messen, Ansicht, Seitenleiste, Präsentieren), rechts die Seitenleiste. Sie zeigt, was zur Lage passt: ohne Auswahl den Überblick mit allen Fassungen als Ebenen, sonst die gewählte Fassung oder den gewählten Baustein, mit Kommentar-Werkzeug die Kommentare.
- **Alle Flächen:** alle Flächen im selben Verzeichnis als Karten, mit Zahl der Fassungen und letzter Änderung. Ein Klick wechselt; eine neue Fläche entsteht im Chat.
- **Ebenen** (unter „Ansicht“, mischbar): Raster, Abstände, Typo, Rollen. Abstände zeigen die Stufe im Band und die Beziehung beim Darüberfahren. Was von der Abstandsmatrix abweicht, ist kräftiger.
- **Maße** (unter „Ansicht“, für die gewählte Fassung auch direkt an ihrem Namen: 320, 768, 1280): Breite aller Fassungen von 320 bis 1280 px, mit Rastpunkten an den Umbrüchen von zeit.de und Schritten von 8 px. Ein Ding kann eine eigene Breite bekommen, etwa eine ganze Seite neben schmalen Formularen (`push --width 1280` oder „Nur diese“ in den Maßen).
- **Auswählen und Anordnen, ohne eigenen Modus:** Ein Klick wählt einen Baustein. Darüber steht die Griffleiste (Ziehen, hoch, runter, Claude fragen, darunter einfügen, entfernen), unten links die Brotkrumen, worin er liegt. Beim Ziehen bleibt der Baustein blass an seinem Platz, am Zeiger hängt sein Name, eine Linie zeigt das Ziel. Jedes Ziel wird geprüft (Plan-Prüfung, Vertrag, Kompositionsregeln); ist es nicht erlaubt, wird die Linie rot und der Grund steht am Zeiger, bevor man loslässt. Ohne Ziehen: Alt + Pfeiltaste.
- **Änderungen:** Verschieben, Einfügen und Entfernen sind eine Vorschau. Unten mittig steht, wie viele es sind; „Zurück“ und Cmd + Z gehen einen Schritt zurück, „Ablegen“ macht daraus eine Nachfolgerin, das Original bleibt.
- **Kommentieren:** Sprechblase wählen, eine Stelle im Layout anklicken, schreiben. Die Nadel merkt sich den Baustein (Plan-Pfad), die Stelle darin und seinen Stand.
- **Einfügen:** Über der Lücke unter dem Zeiger erscheint eine Linie mit „+“. Der Name eines Bausteins fügt ihn als Vorschau ein, wenn die Stelle es erlaubt. Jeder andere Text wird ein Auftrag an den Agenten, der die Stelle kennt („hier ein Slider mit Podcastfolgen“).
- **Hell oder dunkel:** je Ding umschaltbar, sonst folgt es dem System.
- **Messen:** ein Ding anklicken, über ein zweites fahren: Abstand in Pixeln und als Token-Stufe.
- **Schrift und Abstand ausprobieren:** Mit der Typo-Ebene öffnet ein Klick auf einen Text Größe, Gewicht und Ton; mit der Abstands-Ebene ein Klick auf ein Band den Abstand der Gruppe, ein Klick auf ein Ding seinen Innenabstand. Immer nur Token-Stufen, immer nur Vorschau; „Als Kommentar festhalten“ gibt den Wunsch weiter.
- **Präsentieren:** zeigt die Dinge der Reihe nach groß. Pfeiltasten blättern, Esc beendet.
- **Fassung:** ein Bereich je Ding: Vorlage, Prüfung mit den Befunden aus `zds check`, Ordner. Bei Fassungen aus einer Vorlage mit Vertrag stehen dort auch die Regler: Anzahl je Stelle zwischen min und max, dazu der Zustand. Die Fassung zeigt eine Vorschau, bis man sie als Nachfolgerin ablegt.
- **Varianten an einer Stelle:** Ein Agent legt zwei bis sechs Fassungen an eine Stelle (`zds canvas variants`), auch Entwürfe ohne Baustein. Ein Schalter an der Stelle blättert durch, „Nehmen“ legt die gewählte als Nachfolgerin ab und erledigt den Auftrag, ✕ verwirft alle. Wählen kann nur ein Mensch auf der Fläche.
- **Claude arbeitet:** Ein Agent meldet mit `zds canvas working` (Fassung, Stelle, ein Satz), woran er baut. Unten mittig steht dann „Claude baut …“, der Baustein ist umrandet. Die Anzeige endet mit `done`, mit `ready` oder `blocked`, spätestens nach drei Minuten ohne Erneuern.
- **Nach Figma ablegen:** Knopf in der Seitenleiste einer Fassung. Er gibt Claude den Auftrag; `zds canvas figma --frame <id>` liefert dazu ein Skript für die Figma-Brücke. Es baut die Fassung in der Datei, die die Person nennt, aus Instanzen der ZDS-Library, mit Auto-Layout an den Abstandsvariablen. Was die Library nicht hat, wird ein benannter Platzhalter (Textarea als Input, sonst ein gestrichelter Rahmen). Nie in die ZDS-Library selbst. Komponenten brauchen dafür `figma.key` in ihrer Definition.
- **Leer und geteilt:** Eine leere Fläche zeigt Sätze, die man im Chat sagen kann. Wer einen geteilten Link zum ersten Mal öffnet, wird nach dem Namen gefragt; er bleibt im Browser.
- **Tasten:** V Auswählen, C Kommentieren, M Messen, S Seitenleiste, P Präsentieren, 1 bis 4 die Ebenen, 0 einpassen, Alt + Pfeil verschiebt den gewählten Baustein, Cmd + Z nimmt den letzten Schritt zurück, Pfeile blättern durch Varianten, Esc schließt.

### Im Chat

`zds_canvas_show` öffnet die Fläche als MCP App groß neben dem Chat und kann in demselben Schritt etwas ablegen (name mit template, plan, slug oder html). Sagt die Person Fläche, Canvas oder Board, nimmt der Agent dieses Werkzeug und zeigt keine Vorschau zusätzlich. Die Vorschau (`zds_preview`) hat dafür den Knopf „Im Canvas“: Er bittet den Agenten, dasselbe auf der Fläche zu öffnen.

### Groß öffnen

Die Karte im Chat kann den Chat nur bitten, sie groß zu zeigen; Claude Desktop entscheidet selbst und zeigt sie groß nur über den Pfeil an der Karte. Deshalb öffnet `zds_canvas` mit `serve` die Fläche selbst im Browser, und die Karte bietet „Im Browser öffnen“ an, wenn der Chat ablehnt. Abschalten mit der Umgebungsvariable `ZDS_NO_BROWSER`.

### Teilen und gemeinsam arbeiten

`npx zds canvas serve --share` zeigt die Fläche im lokalen Netz. Der Link trägt einen Schlüssel, ohne ihn gibt es nichts zu sehen; der Browser merkt ihn sich als Cookie. Wer den Link hat, kommentiert, verschiebt und sieht die Zeiger der anderen mit Namen; oben in der Mitte stehen die Kürzel der Anwesenden und „Teilen“ mit dem Link. Änderungen von anderen und von Agenten kommen sofort an. Alles bleibt auf diesem Rechner und in diesem Netz, kein fremder Dienst; die Fläche ist erreichbar, solange der Rechner sie zeigt.

### Kommentare und Stapel

Offene Kommentare gehen gesammelt als fester Stapel an den Agenten. Was danach dazukommt, gehört zum nächsten.

*Stand eines Kommentars*

| Stand | Wer setzt ihn | Bedeutung |
| --- | --- | --- |
| offen | Mensch | angeheftet, noch nicht übergeben |
| im Stapel | Mensch | mit `batch` oder dem Knopf auf der Fläche übergeben |
| in Arbeit | Agent | mit `claim` übernommen |
| bereit | Agent | umgesetzt, mit Ergebnis-Fassung und einem Satz dazu |
| blockiert | Agent | geht nicht, mit Grund |
| geschlossen | Mensch | nur ein Mensch schließt, auf der Fläche oder im Terminal |

```bash
npx zds canvas tasks --for claude
npx zds canvas claim 02-fehler:c1 --agent claude
npx zds canvas push --template contact-form --plan-file plan.json --parent 02-fehler --name "Kurzer Text"
npx zds canvas ready 02-fehler:c1 --frame 08-kurzer-text --text "Fehlertext gekürzt."
npx zds canvas blocked 02-fehler:c2 --text "Regelkandidat, wartet auf Freigabe."
```

Über MCP (`zds_canvas`) kann ein Agent nicht schließen. Einen Kommentar vom Typ `regel` übernimmt er nie selbst ins Manifest: Er meldet ihn als Regelkandidaten und wartet auf die Freigabe. Ein Kommentar mit `@claude` oder einer Rolle (`@entwerfer`, `@kritiker`) ist auch ohne Stapel sofort ein Auftrag.

Ändert eine Nachfolgerin den Baustein, an dem ein offener Kommentar hängt, gilt er als überholt. Die Fläche fragt dann, ob er noch gilt.

### Regeln des Teams

Aus Kommentaren vom Typ `regel` werden Regelkandidaten. Der Weg folgt Replica von GitHub Design: Der Agent ordnet und schlägt vor, entscheiden und veröffentlichen kann nur ein Mensch.

1. Ein Kommentar bekommt ein Thema: auf der Fläche im Kommentar oder mit `zds canvas label <Nummer> --theme <thema>`. Mit `--against` zählt er als Gegenstimme.
2. `zds canvas candidates` zeigt je Thema die Belege aus allen Flächen im Ordner. Reif ist ein Thema ab 2 Kommentaren, 2 Flächen und 2 Personen. Strittig ist es, wenn mindestens so viele Personen dagegen sind wie dafür.
3. `zds canvas propose --theme <thema> --text "…"` schlägt den Wortlaut vor.
4. Annehmen oder ablehnen: auf der Fläche bei den Kommentaren unter „Regelvorschläge“ oder mit `zds canvas accept` und `reject`. Über MCP ist beides gesperrt.
5. `zds canvas publish` schreibt `REGELN.md` neben die Flächen: je Regel eine Zeile mit Quelle und Datum. Kommentartexte und Namen kommen nicht hinein.

Kommt nach einer Entscheidung ein neuer Beleg dazu, gilt die Freigabe als überholt und die Fläche sagt es. Agenten lesen die angenommenen Regeln mit `zds canvas rules`; sie leiten an und überstimmen nie den Auftrag der Person. Ins Manifest und in `zds check` kommt eine Regel erst, wenn jemand sie dort als Prüfung schreibt.

### Ordner

*Aufbau*

| Ort | Inhalt |
| --- | --- |
| `zds-canvas/` | im Projekt, alle Flächen |
| `zds-canvas/<fläche>/canvas.json` | Titel, Auftrag, Lage der Dinge, letzte Ansicht |
| `zds-canvas/<fläche>/<nr>-<name>/` | ein Ding: `plan.json`, `meta.json`, `comments.json` (Quelle), `render.html`, `check.json` (erzeugt) |
| `zds-canvas/<fläche>/stapel/` | jeder übergebene Stapel, unveränderlich |
| `zds-canvas/<fläche>/index.html` | erzeugt, zum Ansehen ohne Server |
| `zds-canvas/regeln.json` | Themen, Wortlaut und Entscheidungen für alle Flächen |
| `zds-canvas/REGELN.md` | erzeugt: die angenommenen Regeln für Agenten |

- Nummern bleiben. Ein Ding wird nie umbenannt oder verschoben, sonst zeigen Kommentare ins Leere.
- Wo etwas auf der Fläche liegt, steht in `canvas.json`. Verschieben ändert nie eine Fassung.
- Verwerfen statt löschen: `zds canvas discard <id>` nimmt ein Ding von der Fläche, der Ordner bleibt.
- In die Versionsverwaltung gehören die Quellen und die Stapel. Das Erzeugte entsteht neu.
- Privat als Vorgabe: Nichts verlässt den Rechner, solange niemand den Ordner teilt.

> **Noch nicht da:** Live-Cursor und Anwesenheit mehrerer Menschen, Bildschirmfotos im Ordner, Achsen-Matrix, Stammbaum mit Diff, eine Ansage je Rastpunkt aus der Vorlage, Bausteine zwischen Gruppen verschieben oder neu einfügen.

## Was noch nicht gebaut ist

Der Brief beschreibt mehr. Offen sind: der Modus-Parameter als eigener Schalter, der Seitentyp-Router, `zds_patch`, das Bewertungsset, weitere Vorlagen mit Vertrag (Paywall zuerst), die Auswertung echter Seiten und die Wirkungsdaten. Ob Twombly oder Claude Design als Fläche reichen, ist noch nicht live getestet.
