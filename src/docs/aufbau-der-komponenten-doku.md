---
title: Aufbau der Komponenten-Doku
summary: Wie die Beschreibung einer Komponente aufgebaut ist, was Menschen und was KI-Assistenten davon lesen — und warum es so gebaut ist.
category: Erste Schritte
order: 4
updated: November 2026
---

Jede Komponente hat **eine** Textdatei, zum Beispiel `box.md`. Daraus entstehen zwei Fassungen: die Seite auf dieser Website und die Fassung für KI-Assistenten (`npx zds component box`). Eine zweite, eigene Doku für Assistenten gibt es nicht, und das ist Absicht.

## Was in der Datei steht und was von selbst entsteht

In der Textdatei steht nur, was sich nicht aus dem Code ablesen lässt: wofür die Komponente da ist, wann man sie nimmt und wann nicht, was sie noch nicht kann, wie die Texte darin klingen sollen, was bei der Barrierefreiheit zu beachten ist.

Alles andere entsteht beim Bauen aus Definition und CSS und kann deshalb nicht veralten:

| Abschnitt | Woher |
|---|---|
| Einbinden, Beispiele | aus der Definition, fertiges Markup |
| Eigenschaften | aus der Definition, mit der Klasse oder dem Attribut, die jeder Wert setzt |
| Zustände | aus der Definition; was das CSS noch nicht kann, ist markiert |
| Regeln | aus der Definition; dieselben Regeln prüft `npx zds check` |
| Tokens | aus dem CSS: welche Farbe, welcher Abstand, welcher Radius wofür |
| Anatomie | aus der Definition, die Bauteile mit ihren Klassen |
| Herkunft | Quelle, Abgleich mit Figma und zeit.de, verwandte Komponenten |
| Fassung | Paketname und Versionsnummer, im Kopf |

## Die Überschriften

Die Datei wird an ihren Überschriften (`## …`) aufgeteilt. Jede Überschrift hat eine von drei Rollen: **auswählen** (passt die Komponente?), **einbauen** (worauf achten?) oder **pflegen** (wie kam es dazu?). Die Rolle entscheidet, wo der Text erscheint.

| Überschrift | Pflicht | Rolle | Website | KI-Assistent |
|---|---|---|---|---|
| `## Steckbrief` | nein | auswählen | im Überblick, als Tabelle | ab `brief`, ganz vorn |
| `## Wann verwenden` | ja | auswählen | Guidelines | ab `brief`, vor dem Code |
| `## Wann nicht` | ja | auswählen | Guidelines | ab `brief`, vor dem Code |
| `## Abgrenzung` | nein | einbauen | Guidelines | ab `compact` |
| `## Noch nicht umgesetzt` | nein | einbauen | Guidelines | ab `compact` |
| `## Varianten`, `## Wording`, `## Verhalten`, `## Im Code einbinden` | nein | einbauen | Guidelines | ab `compact` |
| `## Häufige Fragen` | nein | einbauen | Guidelines, als Aufklapper | ab `compact` |
| `## Entscheidungen und Verlauf` | nein | pflegen | unter „Stand“ | **nie** |

Andere Überschriften gibt es nicht; der Test lehnt sie ab. So landet nichts aus Versehen an der falschen Stelle, etwa ein „Verlauf“ beim Assistenten.

- **Steckbrief:** je Eintrag `### Begriff` und darunter der Text. Zwei Einträge haben eine feste Aufgabe: `### Andere Namen` (durch Kommas getrennt, Zusätze in Klammern) wertet die Suche fast wie den Namen der Komponente. `### Nicht verwechseln mit` nennt ähnliche Komponenten und wann die andere passt; die Anleitung für Assistenten sammelt diese Einträge unter „Leicht zu verwechseln“.
- **Abgrenzung:** Entscheidungsstützen gegenüber ähnlichen Komponenten, mit Do und Don’t. Die kurze Fassung („Situation: stattdessen …“) steht weiter unter „Wann nicht“, weil der Assistent sie dort schon in der kürzesten Stufe liest.
- **Noch nicht umgesetzt:** was Figma oder die Guidelines vorsehen, der Code aber noch nicht kann. Ein Assistent muss das wissen, sonst verlässt er sich darauf.
- **Varianten, Wording, Verhalten, Im Code einbinden:** wofür es die Varianten gibt, Regeln für Texte, Dauer, Stapeln und Bewegung, Einbindung in Frameworks.

Die Faustregel: Hilft ein Text beim **Auswählen oder Einbauen**, liest ihn auch der Assistent. Erklärt er nur, **wie es dazu kam**, gehört er nach „Entscheidungen und Verlauf“.

## Der Kopf der Datei

Ganz oben, zwischen zwei Linien aus `---`, stehen drei Angaben, die Website und Assistent an fester Stelle zeigen:

