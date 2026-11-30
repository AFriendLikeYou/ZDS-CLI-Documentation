---
status: draft
summary: Verweis auf einen Artikel mit Kicker, Titel, Anriss und Bild — der häufigste Baustein auf den Übersichtsseiten von zeit.de; auch für Personen (Autoren, Moderatoren) mit Bild, Name und Funktion und für Podcast-Serien und Folgen. Layouts Standard, Liste, Wide (Aufmacher), Poster (Text auf Bild), Tile (Kachel), Rang (Meistgelesen), Printbox und Cell Folgen (Zeile mit Folgen-Knopf).
a11y:
  - topic: Struktur
    text: Ein <article> je Teaser. Kicker und Titel stehen gemeinsam in einer Überschrift (meist <h3>), getrennt durch einen versteckten Doppelpunkt, und werden als ein Satz vorgelesen („Kicker, Doppelpunkt, Titel“).
  - topic: Link
    text: Der Titel ist der Link. Zusätzlich liegt ein unsichtbarer Flächenlink über dem ganzen Teaser (aria-hidden, tabindex -1), damit man überall klicken kann, Screenreader den Link aber nur einmal hören.
  - topic: Bilder
    text: Das alt-Attribut ist Pflicht. Leer lassen, wenn das Bild nur illustriert; beschreiben, wenn es etwas zeigt, das im Titel fehlt.
  - topic: Fokus
    text: 2px-Rahmen in focus-100 am Link (so in der Produktion).
  - topic: Kontrast
    text: Der rote Kicker (accent-100) und der Titel im Hover (text-55) sind noch nicht nachgemessen.
---

## Steckbrief

### Andere Namen

Artikel-Teaser, Folgen verwalten, Lieblingsautoren, Aufmacher, Aufmacher-Teaser, Anrisstext, Karte, Listeneintrag, Printbox, Personenkarte, Autorenkarte, Autor, Moderation, Moderatoren, Moderatorin, Sprecher, Podcast-Serie, Serien-Kachel, Folge, Podcast-Folge, Trefferliste, Suchtreffer, Suchergebnis, Treffer, `.zon-teaser` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Card](card): Test-Komponente des Pakets, kein Baustein von zeit.de.

## Wann verwenden

