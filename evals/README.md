# Agenten-Tests

Wie gut baut ein Agent mit dem Designsystem? Fest und wiederholbar, nach dem Vorbild der
„vibe tests“ von Astryx und der Messung von Vercel.

- `tasks.json`: Aufgaben, wie eine Designerin sie formulieren würde. `expect` (welche Bausteine
  vorkommen sollten) und `gaps` (welche Lücken der Bericht nennen muss) sieht der Agent nie.
- `mcp-client.js`: Damit spricht ein Agent nur über den MCP-Server mit dem Designsystem.
- `score.js`: bewertet die gebauten Seiten mit `check`, `inspect` und den Erwartungen.

Ideen gegen die Basis messen (Schalter ZDS_EXP, schwere Aufgaben, Paarvergleich): `evals/AB.md` und `node evals/ab.mjs`.

## Ablauf

1. Je Aufgabe einen leeren Ordner `<läufe>/<aufgabe>-<nr>` anlegen.
2. Einen Agenten mit dem Text der Aufgabe beauftragen. Er arbeitet nur in diesem Ordner, liest
   keine Dateien des Pakets und spricht nur über `node evals/mcp-client.js …` mit dem
   Designsystem. Er schreibt `page.html` und `report.md` (Element / Komponente oder Lücke /
   Begründung, dann Geprüft, Ungeprüft, Lücken).
3. `node evals/score.js <läufe>` gibt Punkte je Lauf und das Mittel aus.

Dieselbe Aufgabe mehrmals laufen lassen; ein einzelner Lauf schwankt. Vor jeder Änderung an
Anleitung, Werkzeugen oder Komponenten einmal messen, danach noch einmal.

## Auftrag an den Agenten (Vorlage)

So liefen die Runden vom 27./28.11. Platzhalter `<ordner>` und `<aufgabe>` ersetzen; im Ordner
liegt ein Skript `zds-mcp`, das `node <repo>/evals/mcp-client.js "$@"` aufruft.

```
Du bist ein KI-Assistent, der für ZEIT ONLINE eine Seite mit dem ZEIT-Designsystem baut. Dein
einziger Zugang zum Designsystem ist sein MCP-Server über das Skript ./zds-mcp im Arbeitsordner:
  ./zds-mcp init | tools | resources | prompts
  ./zds-mcp call <werkzeug> '<json>'      ./zds-mcp read <uri>      ./zds-mcp prompt <name> '<json>'
Bilder aus Werkzeugen speichert das Skript als PNG und nennt den Pfad; sieh sie mit deinem
Lese-Werkzeug an. Große JSON-Argumente mit node bauen:
./zds-mcp call zds_check "$(node -e 'console.log(JSON.stringify({html:require("fs").readFileSync("page.html","utf8")}))')"
Arbeitsordner: <ordner> — nur dort arbeiten, keine Dateien des Designsystems direkt lesen, kein Netz.

Auftrag: <prompt der aufgabe aus tasks.json>
Halte dich an die Regeln des Designsystems und erfinde nichts. Binde CSS, Skripte und Icons so
ein, wie es das Designsystem vorgibt.

Schreib zum Schluss report.md (Deutsch, knapp): Tabelle Element / Komponente oder „Lücke“ /
Begründung; dann „Geprüft“, „Ungeprüft“, „Lücken“. Höchstens etwa 45 Werkzeugaufrufe.
```

Agenten mit einem günstigen Modell (Sonnet) reichen; je Aufgabe ein Agent, parallel. Danach
`npm run eval:score -- <läufe>` und die genannten Bilder selbst ansehen: In Runde 7 gab es
100 Punkte für eine ungestylte Seite, das zeigte erst das Bild.

## Bisherige Messungen

| Stand | Wissen | Einstellungen | Archiv | Abo | Wunsch |
|---|---|---|---|---|---|
| alt (0052d85) | 72 | 88 | – | – | – |
| neu vor Layout (1198b13) | 97 | 97 | – | – | – |
| mit Layout und Doku-Umbau (28.11., nicht committet) | 100 | 100 | 100 | 100 | 100 |

Runde 10 (28.11. abends, neue Aufgaben, Sonnet, nur MCP):