- **`status`:** `draft` (Entwurf: einsetzbar, aber noch nicht abgenommen), `ready` (fertig) oder `deprecated` (wird abgelöst: nicht neu einsetzen) oder `test` (zeigt nur, wie ein Baustein im Paket aufgebaut ist; fehlt in Suche, Index und Anleitung für Assistenten). Erscheint als Badge auf der Seite und mit seiner Bedeutung im Kopf für Assistenten.
- **`summary`:** ein Satz, was die Komponente ist und wofür. Erscheint in Übersicht und Suche und als erste Zeile für Assistenten.
- **`a11y`:** Hinweise zur Barrierefreiheit, je Eintrag ein `topic` (Thema) und ein `text`. Erscheint im Abschnitt „Barrierefreiheit“, beim Assistenten ab `compact`.

## Beispiel: die Box

So sieht die echte Datei `src/components/box/box.md` aus. Sie ist kurz, weil Varianten, Eigenschaften, Tokens und Markup aus dem Code kommen:

```markdown
---
status: draft
summary: "Hervorgehobener Kasten im Artikel für Hinweise, die Leserinnen und Leser zusätzlich wissen sollten."
a11y:
  - topic: Überschrift
    text: "Der Titel ist eine Überschrift (Standard H3). Die Ebene so wählen, dass sie eine Stufe unter der Zwischenüberschrift liegt, in der die Box steht; so finden Screenreader die Box als Sprungmarke."
  - topic: Schließen
    text: 'Natives <button> mit aria-label="Hinweis schließen"; das Kreuz selbst ist aria-hidden.'
  - topic: Kontrast
    text: "Der Text liegt auf der Fläche background-10. Der Kontrast ist noch nicht nachgemessen, vor der Freigabe in hellem und dunklem Modus prüfen."
---

## Steckbrief

### Andere Namen

Infokasten, Kasten, Infobox

### Nicht verwechseln mit

[Notice Box](notice-box): kurzer Zusatz ohne Titel und ohne Schließen-Knopf. [Toast Message](toast-message): Rückmeldung nach einer Handlung.

## Wann verwenden

- Für einen Hinweis im Artikel, der aus dem Fließtext herausgehoben wird: „Gut zu wissen“, Hinweise zur Recherche, Quellen oder Methode.
- Für Zusatzinformationen, die man auch überspringen kann.

## Wann nicht

- Für eine Rückmeldung nach einer Handlung („Gespeichert“): dafür die [Toast Message](toast-message).
- Für einen kurzen Zusatz ohne Titel und ohne Schließen-Knopf: dafür die [Notice Box](notice-box).
- Für Warnungen, die die ganze Seite betreffen: dafür gibt es noch keine Komponente.
- Für Pflichtinformationen, ohne die der Artikel nicht verständlich ist: die gehören in den Text.

## Häufige Fragen

**Merkt sich die Box, dass sie geschlossen wurde?**
Nein. Der Knopf ist nur Markup; Ausblenden und Merken müsste die Seite selbst übernehmen.

## Entscheidungen und Verlauf

**Wo kommt das Markup her?**
Das CSS stammt aus einer lokalen Kopie des zeit.de-Stylesheets (Stand Februar 2026). Das Markup ist aus den Klassen abgeleitet und nicht an der Produktion nachgemessen. Deshalb steht die Komponente auf „Entwurf“.

Ob Box und Notice Box zusammengeführt werden, ist offen. Die Box kommt aus dem Stylesheet von zeit.de, die Notice Box ist neu im Paket.

Im ZDS-Figma gibt es keine Box (Stand 25.11.2026). Das Schließen-Kreuz folgt deshalb dem Modal aus Figma: 18 px in Text/70, im Hover Text/100.
```

Was daran typisch ist:

- **Jeder Punkt unter „Wann nicht“ sagt, was stattdessen gilt:** erst die Situation, nach dem Doppelpunkt die Alternative.
- **Andere Komponenten stehen als Link** (`[Toast Message](toast-message)`). Auf der Website führt er zur Seite, der Assistent bekommt den Namen, unter dem er nachschlagen kann.
- **Eine Lücke wird offen benannt:** „dafür gibt es noch keine Komponente“. Dann baut ein Assistent nichts Eigenes, sondern meldet die Lücke.
- **Die Häufige Frage hilft beim Einbauen;** die Abgrenzung zur Notice Box steht unter „Wann nicht“.
- **„Entscheidungen und Verlauf“ erklärt nur, wie es dazu kam,** etwa die offene Frage, ob Box und Notice Box zusammengeführt werden.

## Beim Schreiben beachten