- **Standard** für einzelne Artikel mit starkem Bild, auf Ressort- und Themenseiten.
- **Liste** für Reihen gleichrangiger Artikel untereinander, etwa Suchergebnisse, Archiv oder „Mehr zum Thema“. Zwischen zwei Listen-Teasern steht eine feine Linie.
- **Treffer im Printarchiv:** Liste mit `issue` (Ausgabe und Seite) und `showDate=false`.
- **Treffer einer Suche:** `layout=list` mit `titleSize=smaller`, Artikel mit Vorlesefassung mit `readAloud=true`; untereinander unter dem [Search Counter](search-counter), darunter der [Pager](pager) (Vorlage `search`).
- **Wide** für den Aufmacher einer Seite: Bild über die volle Inhaltsbreite, darunter der Text. Auf zeit.de immer mit `titleSize=large`. Steht direkt in der Seite oder in einer [Section](section), dort bündig mit dem Rand der Section; auf dem Handy geht das Bild randlos bis an die Kanten. Nicht in eine Spalte eines [Grid](grid).
- **Rang** für Ranglisten wie „Meistgelesene Artikel“: große Zahl vor dem Text, aus `rank`. Platz 1 meist mit Bild, die übrigen ohne (`image=false`).
- **Poster** für Geschichten mit starkem Bild: Das Bild füllt die Fläche, Kicker und Titel stehen weiß darauf über einem dunklen Verlauf; ohne Anriss. Hochkant, ab 520 px Breite quadratisch, ab 768 px 16:9.
- **Tile** für Kacheln in einem [Grid](grid): Listen-Teaser mit Innenabstand und voller Höhe; Fläche nur, wenn die Seite `--z-teaser-tile-color` setzt.
- **Schlagzeile** (`layout=news`, `titleSize=small`) für die Schlagzeilen-Seite: Kicker, Titel, Zeit und Quelle, ohne Bild und Aktionen.
- **Video:** Poster mit `video=true` (Plakette „Video“ über dem Titel); der Aufmacher der Video-Seite ist Wide mit `lead`, `centered`, `video` und `titleSize=large`.
- **Folgen mit Player:** Liste mit `audio=true` (zeit.de `--list-audio`), auf der Übersichtsseite einer Podcast-Serie.
- **Artikel mit Vorlesefassung:** `readAloud=true` setzt einen kompakten Audio Player (Kopfhörer) vorn in die Aktionen; Bild und Layout bleiben. Auf zeit.de bei den meisten Treffern der Suche. Nicht zusammen mit `audio`.
- **Cell** für Kacheln im Raster: Podcast-Serie (`subject=podcastSeries`, Cover und Erscheinungsrhythmus aus `frequency`) oder Autor (`subject=author`, rundes Bild, Name und Funktion).
- **Personen** mit Bild, Name und Funktion, etwa die Moderation eines Podcasts oder die Autorinnen und Autoren eines Ressorts: `layout=cell`, `subject=author`; der Name steht in `title`, die Funktion in `summary`. Untereinander mit Linie dazwischen.
- **Cell Folgen** (`layout=cellFollow`, zeit.de `--cell-follow`) für Listen auf „Folgen verwalten“ wie „Ihre Lieblingsautoren“ oder „Beliebte Serien und Kolumnen“: eine Zeile mit kleinem Bild (48 px, ab 48em 64 px), dem Namen als Link (`title`) und rechts dem [Follow Button](follow-button) mit Text aus `followLabel` („Folgen“). Autoren mit `subject=author` (rundes Bild), Podcasts mit `subject=podcastSeries` (kleiner Radius), Serien und Kolumnen mit `subject=article` (eckig). Mehrere Zeilen direkt untereinander; ab 48em steht eine Linie dazwischen. Kein Kicker, kein Anriss, keine Aktionen.
- **Poster klein** (`layout=posterTiny`, `titleSize=extrasmall`, `audio=true`) im Karussell der Podcast-Übersicht.
- **Printbox** für „Diese Woche in der ZEIT“: Bild der Ausgabe, Titelthema, Anriss und Button „Mehr erfahren“. Die Überschrift ist hier kein Link.
- **Titelgröße** „Kleiner“ für Listen in schmalen Spalten, „Groß“ für den Aufmacher einer Seite und den ersten Teaser eines Ressort-Bereichs, wie in den Vorlagen.

## Wann nicht

- Für etwas, das kein Artikel und keine Ausgabe ist, etwa einen Hinweis oder eine Werbung: dafür [Box](box) oder [Notice Box](notice-box).
- Ohne Titel: Der Titel ist der Link, ohne ihn gibt es nichts anzuklicken.
- Mit selbst gebauten Abständen zwischen Kicker und Titel: Die stehen im Teaser.

## Häufige Fragen

**Warum steht der Kicker in der Überschrift?**
So liest ein Screenreader „Jugendarbeitslosigkeit in Großbritannien: Leben in einer »Welt der Verzweiflung«“ als eine Überschrift. Der Doppelpunkt dazwischen ist nur für Screenreader da (`visually-hidden`).

**Wie baue ich eine Liste aus mehreren Teasern?**
Teaser mit `z-teaser--list` direkt untereinander setzen. Die Trennlinie kommt von selbst.

## Entscheidungen und Verlauf

