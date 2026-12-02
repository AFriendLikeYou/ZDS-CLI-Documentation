---
status: draft
summary: Herausgehobenes Zitat im Artikel — ein Satz in großer, kursiver Serifenschrift mit der Quelle darunter; links, mittig oder mittig zwischen zwei feinen Linien.
a11y:
  - topic: Struktur
    text: Das Zitat steht in einem blockquote, die Quelle in der figcaption der umgebenden figure. So erkennen Screenreader Zitat und Urheber.
  - topic: Anführungszeichen
    text: » und « kommen aus dem CSS. Im Text stehen keine, sonst liest ein Screenreader sie doppelt.
  - topic: Wiederholung
    text: Ein Zitat, das wörtlich im Artikeltext steht, wird doppelt vorgelesen. Sparsam einsetzen.
---

## Steckbrief

### Andere Namen

Zitat, Pull Quote, Pullquote, herausgehobenes Zitat, Blockzitat, Zitatkasten, `.quote` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Box](box): Hinweis oder Infokasten mit Überschrift im Artikel. [Text Block](text-block): kurzer Text auf Übersichtsseiten.

## Wann verwenden

- Für einen Satz aus einem Artikel oder Interview, der hervorgehoben werden soll, zwischen zwei Absätzen.
- Mit Quelle, wenn nicht aus dem Umfeld klar ist, wer spricht.

## Wann nicht

- Für längere Passagen: Mehr als zwei Sätze gehören in den Text.
- Für Hinweise oder Erklärungen: dafür die [Box](box).
- Mehrmals kurz hintereinander: Ein Zitat wirkt, weil es selten ist.

## Varianten

Drei Ausrichtungen. Links folgt dem Text des Artikels, die beiden mittigen setzen das Zitat ab.

### Links

Wie der Text des Artikels. Vor der Quelle steht ein Gedankenstrich; er kommt von selbst.

`quote align=left`

### Mittig

Zitat und Quelle stehen mittig, die Quelle ohne Gedankenstrich.

`quote align=center`

### Mittig mit Linien

Mittig, mit feinen Linien darüber und darunter.

`quote align=divider`

## Wording

1. **Ohne Anführungszeichen schreiben.** » und « kommen aus dem CSS. Stehen sie auch im Text, erscheinen sie doppelt, und ein Screenreader liest sie doppelt vor.
2. **Ein Satz, höchstens zwei.** Längere Passagen gehören in den Text.
3. **Die Quelle nennt, wer spricht, mit Funktion.** Sie entfällt nur, wenn aus dem Umfeld klar ist, wer spricht.

> **Don’t**
>
> `quote text="»Schlaf ist keine Zeitverschwendung, sondern die Voraussetzung für alles andere«"`
>
> Anführungszeichen im Text: Sie stehen doppelt da.

> **Do**
>
> `quote text="Schlaf ist keine Zeitverschwendung, sondern die Voraussetzung für alles andere"`

## Im Code einbinden

- Im Artikel direkt in `.z-article__body`, zwischen den Absätzen.
- Den Text ohne Anführungszeichen schreiben.

## Entscheidungen und Verlauf

- 29.11.2026: aus `content.css` von zeit.de übernommen (`.quote`, `.quote__text`, `.quote__source`, `--centered`, `--centered-with-divider`); Klassen auf `.z-quote` umbenannt, Werte unverändert. Anlass: Im Agenten-Test (Interview-Artikel) fehlte ein Baustein für das herausgehobene Zitat.
- Für das Markup lag keine gespeicherte Seite mit Zitat vor. `figure`, `blockquote` und `figcaption` sind die Wahl des Pakets; sobald eine zeit.de-Seite mit Zitat vorliegt, abgleichen.
- Paket: Hover der Links in der Quelle in `@media (hover: hover)`, Farbe accent-100. FranziskaWebPro liegt nicht vor; der Stapel fällt auf Georgia zurück.