- **Bedeutung immer ausschreiben.** Nicht „siehe Bild“, sondern was das Bild zeigt.
- **„Wann nicht“: Situation, Doppelpunkt, was stattdessen gilt.** Nicht „nicht für Fehler“, sondern „Für Fehler in einem Formular: die stehen direkt am Feld“.
- **Andere Komponenten verlinken:** `[Toast Message](toast-message)`, mit dem Namen aus der Adresse der Komponente. Gibt es keine: „dafür gibt es noch keine Komponente“.
- **Abgrenzungen unter „Wann nicht“,** nicht als Häufige Frage („Was ist der Unterschied zu …?“). Dort liest sie der Assistent schon in der kürzesten Stufe.
- **Was der Code noch nicht kann, unter „Noch nicht umgesetzt“.** Nie nur unter „Entscheidungen und Verlauf“ und nie mit einem Verweis dorthin: Diesen Abschnitt sieht kein Assistent.
- **Pflege-Fragen nach hinten.** „Woher kommt das Markup?“ oder „Warum weicht es von Figma ab?“ gehören nach „Entscheidungen und Verlauf“.
- **Nichts doppelt schreiben,** was der Code schon weiß: Varianten, Zustände, Tokens und Bauteile zeigt die Seite von selbst.
- **Nur die Überschriften aus der Tabelle oben.**

## Bausteine im Text

Der Text bleibt reines Markdown. Die Website erkennt zehn Schreibweisen und zeichnet daraus feste Bausteine; ein Assistent liest dieselben Zeilen als Text.

| Schreibweise | Baustein auf der Website |
|---|---|
| `### Begriff` und darunter ein Absatz | Lesetext mit dem Begriff als eigener Zeile |
| Nummerierte Liste, jeder Punkt beginnt fett: `1. **Titel.** Text` | Regel mit Nummer |
| Zitatblock, erste Zeile `**Do**` oder `**Don’t**` | Do und Don’t, aufeinanderfolgende Blöcke als Paar nebeneinander |
| Zitatblock mit anderem fettem Titel, etwa `**Reduced Motion**` | Hinweis auf getönter Fläche; beginnt der Titel mit „Offen“, wird es eine Warnung |
| Absatz nur aus Code: `` `toast-message message="Link kopiert"` `` | Beispiel als Kasten mit Vorschau, Befehl und HTML, aus dem Paket erzeugt |
| Kursive Zeile direkt über einer Tabelle: `*Container Width*` | Tabelle als Karte mit Titelzeile |
| Liste, in der jeder Punkt mit „Begriff: “ beginnt | Zeilen aus Begriff und Angabe |
| `### Name` unter `## Varianten` | je Variante eine Karte mit Zähler („1 von 5“) |
| Absatz nur aus einem Bild: `![Web: Position unter 520 px](/media/…/position.jpg)` | Abbildung mit dem Alt-Text als Unterzeile; beginnt er mit „Web“ oder „App“, zeigt die Seite das Bild nur für diese Plattform |
| Absatz nur aus `` `demo:stacking` `` oder `` `demo:motion` `` | Vorführung der Toast Message zum Ausprobieren (nur dort) |

In einem Do oder Don’t steht das Beispiel als Code-Zeile: mit dem Namen einer Komponente wird es echt gezeichnet, sonst als Text (`[Wort]` wird eine Action). `action="…"` ist die Kurzform für „mit Action und diesem Text“.

## Was der Assistent bekommt

Die Website ordnet für Menschen: erst schauen und ausprobieren, dann lesen. Der Assistent bekommt die Teile in der Reihenfolge, in der er Fragen beantworten muss. Die Stufe (`--detail`) legt fest, wie weit er liest:

| Teil | Inhalt | ab Stufe |
|---|---|---|
| 1. Kopf | Name, Zweck, Status mit Bedeutung, Kategorie, Fassung | `brief` |
| 2. Passt die Komponente? | Steckbrief, Wann verwenden, Wann nicht | `brief` |
| 3. Was lässt sich einstellen? | Einbinden, Eigenschaften | `brief` |
| 4. Wie sieht das Markup aus? | Beispiele, Regeln | `compact` |
| 5. Worauf muss ich achten? | Barrierefreiheit, Zustände, Noch nicht umgesetzt, Varianten, Wording, Verhalten, Im Code einbinden, Häufige Fragen | `compact` |
| 6. Wie ist sie gebaut? | alle Beispiele, Tokens, Anatomie | `full` |
| 7. Woher kommt sie? | Herkunft, Figma-Abgleich, verwandte Komponenten | `full` |

- **`brief`** reicht, um mehrere Kandidaten zu vergleichen.
- **`compact`** ist zum Einbauen da und gilt überall, wo niemand etwas angibt: in der CLI, im MCP-Server und in den Markdown-Dateien der Website.
- **`full`** braucht, wer eine Komponente anpassen oder ihre Herkunft prüfen will.