- 30.11.2026: Layout Cell Folgen (`layout=cellFollow`, Klasse `--cell-follow`) nach `centerpage.css` und der gespeicherten Seite „Folgen verwalten“. Eigenes Layout wie auf zeit.de, nicht eine Spielart der Cell; die Regel `teaser/one-layout` kennt es. Der Knopf ist der [Follow Button](follow-button) mit `aria-pressed="false"`, neue Eigenschaft `followLabel`. Der Titel ist wie im Original immer `extrasmall`, der Flächenlink nennt nur den Namen. Weggelassen: Seitenrahmen (`max-width`, `margin-inline`; der Bereich der Seite setzt ihn ohnehin zurück), die Fassung nach einem Poster (`--poster-extension`) und das `aria-label` am Knopf, das den Text nur wiederholt. Die Linie zwischen den Zeilen steht wie auf zeit.de erst ab 48em.
- 28.11.2026 (Entscheidung Sören): `issue` für die Fundstelle in der gedruckten Ausgabe („DIE ZEIT 51/2026, S. 12“), in der Autorenzeile hinter dem Namen. Kein Vorbild auf zeit.de; gedacht für das Printarchiv. Mit `showDate=false` steht sie an Stelle des Datums, wie auf den Seiten einer Ausgabe.
- 28.11.2026 (Such-Vorlage): `readAloud` für Artikel mit Vorlesefassung (zeit.de `.audio-player--condensed` in einem normalen `--list`, ohne `--list-audio`, das Bild bleibt 3:2). Vorher gab es nur `audio`, die Podcast-Folge mit quadratischem Cover. Regel `teaser/one-audio` warnt bei zwei Playern.
- 28.11.2026 (nach Agenten-Runde 14): Datum setzbar (`date`, `datetime`) und abschaltbar (`showDate=false`, wie auf den Seiten einer Ausgabe im Archiv), Kommentare (`comments`, `commentCount`) und Merken (`bookmark`) abschaltbar; eine leere Aktionszeile verschwindet. Felder für Ausgabe und Seite gibt es nicht: zeit.de zeigt sie an Teasern nicht, das wäre eine neue Gestaltung.
- 28.11.2026 (Karussell-Abgleich): Poster im [Carousel](carousel) ohne Außenabstand (zeit.de `zon-carousel .zon-teaser--poster {margin: 0}`); vorher waren die Folien 24 bzw. 56 px zu hoch.
- 28.11.2026 (nach Agenten-Runde 12): Eigenschaft `frequency` für den Erscheinungsrhythmus der Serien-Kachel; vorher stand er in `author`, ein Agent suchte ein eigenes Feld. Andere Namen um Personenkarte, Autorenkarte, Moderation, Podcast-Serie und Folge ergänzt, weil die Vorauswahl die Personenkarte nicht fand.
- 28.11.2026 (Podcast-Übersicht): Poster mit `podcastCover` (Cover über dem Titel, zeit.de `--podcastcover --in-container`); der Aufmacher `lead` wird beim Poster bis 62,5 rem breit. Der Text auf dem Bild hat 20 / ab 48em 24 px Innenabstand, auch im kleinen Poster: Auf zeit.de setzt der Container den Wert selbst und überdeckt so die 16 / 20 px von `--poster-tiny`. Den längeren Verlauf mit Cover (zeit.de `--teaser-gradient-height`) übernimmt das Paket noch nicht.
- 28.11.2026 (spät, nach Maßvergleich der Serienseite): Folgen mit Player (`audio=true` in der Liste, Klasse `--list-audio`) mit quadratischem Cover, und Autoren-Cells untereinander mit Abstand und Linie (auf zeit.de Regeln des Bereichs Moderation).

- 28.11.2026 (spät): Layouts Cell (`--cell`, mit `--is-podcast-series` und `--is-author` über `subject`) und Poster klein (`--poster-tiny`), Schalter `audio` (Audio Player in den Aktionen, zeit.de `--list-audio`), Titelgröße `extrasmall`; nach podcasts.html und der Übersichtsseite einer Podcast-Serie. Der Flächenlink eines Autors nennt nur den Namen, wie im Original.

- 28.11.2026 (abends): Video-Plakette (`video`, `videoDuration`; zeit.de `.zon-teaser__media-addition--video`), Aufmacher (`lead`, zeit.de `--is-lead`) und zentrierter Text (`centered`, `--is-centered`) nach der gespeicherten Video-Seite. Weggelassen: der Abspielknopf und Brightcove-Player im Aufmacher.

- 28.11.2026 (abends): Layout Schlagzeile (zeit.de `--news`, `news.css`, 800-mal auf der gespeicherten Schlagzeilen-Seite) und Titelgröße `small` ergänzt; neue Eigenschaft `source` für die Quelle.

