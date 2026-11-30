---
status: draft
summary: "Kopf einer Autorenseite — Name, Funktion, Porträt, Schwerpunkte, Biografie, Folgen, Kontakt und Plattformen."
a11y:
  - topic: Überschrift
    text: "Der Name ist die h1 der Seite. Den Seitenkopf dann mit logoHeading=false rendern."
  - topic: Porträt
    text: "Auf zeit.de trägt das Bild den Namen als alt-Text. Steht der Name direkt daneben, darf alt leer bleiben."
  - topic: Folgen
    text: "Der Knopf sagt über aria-pressed, ob man der Person folgt."
---

## Steckbrief

Nach dem Stylesheet und einer gespeicherten Autorenseite von zeit.de (30.11.2026). Jede Angabe außer dem Namen darf fehlen: Leere Eigenschaften lassen ihre Zeile ganz weg, es bleibt kein leerer Platz.

### Andere Namen

Autorenkopf, Autorenseite, Profilkopf, Porträt mit Biografie, Autorin, Autor, Person

### Nicht verwechseln mit

[Page Header](page-header): Kopf einer Übersichtsseite ohne Porträt. [Newsletter Signup](newsletter-signup): Hinweis mit rundem Bild und Knopf.

## Wann verwenden

- Oben auf der Seite einer Autorin oder eines Autors, an Stelle des Page Header. Darunter „Meine wichtigsten Artikel“ und „Weitere Artikel“ als Standard-Teaser, am Ende der Pager.

## Wann nicht

- Für Autorenzeilen in Artikeln oder Teasern: dort steht der Name im Teaser oder im Article Header.
- Für Serien, Themen und Schwerpunkte: dort steht der Page Header.

## Wording

- Folgen-Knopf: nur „Folgen“, ohne „Autorin“ oder „Autor“.
- Überschrift der Kontaktzeile: „Kontakt und Plattformen“. Reihenfolge der Links: Nachricht, anonymer Briefkasten, Plattformen nach Alphabet, PGP-Key, weitere Links.
- Überschrift der Schwerpunkte: „Schwerpunkte“.

## Noch nicht umgesetzt

- **Biografie kürzen:** zeit.de zeigt die ersten 300 Zeichen und danach „… weiterlesen“; ein Klick zeigt den ganzen Text und lässt sich nicht zurücknehmen. Das Paket zeigt den Text ganz.
- **Kontaktformular:** öffnet sich auf zeit.de über „Nachricht“ zwischen Kopf und Inhalt.

## Entscheidungen und Verlauf

- 30.11.2026: Stelle „Fragebogen“ im Profil unter der Biografie (`withQuestions`), wie auf zeit.de. Hinein gehört [Author Questions](author-questions).
- 30.11.2026: Neu gebaut nach author.css und der gespeicherten Autorenseite. Vorher ein Entwurf ohne Vorbild (29.11.), mittig und mit Serifenschrift; das war falsch. Eigenschaft `image` heißt jetzt `imageSrc` wie bei den anderen Bausteinen.
- 29.11.2026: Als Entwurf angelegt (Entscheidung Sören). In Runde 21 nahm ein Agent für das Porträt ein Artikelbild, das die halbe Seite füllte.
