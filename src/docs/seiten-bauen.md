---
title: Seiten bauen
summary: Wie aus Bausteinen eine Seite wird, die aussieht wie zeit.de — von außen nach innen, mit den Maßen von zeit.de. Jeder Abschnitt endet mit einer Prüfung, die man selbst machen kann.
category: Erste Schritte
order: 2
updated: November 2026
---

Eine Seite entsteht von außen nach innen: 1. Rahmen, 2. Aufbau, 3. Abstände, 4. Verhalten auf schmalen Bildschirmen; erst dann die Inhalte. Wer mit den Inhalten anfängt, landet bei einer Spalte aus Kästen, und so sieht zeit.de nie aus. Die Maße stammen aus dem CSS von zeit.de.

## 1. Rahmen: Page und Seitenart

Jede ganze Seite steht in einer [Page](page): höchstens 62,5rem breit, mittig, mit genau einem `<main>`. `npx zds render page` liefert drei Stellen:

- **Kopf** vor `<main>`: zuerst der [Skip Link](skip-link) auf die id von `<main>`, dann der Seitenkopf (`zds render header`).
- **Inhalt** in `<main>`: Abschnitte oder ein Artikel.
- **Fuß** nach `<main>` (`withFooter`, standardmäßig an): Brotkrumen (`zds render breadcrumbs`), darunter der [Footer](footer), klein und in Inhaltsbreite.

`zds check` meldet einen fehlenden Kopf oder Fuß (`page/site-header`, `page/site-footer`) und Brotkrumen in `<main>` (`page/breadcrumbs-place`). Kein eigener Rahmen mit `max-width` und `margin: auto`: Er rückt alles ein zweites Mal ein.

So machen es die Vorlagen heute:

| | Übersicht | Artikel | Schmale Seite | Service |
|---|---|---|---|---|
| Überschrift (h1) | Logo im Seitenkopf (`ressort`, `video`), Bildkopf (`newsletter`, `podcasts`), Page Header (`headlines`, `archive`), Heftkopf (`volume`), nur für Screenreader (`search`) | Titel im Artikelkopf | Logo im Seitenkopf | Page Header |
| In `<main>` | Seitenkopf oder Aufmacher, dann Abschnitte (Section) | ein [Article](article), ohne Section drumherum | Podcast-Kopf, dann Abschnitte in 46,25rem | Page Header, dann Abschnitte mit Formularen |
| Vorlage | `ressort`, `video`, `podcasts`, `newsletter`, `headlines`, `archive`, `search`, `volume` | `article`, `podcast-episode` | `podcast-series` (Page `contentWidth: narrow`) | `account-settings`, `subscription-order` |

Was füllt, was begrenzt ist:

- **Ganze Seite (62,5rem):** Seitenkopf, Bildkopf, Bild des Aufmachers (Teaser `layout: wide` mit `lead`), `z-article__item--large`.
- **Inhaltsbreite (55,75rem):** Section `content`, Page Header, Bild des breiten Teasers, Seitenfuß, `z-article__item--wide`. Auf der schmalen Seite 46,25rem, nur der Fuß bleibt breit.
- **Textspalte (41,25rem):** Artikeltext ab 48em. Lesetext nie in voller Inhaltsbreite: Die Zeilen werden zu lang.
- **Randlos:** Section `bleed` (Karussell); auf dem Handy das Bild des breiten Teasers und `z-article__item--rimless`.

**Wer den Rand setzt:** Wie auf zeit.de bringt jeder Bereich seinen Seitenrand (`--z-gap`) selbst mit: Section, Article, Page Header, Seitenfuß, ein breiter Teaser direkt in `<main>`. Was bis an den Rand reicht (Bildkopf, Bild des breiten Teasers, Karussell), hebt ihn selbst auf. Eigenes CSS setzt keinen Rand um diese Bausteine. Standard- und Listen-Teaser, Grid, Stack und Formulare haben keinen Rand: Sie gehören in eine Section, sonst kleben sie am Bildschirmrand.