- 28.11.2026 (Abgleich mit evals/zeitde-abgleich.mjs gegen die gespeicherte Politik-Seite): Wide in einer Section wächst jetzt bei jeder Breite um den Rand, höchstens bis zur Inhaltsbreite (vorher nur unter 48em; bei 768 px stand das Bild 64 px zu schmal). Rang: Ab 64,375em steht Platz 1 bündig mit dem Bild und die Zahl hängt links in den Rand, wie im Original (die Regel fehlte zuerst).

- 28.11.2026 (später): Layouts Poster und Tile ergänzt, nach `.zon-teaser--poster`/`--poster-pictorial` (22-mal auf den gespeicherten Seiten) und `.zon-teaser--tile` mit `--list`. Square, Upright und Split stehen nur im CSS, nicht auf den gespeicherten Seiten; sie fehlen, bis echtes Markup vorliegt.
- Poster: Die Größe kommt wie auf zeit.de aus Container-Abfragen an einer Hülle (`.z-teaser-wrapper`, zeit.de `.zon-teaser-wrapper--poster`). Paket: Das Bild füllt die Fläche absolut positioniert, statt mit `--desktop-square` die Höhe vorzugeben; sonst setzte sich 1:1 gegen 16:9 durch. Auf zeit.de trägt die Hülle von `--poster-pictorial` keine Container-Angabe; welches Verhältnis dort wirklich gilt, ist nicht nachgemessen.
- Tile: Die Flächenfarbe setzt zeit.de je Thema über `--zon-teaser-list-background-color`; im Paket `--z-teaser-tile-color`. Ohne sie bleibt die Kachel ohne Fläche, wie auf den gespeicherten Seiten.

- 28.11.2026: Layouts Wide und Rang ergänzt, dazu die Schalter `image` und `rank`. Wide nach `.zon-teaser--wide` (Bild `--desktop-wide` 16:9, `--mobile-square` 1:1, Text darunter, auf 46,25 rem begrenzt). Rang nach `.zon-teaser--kpi-accordion` aus dem Bereich „Meistgelesene Artikel“ der gespeicherten Politik-Seite.
- Rang, Abweichung des Pakets: zeit.de zählt die Plätze per CSS-Zähler, den der umgebende Bereich zurücksetzt (`.kpi-area__teasers`). Im Paket steht die Zahl ausdrücklich in `rank` (als `data-rank` am Container), weil ein einzelner Teaser seinen Platz sonst nicht kennt und mehrere Ranglisten auf einer Seite je eigene Zurücksetzung bräuchten. Die Lesezahl (`.zon-teaser__kpi`) und der Audioplayer in den Aktionen fehlen noch.
- Wide, Ergänzung des Paketes: `object-fit: cover`, damit das Foto auf dem Handy den quadratischen Rahmen füllt.

- 27.11.2026: aus dem zeit.de-CSS übernommen (`centerpage.css` und `zon-teaser-printbox.css`) und am selben Tag mit gespeicherten Seiten abgeglichen (Startseite, Politik, Suche). Klassen umbenannt: `.zon-teaser` heißt hier `.z-teaser`, die Elemente entsprechend.
- So ist es auf zeit.de gebaut: erst der Flächenlink, dann im Standard das Bild (3 : 2, „super“), dann der Container mit Titellink, Anriss, Autorenzeile (Zeit, Autor) und Aktionen (Kommentarzahl, Merken, oft ein Audioplayer). In der Liste steht das kleine Bild im Container vor dem Titellink. Die Printbox trägt `--printbox` und `--standard`, hat keinen Titellink und als Aktion einen Primary-Button.
- Übernommen sind drei von rund 30 Layouts. Es fehlen unter anderem Poster, Tile, Wide, Square, Split, die Wochenende-Fassungen, Podcast- und Autorenteaser, die hellen und dunklen Fassungen für Text auf Bildern sowie das Z+-Logo im Kicker.
- Ergänzt vom Paket, jeweils im CSS markiert: Link-Reset, Abstand über und unter Listen-Teasern (kommt auf zeit.de vom Seitenbereich), `margin: 0` an der `<figure>` und die Hilfsklasse `.visually-hidden`, solange das Paket keine globalen Hilfsklassen hat.
- Weggelassen: der Seitenrahmen des Standard-Teasers (`max-width` mit `--z-ds-content-width`) und der Audioplayer in den Aktionen.