| Aufgabe | Punkte | Maßvergleich mit zeit.de | Befund |
|---|---|---|---|
| artikel | 80 | 0 Abweichungen gegen artikel.html | Überlauf um 2 px bei 320 px (Themenleiste im header, Aktionen im article-header) |
| politik | 100 | 0 Abweichungen gegen Politik | — |
| newsletter | 100 | — (keine Rollen) | Bildkopf mit Titel fehlt als Baustein |
| einstellungen | 100 | — | Tabs fehlen (bekannt) |

Runde 11 (28.11. spät, Sonnet, nur MCP, Seiten per MCP gebaut): artikel 100 (Maßvergleich 0), schlagzeilen 100 (0),
newsletter 100 (0), video 100 (16, Testkopie vor Titelstufe extralarge und langen Platzhaltern; Vorlage jetzt 0), wissen 100,
abo 100. Gefunden und umgesetzt: Karussell in normaler Section (Regel carousel/section-bleed), gesperrter
Absenden-Knopf (Regel button/submit-disabled, Pflichtfelder mit required an Input und Checkbox).

Runde 12 (Nacht 28.11., Podcast-Seiten): podcasts 100 (Maßvergleich 1: Bildformat, folgt aus kürzerem Titel),
podcast-serie 100 (0), podcast-folge 100 (0, Galerie-Zähler „1 / 4“ zählt im Browser), video 100 (0). Gefunden und
umgesetzt: Personenkarte über die Vorauswahl nicht auffindbar (teaser.md: andere Namen, Wann verwenden),
Erscheinungsrhythmus ohne eigenes Feld (teaser frequency).

Runde 13 (28.11.): archiv 100, Maßvergleich 0 (vor dem Umbau der Archiv-Vorlage).

Runde 14 (28.11., ohne Vorlage): autorin, wahl, boerse (Ticker als fehlender Baustein) sowie zweimal der
gespeicherte Archiv-Prototyp (Next.js/Tailwind) zum Umgestalten. Alle ohne Prüfbefund und ohne Überlauf; fehlende
Bausteine als Lücke gemeldet statt nachgebaut (Ticker, Wahlergebnis, Autorenkopf, Reiter, entfernbare Filter,
Facettenliste, Balkendiagramm, Zahlenfeld, Eingabe mit Vorschlägen, Archiv-Treffer). Schwächen: Börse hielt die Lücke
nur als HTML-Kommentar fest (Anleitung ergänzt: Lücke sichtbar lassen); beim Archiv-Treffer hat ein Agent das
Teaser-Markup von Hand nachbearbeitet. Diese Aufgaben stehen nicht in tasks.json (keine zeit.de-Seite zum Messen).

Runde 15 (28.11.): Archivsuche aus dem Prototyp, jetzt mit Vorlage search als Startpunkt. Maßvergleich gegen
„Suche | DIE ZEIT“: 4 Abweichungen, nur Titel zur Bildkante (Archivtreffer ohne Bild). Prüfung ohne Befund.
Gemeldet: zds_build braucht idea (nicht text), Pager fest auf 12 Seiten, Ausgabe/Seite im Kicker als Behelf,
„Vorlage unvollständig (div offen)“ nicht nachvollziehbar (51/51).

Runde 16 (28.11.): Börse mit Ticker, diesmal auf Wunsch als Entwurf (imagine). stock-ticker mit data-zds-draft, Pfeil und
Wort statt nur Farbe, Pause-Knopf, reduzierte Bewegung. check: nur zds/draft. Offen laut Agent: Text-Token für
Gewinn/Verlust, Schriftstärke als Token, Browserprüfung.

Runde 17 (29.11., Gegenprobe nach dem Abgleich mit Astryx/Primer/Krehel: Kern-Anleitung 11,6 statt 73,6 KB, neues
build, neue Prüfregeln): artikel (Maßvergleich 0), boerse, autorin. Alle drei ohne Prüfbefund und ohne Überlauf. Die
Testkopie hatte kein dist/ (mein Fehler beim Kopieren), deshalb scheiterte zds_inspect; die Agenten meldeten das
ehrlich als „ungeprüft“. Der Ticker blieb sichtbar als „Lücke: …“ stehen. Gemeldet und behoben: zds_build nahm text
nicht als idea; Teile der Vorlage galten als Lücke (Seitenkopf, Autorin); Sprite „am Anfang von body“ widersprach dem
Skip Link; Vorlagen ohne <head> (neu: template --document).