Prüfen: genau ein `<main>`; der erste Tab zeigt „Zum Inhalt springen“; bei 1280 px trifft eine senkrechte Linie an der linken Kante der Abschnittsüberschriften auch die Teaser und die Brotkrumen.

## 2. Aufbau: Abschnitte und was darin steht

Jeder inhaltliche Block ist eine [Section](section) mit Überschrift. Wie in den Vorlagen: Abschnittsüberschriften h2, Teaser-Titel darin h3. Zwischen zwei Sections steht von selbst eine Linie mit dem Abschnittsabstand.

| Seitenart | Reihenfolge in `<main>` |
|---|---|
| Ressortseite | Abschnitt ohne Überschrift mit Aufmacher und Standard-Teasern, Ressort-Bereiche, Rangliste, Blättern |
| Video, Podcasts | Bildkopf (Podcasts), Aufmacher, Karussells, Abschnitte |
| Liste, Archiv, Suche | Page Header (Suche: Formular), Liste oder Übersicht, Blättern |
| Heft | Heftkopf, Heftnavigation, Abschnitte je Ressort |
| Artikel | ein Article: Kopf, Text, Newsletter |
| Service | Page Header, Hinweis, Abschnitte mit Formularen, Aktion am Ende |

**Aufmacher:** Auf der Ressortseite ist es der erste Teaser im ersten Abschnitt ohne Überschrift (`layout: wide`, `titleSize: large`). Auf Video- und Podcast-Seiten steht er mit `lead` direkt in `<main>`, ohne Section und ohne Linie. Artikel-, Listen-, Such-, Archiv- und Service-Seiten haben keinen.

**Ohne Überschrift** (`headed: false`, Abstand ohne Linie) nur, wo die Seitenüberschrift oder der vorige Abschnitt den Inhalt schon benennt:

- der Aufmacher-Bereich am Anfang der Ressortseite,
- Blättern am Ende,
- ein Hinweis direkt unter dem Page Header,
- der einzige Inhalt, den der Seitenkopf benennt (Newsletter-Liste, Heftübersicht, Suchformular und Treffer),
- ein Karussell direkt unter dem Aufmacher, über `label` benannt.

**Breite:** `content` für alles, `bleed` nur für ein Karussell. `wide` und `full` nutzt keine Vorlage. Abstände zwischen Abschnitten nicht selbst setzen.

### Teaser wie auf zeit.de

Nachgemessen an den gespeicherten Seiten (Startseite, Politik): Teaser stehen **direkt untereinander** im Abschnitt, ohne Stack oder Grid; jeder bringt seinen Abstand nach unten mit, im Stack verdoppelt er sich. Die Zahl der Teaser folgt aus dem Aufbau des Bereichs, nicht aus einer Vorgabe je Seite.

| Position | Teaser |
|---|---|
| Erster Teaser eines Bereichs | breit (`layout: wide`, `titleSize: large`), Bild in Inhaltsbreite |
| Danach im selben Abschnitt | Standard, ohne Linie dazwischen (Blocks `teaser-list`, `ressort-area`) |
| Rangliste („Meistgelesene Artikel“) | eigener Abschnitt, Grid `featured`: Platz 1 mit Bild groß links, 2 und 3 ohne Bild rechts (Block `most-read`) |
| Trefferliste, Folgen, schmale Spalte | Liste (`list`, bei Podcasts `list-audio`) |
| Karussell | Poster (`poster`, auf der Podcast-Übersicht `poster-tiny`) |
| Serien, Autorinnen | Cell |
| Schlagzeilen | [News Teaser](news-teaser) |

Ressort-Bereich: verlinkte Überschrift mit Pfeil, zwei bis drei Themen-Links, ein breiter und zwei bis drei Standard-Teaser.

### Nebeneinander, untereinander, zum Wischen