Am Ende von `brief` und `compact` steht, was fehlt und mit welchem Befehl man es bekommt. In `compact` stehen das Standard-Beispiel und je Eigenschaft ein weiteres, wenn sie mehr tut, als eine Klasse zu setzen. Jedes Beispiel nennt die Werte, mit denen `npx zds render` dasselbe Markup erzeugt.

Die Entscheidung steht vor dem Code. Sonst baut ein Assistent, der früh aufhört zu lesen, eine Komponente sauber ein, die für die Aufgabe die falsche ist.

Die Box in der Stufe `compact` (`npx zds component box`), gekürzt. Kopf und Entscheidung kommen aus der Datei oben, alles ab „Einbinden“ aus dem Code:

```markdown
# Box

> Hervorgehobener Kasten im Artikel für Hinweise, die Leserinnen und Leser zusätzlich wissen sollten.

Status: draft (Entwurf: einsetzbar, aber noch nicht abgenommen) · Kategorie: Inhalt · Fassung: @zeitonline/zds 0.1.0

## Wann verwenden

- Für einen Hinweis im Artikel, der aus dem Fließtext herausgehoben wird: …

## Wann nicht

- Für eine Rückmeldung nach einer Handlung („Gespeichert“): dafür die Toast Message (`toast-message`).
- Für einen kurzen Zusatz ohne Titel und ohne Schließen-Knopf: dafür die Notice Box (`notice-box`).
- …

Einbinden: `dist/tokens.css` und `dist/zds.css` (alle Komponenten); einzeln und mit Skript: `npx zds component box --detail full`.

## Eigenschaften

| Name | Typ | Default | Klasse/Attribut | Beschreibung |
|---|---|---|---|---|
| title | string | "Gut zu wissen" | — | Überschrift der Box, wenige Wörter, etwa „Gut zu wissen“; Ebene in headingLevel. |
…

## Beispiele

### Standard
…
Varianten (Markup mit `zds render`):

- H2 (`--set headingLevel=h2`): …

## Regeln
…

## Barrierefreiheit
…

## Zustände
…

## Häufige Fragen
…

Nicht in dieser Fassung: Tokens, Anatomie, Herkunft. Alles: `npx zds component box --detail full`.
```

„Entscheidungen und Verlauf“ fehlt hier, auch in `full`.

## Warum es so gebaut ist

- **Eine Datei, keine zweite Doku.** Zwei Texte zum selben Thema laufen bald auseinander. Darum entstehen beide Fassungen aus derselben Datei.
- **Bedeutung als Text.** Über die Befehle kommen keine Bilder an, und was als Text dasteht, muss niemand aus einem Bild erraten. Darum steht alles Wichtige auch als Text da.
- **Erst entscheiden, dann bauen.** Ein Assistent hört oft früh auf zu lesen. Darum steht „Wann verwenden“ vor dem Code.
- **Weniger ist besser.** Wie es zu einer Entscheidung kam, hilft beim Pflegen, lenkt einen Assistenten aber ab. Darum bekommt er nur, was er zum Auswählen und Einbauen braucht.
- **Lücken offen nennen.** Weiß ein Assistent nicht, dass es etwas noch nicht gibt, erfindet er es oder verlässt sich darauf. Darum stehen fehlende Komponenten und fehlende Funktionen ausdrücklich da.

## Was automatisch geprüft wird

`npm test` schlägt fehl, wenn

- einer Komponente „Wann verwenden“ oder „Wann nicht“ fehlt oder Platzhalter aus der Vorlage stehen geblieben sind,
- eine Überschrift nicht in der Tabelle oben steht,
- ein Link wie `[Toast Message](toast-message)` auf keine Komponente zeigt,
- „Entscheidungen und Verlauf“ in einer Stufe auftaucht, als Abschnitt oder als Verweis, im Text oder in den Daten (`--json`),
- die Entscheidung nicht vor dem Code steht,
- die Beispiele auf dieser Seite nicht mehr zur echten Datei und zur echten Ausgabe passen, auch in der Reihenfolge.

Punkte unter „Wann nicht“ ohne Doppelpunkt meldet der Test als Hinweis, ohne Fehler. Ob danach wirklich eine Alternative steht, prüft die Redaktion.

## Was noch offen ist

- **Prüflauf mit echten Aufgaben:** Ein erster Lauf (November 2026, fünf Aufträge, nur mit der CLI) hat jede Aufgabe mit der richtigen Komponente gelöst und die fehlende seitenweite Warnung als Lücke gemeldet. Offen sind eine feste Aufgabenliste im Repo und der Vergleich ohne diese Doku. Gezählt wird, ob der Assistent die richtige Komponente wählt und ob `npx zds check` danach keine Fehler meldet.
- **„Wann nicht“ vervollständigen:** Einige Punkte nennen noch keine Alternative; `npm test` listet sie.
- **Kürzere Fassung** (nur Felder, kein Fließtext): erst, wenn der Prüflauf zeigt, dass `compact` zu lang ist.