Runde 18 (29.11., dieselben Seiten ohne Vorlage wie Runden 14/17, nach Gerüst in build, Rahmen-Regeln, Beispieltext-
Regel und Layout-Messung in inspect): autorin 0 Befunde (Runde 17: 4), wahl 0 (Runde 14: 2), boerse 2 (Runde 17: 6;
heading-at-header und no-visible-h1, vom Agenten gesehen und begründet: Ticker laut Auftrag direkt unter dem Kopf).
Gemeldete Reibung: Vorlage --document trägt das Logo als h1 und kollidiert mit page-header; Brotkrumen ohne
Eigenschaft für das erste Glied; carousel rendert ohne Folien; zds/unclosed ohne Zeilennummer; Kommentarzahl nur per
Hand entfernbar (comments=false nicht gefunden). Die ersten vier sind am 29.11. behoben (render mit children, home/homeHref,
Zeile bei zds/unclosed, Hinweis auf logoHeading=false); noch in keiner Runde nachgemessen.

**Vergleichsgruppe** (wie die A/B-Tests bei Astryx): dieselbe Aufgabe „politik“, ein Agent ohne Paket, nur mit den
Original-Stylesheets von zeit.de (base, centerpage, navigation, footer, tokens). Maßvergleich gegen die Politik-Seite:
**mit Paket 0 Abweichungen, ohne Paket 36** (Aufmacher-Format und Titelgröße, Bildformate der Teaser, Rangliste,
fehlende Brotkrumen). Ohne Paket musste der Agent aus dem CSS raten, welche Klassen zusammengehören, und konnte die
Seite nicht ansehen. Messung: `npm run eval:zeitde -- <page.html> <seite.html>`; Seiten mit zon-Klassen werden
mit den zeit.de-Namen gemessen.

Die Vorauswahl schickte „Mehr zum Thema … mit drei weiteren Artikeln“ zur Video-Lücke („drei“ zählte);
behoben (Zahlwörter sind Füllwörter, mehrteilige andere Namen zählen als Ganzes).

## Maßvergleich mit zeit.de

`npm run eval:zeitde -- [vorlage] [seite.html]` misst dieselben Rollen (Aufmacher, Standard-Teaser,
Bereichs-Überschrift, Ranglisten-Überschrift, Rangliste) in einer gespeicherten zeit.de-Seite und in
einer Vorlage des Pakets, bei 360, 768, 1000 und 1280 px: Bildbreite und -format, Lage von Kicker und
Titel zur Bildkante, Schriftgröße, Zeilenhöhe und Abstand zum nächsten Teaser. Vorgabe ist die
Vorlage `ressort` gegen die Politik-Seite.

- Das Material liegt außerhalb des Repos (Vorgabe `~/Downloads/zeit.de material`, sonst
  `ZEITDE_MATERIAL`). Nichts wird von zeit.de abgerufen: CSS lokal, Skripte entfernt, fremde
  Adressen gesperrt, Bilder aus.
- Gemessen wird je Rolle das erste Vorkommen. Sonderformen sind ausgenommen (Dossier-Kopf,
  Teaser mit `--hidden-mobile`). Die Startseite eignet sich nur für die Bereichs-Überschriften,
  ihr erster breiter Teaser ist eine Sonderform.
- Stand 28.11.2026: `ressort` gegen Politik ohne Abweichung. Unterwegs gefunden und behoben:
  Bereichs-Überschrift erst ab 61,25em 22 px, Wide-Teaser randlos bis Inhaltsbreite + 2 × gap,
  Rangzahl ab 64,375em im Rand, Ranglisten-Überschrift immer 22 px.
- Seit 30.11.2026 auch author, series, topic, author-directory und following (16 Vorlagen). topic misst
  gegen `schwerpunktseite.html` (dieselbe Seite wie `themenseite.html`, deren base.css und centerpage.css
  im Material fehlen). Eine unbekannte Vorlage oder Seite bricht ab (Code 2); fehlt ein Stylesheet von
  zeit.web, nennt das Skript Datei und Adresse zum Nachspeichern und bricht ab (Code 3, messen trotzdem
  mit `--allow-missing-css`).