| Zahl der Einträge | Behälter |
|---|---|
| ein Baustein | direkt im Abschnitt |
| Teaser, Treffer, Folgen untereinander | direkt im Abschnitt, ohne Behälter |
| zwei gleichwertige, oder Paare (in den Vorlagen 4 Kacheln) | Grid `halves` |
| drei mit Rangfolge | Grid `featured` |
| viele gleiche kleine (Titelseiten, Hefte) | Grid `auto` (Spalten ab 15rem) oder `auto-narrow` (ab 10rem) |
| ab 3 zum Wischen (in den Vorlagen 5 Poster, in der Galerie 4 Bilder) | Carousel in Section `bleed` |
| Schalter, Formularzeilen, Knopfreihen | Stack |

- **[Grid](grid):** dazu `narrow-wide` / `wide-narrow` (gut 40 / 60). Standard- und breite Teaser nie in Spalten, sie zerfallen dort; in die schmale Spalte gehören Listen-Teaser.
- **[Stack](stack):** `gap` small, medium oder large, `stretch` für volle Breite, `direction: horizontal` für eine Reihe. Keine Liste von Teasern hinein (zwei oder mehr gehören in Section oder Grid); ein einzelner Teaser mit Markierung oder Knopf als Kachel geht.
- **[Carousel](carousel):** Überschrift und Linie bleiben in der Inhaltsbreite, die Reihe läuft bis an den Rand. In einer normalen Section wird es doppelt eingerückt.
- Kein eigenes `display: grid` mit Spalten, kein `display: flex` für Spalten oder mit `flex-direction: column` und `gap`.

### Behälter: so schwach wie möglich

Das schwächste Mittel, das reicht: 1. **Abstand** (Teaser untereinander, Felder im Stack), 2. **Linie** (zwischen Abschnitten und Listen-Teasern, um Newsletter-Anmeldung und Topicbox), 3. **Abschnitt** (Section), 4. **Fläche** ([Box](box), [Notice Box](notice-box), Teaser `tile`, Printbox). Höchstens eine Fläche je Seite außerhalb des Artikeltexts; so halten es alle Vorlagen. Testfrage: Wird der Inhalt ohne Fläche falsch gelesen, etwa ein Hinweis als Teil des Textes? Wenn nein, keine Fläche; nie eigene Rahmen oder Hintergründe um Abschnitte.

Darin nur Bausteine aus `zds render`; eigenes CSS nur mit Tokens (`zds tokens --purpose Abstand`). Je Abschnitt höchstens eine Hauptaktion (Button Primary), alles andere leiser; „Nächste Seite“ im Pager zählt nicht. Gleiche Einträge als Liste oder Raster, nicht jeder in eigenem Kasten.

Prüfen: Die Überschriften untereinander ergeben ein sinnvolles Inhaltsverzeichnis; mit zugekniffenen Augen liest man zuerst die Seitenüberschrift, dann die Abschnitte, dann die Einträge, und kein Kasten sticht hervor.

### Formulare: Felder anordnen

Formulare entstehen aus denselben Behältern wie Seiten. Ohne Anordnung stapeln sich alle Felder in einer schmalen Spalte, und daneben bleibt die halbe Seite leer. Diese Regeln gelten für Suchen, Filter, Bestellungen und Einstellungen.

| Fall | So anordnen | Baustein |
| --- | --- | --- |
| Zwei Felder, die zusammen eine Angabe bilden: „Jahr von“ und „Jahr bis“, PLZ und Ort, Vor- und Nachname | In eine Reihe, auf dem Handy untereinander | `grid` `columns=halves` |
| Kurze Werte (Jahr, PLZ, Menge, Datum) | Schmale Felder, mehrere in einer Reihe | `grid` `columns=auto-narrow` |
| Freitext (Suchbegriff, Name, E-Mail, Nachricht) | Volle Breite | `input` direkt im Abschnitt |
| Auswahl aus festen Möglichkeiten | Radios oder Checkboxen als Gruppe mit Überschrift; mehrere Gruppen nebeneinander | `search-form` oder `fieldset` mit `legend`, Gruppen in `grid` `columns=auto` |
| Felder einer Gruppe untereinander | Gleichmäßiger Abstand | `stack` `gap=medium`, zwischen Gruppen `gap=large` |
| Absenden | Ein Hauptknopf am Ende; leise Aktionen (Zurücksetzen, Abbrechen) als Text Button daneben | `button` `variant=primary`, `text-button` |

