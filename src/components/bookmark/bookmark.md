---
status: draft
summary: Lesezeichen-Knopf an Teasern und Artikeln, mit dem man etwas auf die Merkliste setzt. Gemerkt füllt sich das Lesezeichen von oben.
a11y:
  - topic: Rolle
    text: Ein <button> mit aria-pressed. Der Name („Merken“) bleibt gleich, der Zustand steckt in aria-pressed.
  - topic: Bewegung
    text: Die Füllung läuft in 300 ms. Bei „Bewegung reduzieren“ springt sie ohne Übergang (Ergänzung im Paket, auf zeit.de nicht vorhanden).
  - topic: Zielgröße
    text: Wie der Text Button mit Icon, etwa 26 px. Unter der Empfehlung von 44 px.
---

## Steckbrief

### Andere Namen

Merken, Merkliste, Lesezeichen, Speichern, `.bookmark` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Text Button](text-button): die allgemeine leise Aktion. Bookmark ist ein Text Button mit Icon und eigenem Gemerkt-Zustand.

## Wann verwenden

- An Teasern und Artikeln, um sie für später auf die Merkliste zu setzen.
- In der Aktionsleiste eines Teasers, rechts neben Audio oder Folgen.

## Wann nicht

- Für „Folgen“ eines Themas oder einer Person: das ist eine andere Aktion mit eigener Benachrichtigung.
- Mit sichtbarer Beschriftung „Merken“ daneben: Dann reicht ein [Text Button](text-button) mit Icon und Text.

## Häufige Fragen

**Wozu „ohne Animation“?**
Beim Laden der Seite sind manche Artikel schon gemerkt. Ohne das Attribut würden sie alle gleichzeitig volllaufen. zeit.de setzt dafür `data-prevent-animation` und entfernt es nach dem ersten Klick.

## Entscheidungen und Verlauf

- 27.11.2026: aus dem zeit.de-CSS übernommen (`base.css`). Klassen umbenannt: `.bookmark` heißt hier `.z-bookmark`, `.bookmark-icon--active` heißt `.z-bookmark--active`.
- Markup mit gespeicherten Seiten abgeglichen: `<button class="bookmark z-text-button" aria-label="Artikel merken" title="Artikel merken" aria-pressed="false">` mit dem Sprite-Icon „bookmark“ (Klasse `bookmark__icon`). Auf der Ausgabenseite heißt es „Ausgabe merken“ und trägt `z-text-button--on-image`.
- zeit.de rendert den Knopf mit `hidden` und zeigt ihn erst per Skript, wenn die Merkliste geladen ist. Das Paket lässt `hidden` im Beispiel weg.
- Die Füllung ist eine Maske mit einer animierten Custom Property (`@property --bookmark-icon-fill`), die über den Umriss gelegt wird.
- Ergänzt: Abschalten der Animation bei `prefers-reduced-motion`.