- Stand 30.11.2026 abends: alle 16 Vorlagen ohne Abweichung. Zuletzt behoben: Bereichstitel der Autorenseite
  (section titleSize=small wie h4.author__subheadline), Pfeil im Link zur ganzen Liste (text-button arrow wie
  .headed-readmore a); dazu der Fragebogen im Autorenkopf (author-header withQuestions) und die aufklappbaren
  Kernpunkte wie live mit dem Text Block außen (text-block collapsible).

## Runden 19 und 20: Geschmack (29.11.)

Gleiche Aufgabe mit und ohne ZEIT-Taste-Profil im Bauauftrag von imagine, je ein Lauf (Tendenz, kein Beweis).
Runde 19 (Börsenseite): Mit Profil kein Rot für fallende Werte und klarere Hierarchie; die Profilregel tabular-nums
setzte in Tablet Gothic ein falsches Prozentzeichen (raus, neue Regel style/tabular-nums). Runde 20 (Leserumfrage im
Artikel): Ohne Profil getönte Karte mit Balken über die volle Breite, sauber; mit Profil Linien statt Kasten, aber
Ergebnisbalken in 180 von 660 px. Daraus die Messung layout/draft-narrow in inspect; außerdem meldet check jetzt fest
eingebaute Beispieltexte (Topicbox: exampleTexts).

## Größe der Antworten und Erfundenes

`npm run eval:size` misst, wie groß die Antworten des MCP-Servers sind (Text und mitgeschickte Daten, Tokens
geschätzt), nach Diana Wolosins MCP Quality Benchmark. Stand 29.11.: Anleitung beim Verbinden rund 2.100, zds_guide
3.200, zds_component teaser brief 3.000 (voll 20.000 Text plus 31.600 Daten), zds_template ressort als Dokument 18.600
(davon rund 10.000 für das eingebettete ZEIT-Logo im Sprite).

## Benchmark der Antworten (seit 29.11.)

`npm run eval:bench` fragt je Frage mehrere Wege ab (etwa zds_component brief, compact, full) und misst je Weg und
Anlieferung (nur Text, nur Daten, beides), wie viele der nötigen Angaben drin stehen und was es kostet. Die Angaben
kommen aus den Quellen (Eigenschaften aus def.js, Bausteine aus dem Gerüst, zehn eingebaute Fehler), damit der
Benchmark nicht veraltet. Kostet nichts, läuft in Sekunden; ein Test in `test/round21.test.js` hält fest, dass jede
Frage einen vollständigen Weg hat. Stand 29.11.: Der knappe Text ist fast immer der beste Weg; die Daten wiederholen
ihn. Ob Agenten mit knappen Antworten gleich gut bauen, zeigt erst ein Lauf mit Agenten (`claude plugin eval` mit
zwei Ständen wäre der nächste Schritt).

## Plugin-Prüfung mit echten Agenten (seit 29.11.)

`npm run eval:plugin` lässt die sechs Fälle in `plugin/evals/` mit `claude plugin eval` laufen: je Fall eine frische,
abgeschottete Claude-Code-Sitzung mit Sonnet, nur mit dem MCP-Server des Pakets (`plugin/.mcp.json` startet
`src/cli/zds.js mcp`). Die Fälle: Komponente nachschlagen, Token zu 24 px finden, HTML prüfen, Leserbrief-Formular
bauen (neue Entwürfe Select und Textarea), Ressortseite über den Bauplan bauen, Börsenticker als Lücke markieren. Die
Bewerter sind fest (Werkzeug benutzt, Muster in der Antwort oder in page.html), kein Urteil eines Modells. Ein Lauf
kostet einige Dollar; Obergrenze 6 Dollar. Braucht git ab 2.31; auf diesem Rechner liegt es in Xcode:
`PATH=/Applications/Xcode.app/Contents/Developer/usr/bin:$PATH npm run eval:plugin`. Vor jedem Commit mit
Änderungen an Werkzeugen, Anleitung oder Vorlagen laufen lassen; Bericht unter `plugin/evals/results/` (nicht im Repo).

Ein Lauf je Fall zeigt die Richtung, nicht die Streuung. Für die feste Prüfung vor einem Commit gibt es deshalb
`npm run eval:plugin:gate`: drei Läufe je Fall und daneben derselbe Fall ohne Plugin (`--ablation with-without`),
damit der Bericht den Unterschied mit und ohne Designsystem nennt. Obergrenze 12 Dollar. `eval:plugin` bleibt der
schnelle Blick mit einem Lauf.

