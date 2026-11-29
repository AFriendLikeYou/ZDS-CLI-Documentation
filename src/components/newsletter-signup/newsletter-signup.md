---
status: draft
summary: Hinweis auf einen Newsletter mit rundem Bild, Name, kurzem Text und Knopf „Abonnieren“ — im Artikel oder als Liste auf der Newsletter-Seite.
a11y:
  - topic: Rolle
    text: Ein <aside> mit Namen („Newsletteranmeldung“); der Name des Newsletters ist eine h2, das Formular hat einen eigenen Namen.
  - topic: Rückmeldung
    text: Fehler beim Anmelden erscheinen im Fehlerfeld mit aria-live="polite" und werden vorgelesen.
  - topic: Abonniert
    text: Der Knopf heißt dann „Abonniert“ und zeigt ein Häkchen; das Häkchen ist nur Schmuck.
---

## Steckbrief

### Andere Namen

Newsletter, Newsletter-Anmeldung, Newsletter-Teaser, Abo-Box, `.newsletter-signup` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Box](box): allgemeiner Hinweis im Artikel ohne Anmeldung. [Teaser](teaser): Verweis auf einen Artikel.

## Wann verwenden

- Im Artikel zwischen zwei Absätzen, passend zum Thema (`context=article`).
- Auf einer Übersicht wie der Newsletter-Seite, mehrere untereinander (`context=centerpage`).

## Wann nicht

- Für eine Anmeldung, bei der man die Adresse selbst eintippt: dafür [Input](input) (type=email) und [Button](button) in einem Formular, mit Hinweis zum Datenschutz.
- Für Werbung ohne Newsletter: dafür [Box](box).

## Entscheidungen und Verlauf

- 28.11.2026: aus `newslettersignup.css` von zeit.de übernommen und mit der gespeicherten Artikelseite und der Newsletter-Seite (42 Newsletter) abgeglichen. Klassen auf `z-` umbenannt. Die Klassen je Newsletter (`--politikteil`, `--was-jetzt` …) setzen keine eigenen Regeln und fehlen.
- Weggelassen: das E-Mail-Feld, die Datenschutz-Zeile, die Einleitung (`__prefix`), der Bildnachweis und die Seitenbreite der Liste (`max-width` mit `--z-gap`; die setzt die [Section](section)). Ergänzt: Bild füllt den Kreis.
- Der Knopf trägt `z-button` wie auf zeit.de, mit Häkchen aus dem Sprite für den Zustand „abonniert“.