- **Höchstens zwei Freitext-Felder nebeneinander.** Drei und mehr nur, wenn sie zusammen eine Angabe bilden (Tag, Monat, Jahr).
- **Reihenfolge wie gedacht:** zuerst das Wichtigste (der Suchbegriff), dann die Eingrenzungen. Filter stehen direkt unter dem Suchfeld, nicht in einer eigenen Spalte daneben.
- **Beschriftung über dem Feld.** Input bringt sie mit; der Platzhalter ist nur ein Beispiel („z. B. 1946“), nie die einzige Beschriftung.
- **Keine eigene Breite per CSS.** Wenn ein Feld schmaler sein soll, steht es in einem Grid mit schmalen Spalten.
- **Felder füllen ihre Spalte.** Input ist so breit wie sein Behälter; im Stack laufen Felder, Raster, Formulare und Gap Marker auch ohne `stretch` über die volle Breite. In einer waagrechten Reihe (`stack direction=horizontal`) teilen sich Felder den Platz.
- **Eine Beschriftung je Ebene.** Die Überschrift einer Gruppe (`legend`) ist kurz und fett („Zeitraum“), die Felder darin tragen ihre eigene Beschriftung („von“, „bis“). Erklärungen wie „(Jahre 1946 bis 2024)“ gehören in den Hinweis des Felds oder in den Platzhalter, nicht in die Überschrift (`zds/legend-hint`).
- **Filterreihe:** Gruppen mit Feldern teilen sich die Breite, Gruppen mit Häkchen oder Radios bleiben so breit wie ihr Inhalt. Mehr als drei Gruppen: zwei Reihen statt schmaler Spalten.
- **Abstand setzt der Behälter.** Das Suchformular bringt seinen Abstand nur direkt in der Seite mit; im Stack oder Grid gilt dessen Abstand.

Prüfen: Auf 1280 px nimmt das Formular die Breite des Abschnitts ein, ohne dass eine Spalte aus Feldern mehr als die Hälfte leer lässt. Auf 320 px stehen alle Felder untereinander und in der Reihenfolge, in der man sie ausfüllt.

## 3. Abstände und Rhythmus

Den Abstand setzt der Behälter: Section hält Seitenrand und Abschnittsabstand, Grid und Stack den Abstand zwischen ihren Kindern; Bausteine darin tragen keinen Rand nach außen. Ausnahme von zeit.de: Teaser bringen ihren Abstand nach unten mit. Enge Abstände binden, weite trennen.

| Abstand | Token | Größe | Wo |
|---|---|---|---|
| Seitenrand | `--z-gap` | 1rem, ab 48em 2rem | links und rechts jedes Bereichs |
| Abschnitte, Teaser | `--z-ds-space-teaser` | 1,5rem, ab 48em 3,5rem | über der Linie zwischen Abschnitten, unter Standard- und breiten Teasern |
| Page Header | `--z-ds-space-m` / `-l` | 1rem, ab 48em 1,5rem | vom Titel zum ersten Abschnitt |
| Überschrift | `--z-ds-space-l` | 1,5rem | von der Linie zur Abschnittsüberschrift und von ihr zum Inhalt |
| Raster | `--z-ds-space-xl` | 2rem | zwischen Spalten und Zeilen; Kacheln (`tile`, `cell`) auf dem Handy 1rem untereinander |
| Stack | `--z-ds-space-s` / `-m` / `-xl` | 0,75 / 1 / 2rem | small: Feld und Häkchen; medium: Einstellungen, Formularzeilen; large: eigenständige Blöcke |

Prüfen: Zusammengehöriges steht enger als Getrenntes; zwischen zwei Abschnitten steht kein eigener `margin`; `zds check` meldet kein `style/fixed-spacing`.

## 4. Breiten: was auf dem Handy passiert