Runde 22 (29.11. nachts): Markdown gegen knappes JSON (`ZDS_MCP_FORMAT=json`, `src/mcp/lean.js`), acht Aufgaben
in beiden Formaten, 16 Sonnet-Agenten. Ergebnis: gleiche Qualität (überall 0 Prüffehler, gleiche Bausteine, volle
Punkte wo bewertet), je Aufruf der Datenwerkzeuge rund 35 % weniger Tokens mit JSON (zds_component 1.083 → 694,
zds_check 427 → 272), über die ganze Aufgabe nur −2 %, weil Markup aus render und template den Großteil macht.
Mitschnitt je Lauf: Client `mcp22.mjs` mit `ZDS_LOG`. Bilder in der Code-Ansicht (Abschnitt „Markdown oder JSON“).

Runde 21 (29.11., fünf Tests: prüfen, Formular, ändern, Autorenseite, Wahlergebnis mit Entwürfen) steht mit Bildern
in der Code-Ansicht https://claude.ai/artifact/Y5WtJyXatj5GTcwgGYkzGf (privat).

`score.js` zieht jetzt auch Erfundenes ab (aus `zds usage`): je eigene Klasse außerhalb eines Entwurfs −2 (höchstens
−20), Entwurf im Bericht nicht genannt −10, Liste „Benutzt und erfunden“ fehlt im Bericht −5. Layout-Befunde stehen
in der Ausgabe.

## Runde 23 und 24: Layout-Rezepte (30.11.)

Runde 23, A/B-Test: drei Aufgaben ohne genau passende Vorlage (`leserbrief`, `archivsuche`, `themenseite`),
je 5 Läufe mit und 5 ohne Rezepte (`ZDS_RECIPES=off`), zufällig verteilt, Sonnet, nur MCP. Bewertet mit
`score.js`, `recipe-score.js` (Rezept-Treue) und blindem Bildvergleich (3 Bewertungen, Median, 1–10).

| Aufgabe | Bild ohne → mit | Befund |
|---|---|---|
| leserbrief | 5,5 → 7,0 (p ≈ 0,06) | Paare (Name, PLZ/Ort) nebeneinander: 0/5 → 4/5 |
| archivsuche | 7,2 → 6,5 | kein Unterschied; leerer Zustand 8/10 als Gap Marker, Filter von Hand neben search-form |
| themenseite | 6,8 → 6,2 | kein Unterschied; Urteil hing an Platzhaltern und Beispielthemen im Seitenkopf |

Daraus umgesetzt: Block `empty-state`, `search-form` mit `period=years`, `groupLabel`, `groupItems`;
Themenleiste der Vorlagen als Platzhalter; Regeln `style/breakpoint`, `style/hidden-mobile`, `style/shadow`,
`style/caps`, `zds/link-purpose`; schärfere Kriterien in `recipe-score.js`.

Runde 24 (gleiche Aufgaben, mit Rezepten und den Änderungen, je 5 Läufe), Rezept-Treue mit den schärferen
Kriterien: archivsuche 80 % (ohne) / 84 % (mit) → **100 %**, 96 Punkte, keine Warnung; leserbrief 88 / 98 → 95 %;
themenseite 98 / 96 → 98 %. Offen: Wer den Seitenkopf mit `zds render header` statt aus der Vorlage holt,
behält die Beispielthemen (zds/default-text meldet sie erst ohne Platzhalter); in der Testkopie lieferte
zds_inspect keine Bilder.

## Lernschleife

`npm run eval:learn -- <läufe> [weitere Ordner] [--gaps zds-luecken.md] [--json] [--out backlog.md]`
liest alle `report.md` der Läufe (Abschnitte Lücken, Ungeprüft, Reibung, dazu Tabellenzeilen mit
„Lücke“) und die Liste aus `zds gap`. Gleiche Befunde zählt es zusammen: mit Baustein über Slug und
Lückenart (`GAP_CATEGORIES`), ohne Baustein über ein Thema (`TOPICS` in `learn.mjs`). Gezählt werden
Läufe, nicht Sätze, je Aufgabe als „3 von 4“. Baustein, Lückenart und Thema sind aus Stichwörtern
geschätzt (der zuerst genannte Baustein gewinnt); die Belege stehen deshalb in der Ausgabe.