Stufen wie auf zeit.de: **phablet** ab 32,5em (520 px, einzelne Schriftgrößen), **tablet** ab 48em (768 px, Hauptbruch: Spalten nebeneinander, Seitenrand 2rem), **desktop** ab 61,25em (980 px: Abschnittsüberschriften 22 px, Artikeltext 20 px). Eigene Medienbedingungen nur an diesen Stufen, sonst springt eigenes CSS anders um als die Bausteine daneben.

Auf dem Handy tut jeder Bereich eines von sechs Dingen: **stapeln** (Spalten untereinander), **wischen** (Reihe scrollt zur Seite), **randlos** (bis an den Bildschirmrand), **einklappen** (hinter einen Knopf oder weg), **tauschen** (anderes Bildformat), **verkleinern** (Abstände, Schrift).

| Bereich | Auf dem Handy | Wodurch |
|---|---|---|
| Seitenrand, Abschnittsabstand | verkleinern: 1 statt 2rem, 1,5 statt 3,5rem | Tokens, unter 48em |
| Seitenkopf | einklappen: Knöpfe ohne Beschriftung, „Abo testen“ weg, Navigation über die ganze Höhe; Themenleiste wischen | Header, unter 61,25em / 48em |
| Abschnittsüberschrift | verkleinern: 20 statt 22 px; Themen-Links wischen | Section, unter 61,25em |
| Grid `halves`, `narrow-wide`, `wide-narrow`, `featured` | stapeln in der Reihenfolge des Markups | Grid, Spalten ab 48em |
| Grid `auto`, `auto-narrow` | weniger Spalten, siehe unten | Grid, alle Breiten |
| Standard-Teaser | stapeln: Bild über Text | Teaser, nebeneinander ab 48em |
| Breiter Teaser | randlos und tauschen: Bild bis an den Rand, quadratisch statt 16:9 | Teaser `layout: wide` |
| Karussell | wischen: eine Folie und der Anfang der nächsten statt etwa drei (Poster und Kiosk behalten ihre Breite), ohne Verläufe | Carousel in Section `bleed`, unter 48em |
| Artikeltext | verkleinern: ganze Breite statt 41,25rem, 18 statt 20 px; `--wide` / `--large` wirken nicht, `--rimless` wird randlos | Article, unter 48em / 61,25em |
| Stack `horizontal` | bricht um | Stack, alle Breiten |
| Seitenfuß | einklappen: „Nach oben“ nur als Pfeil, Logo kleiner | Footer, unter 48em |

Spalten von `auto` und `auto-narrow` in der Inhaltsbreite:

| Breite | `auto` (ab 15rem) | `auto-narrow` (ab 10rem) |
|---|---|---|
| 1280 px | 3 | 4 |
| 768 px | 2 | 3 |
| 320 px | 1 | 1 |

Eine unvollständige letzte Zeile bleibt links stehen. Wer sie vermeiden will, nimmt eine Zahl, die bei allen Breiten aufgeht: bei `auto` 6 oder 12, bei `auto-narrow` 12.

- Spalten nur über `columns` am Grid: Eine feste Spaltenzahl bricht nie um und gibt auf dem Handy vier schmale Spalten.
- Nichts, was man zum Verstehen braucht, auf dem Handy ausblenden: Wer dort liest, bekommt es nie.
- Die Reihenfolge im Markup ist die auf dem Handy: Wichtiges zuerst, nicht per CSS umsortieren.

Prüfen: `zds inspect` meldet bei 320 px keinen Überlauf, und auf dem Handy-Bild ist die Reihenfolge noch die richtige.

## 5. Mit Vorlage beginnen

Gibt es eine passende Vorlage (`zds template --list`), damit anfangen. Rahmen, Reihenfolge und Abstände der Abschnitte behalten; Inhalte und ganze Abschnitte ersetzen (aus Blocks: `teaser-list`, `ressort-area`, `most-read` …) oder weglassen. Seitenart, Abschnittsbreiten und Grid-Spalten bleiben, wie sie sind.

Die Seiten-Vorlagen `ressort`, `article`, `newsletter`, `headlines`, `video`, `podcasts`, `podcast-series`, `podcast-episode`, `archive` und `search` sind an gespeicherten zeit.de-Seiten nachgemessen: Bildbreiten, Lage von Kicker und Titel, Schriftgrößen, Zeilenhöhen, Ausrichtung und Abstände stimmen bei 360, 768, 1000 und 1280 px überein (`npm run eval:zeitde -- <vorlage>` im Paket). Wer davon abweicht, verlässt das gemessene Layout.

Jeder Text aus der Vorlage wird ersetzt: Platzhalter in eckigen Klammern meldet `zds/placeholder-text`, danach stehen gebliebene Beispieltexte aus `render` wie „Vor 2 Stunden“ oder „Anna Beispiel“ `zds/default-text`.

Prüfen: Neben die Vorlage gelegt tragen Page, Sections und Grids dieselben Klassen; geändert sind nur Inhalte und die Zahl der Abschnitte.

## 6. Wenn keine Vorlage und kein Baustein passt

Neue Layouts entstehen aus denselben Rahmen: Page, Section, Grid, Stack, Carousel. So haben Agenten ohne Vorlage eine Autorinnen-Seite, eine Themenseite zur Wahl und eine Archivsuche mit Filterspalte gebaut.

Fehlt ein Baustein (Börsenticker, Wahlergebnis, Reiter, Diagramm), wird er nicht im ZEIT-Stil nachgebaut: An die Stelle kommt ein [Gap Marker](../components/gap-marker): grau hinterlegt, gestrichelt, mit Name, Zweck und dem Hinweis auf den Slack-Kanal #designsystem (`zds render gap-marker --set name="Börsenticker"`; für eine Zeile `layout=band`, neben anderen Bausteinen `layout=inline`). Die Lücke kommt auch in den Bericht. Ob daraus eine Komponente wird, entscheidet das Team.

Will die Person es trotzdem sehen, gibt `zds imagine "<was es können soll>"` einen Bauauftrag: welche Komponenten zuerst zu prüfen sind, aus welchen Bausteinen der Entwurf besteht, welche Tokens und Regeln gelten (Bedeutung nie nur über Farbe, bedienbar mit Tastatur, Bewegung pausierbar). Der Entwurf trägt `data-zds-draft="<name>"` und `class="z-<name>"`, steht gestrichelt umrandet mit „Entwurf“ auf der Seite, `check` meldet ihn immer. Ins System kommt er erst nach Freigabe durch das Team.

**Vorschläge:** `zds build` nennt Ergänzungen, die die passende zeit.de-Vorlage trägt, die Idee aber nicht nennt (Brotkrumen, Newsletter-Box, „Mehr zum Thema“). Das sind Fragen an die Person; nichts wird von selbst eingebaut.

Prüfen: Jede Lücke ist auf der Seite zu sehen (nicht nur als HTML-Kommentar) und steht im Bericht; jeder Entwurf trägt `data-zds-draft`.

## Was geprüft wird und was nicht

| Art | Was | Beispiele |
|---|---|---|
| Geprüft, Fehler | `zds check` und `zds inspect` halten es an | mehr als ein `<main>`, fehlende Pflichtteile; Überlauf bei 320 px meldet `zds inspect` |
| Geprüft, Hinweis | wird gemeldet, kann begründet bleiben | Kopf oder Fuß fehlt, Brotkrumen in `<main>`, eigenes Raster, Teaser im Stack, Standard-Teaser im Grid, Karussell ohne `bleed`, Platzhalter und Beispieltexte aus der Vorlage |
| Urteil | kein Werkzeug sieht es, nur das Bild | Reihenfolge auf dem Handy, eine Hauptaktion je Abschnitt, Fläche nötig oder nicht, Gewichtung beim Zukneifen |

Prüfen: Was in die dritte Zeile fällt, steht im Bericht als „angesehen“ oder „ungeprüft“.
