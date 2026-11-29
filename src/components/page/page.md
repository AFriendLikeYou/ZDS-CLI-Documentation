---
status: draft
summary: "Rahmen einer ganzen Seite: höchstens so breit wie auf zeit.de, mittig, mit genau einem Hauptinhalt (<main>). Darin stehen die Abschnitte."
a11y:
  - topic: Landmark
    text: Der Hauptinhalt ist ein <main> mit id, damit „Zum Inhalt springen“ und Screenreader ihn finden. Eine Seite hat genau eins.
---

## Steckbrief

### Andere Namen

Seitenrahmen, Seitenlayout, Seitengerüst, Layout, Container, `.page__content` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Section](section): ein Abschnitt innerhalb der Seite.

## Wann verwenden

- Als äußerster Rahmen jeder ganzen Seite: vor `<main>` Skip Link und Seitenkopf, nach `<main>` der Seitenfuß mit Brotkrumen und Footer.

## Wann nicht

- Für einen Abschnitt oder einen Kasten innerhalb der Seite: dafür die [Section](section).

## Im Code einbinden

- Die Abschnitte kommen an die Stelle des Kommentars im `<main>`, jeder aus `zds render section`; ein Artikel (`zds render article`) steht dort ohne Section.
- In den Fuß (`withFooter`, standardmäßig an) kommen die Brotkrumen und darunter der [Footer](footer). Aus nur, wenn die Seite in einem fremden Rahmen steht (App, eingebettete Seite); dann die Meldungen `page/site-header` und `page/site-footer` mit `<!-- zds-ignore <regel> – Grund -->` begründen.
- Kein eigener Seitenrahmen mit max-width und margin: auto; der Rahmen ist dieser hier.

### So und so nicht

- **So:** ein `<main>` je Seite, weitere Bereiche als Section. **Nicht:** ein zweites `<main>` für Seitenleiste oder Fuß. Sonst finden Screenreader und „Zum Inhalt springen“ den Hauptinhalt nicht eindeutig (Fehler `page/one-main`).
- **So:** zuerst der [Skip Link](skip-link), dann der Seitenkopf, beide vor `<main>`. **Nicht:** Seitenkopf in `<main>`, Skip Link dahinter oder beide weglassen. Sonst springt „Zum Inhalt springen“ nicht an der Navigation vorbei, und ohne Seitenkopf ist es keine zeit.de-Seite (Regeln `skip-link/first`, `page/site-header`).
- **So:** schmale Seite über `contentWidth: narrow`. **Nicht:** eigener Rahmen mit max-width und margin: auto. Sonst rückt alles doppelt ein, und Abschnitte und Fuß stehen an verschiedenen Kanten (Hinweis `style/own-layout`).
- **So:** Artikel direkt in `<main>`. **Nicht:** Artikel in einer Section. Sonst bekommt der Text zweimal den Seitenrand und steht auf dem Handy zu schmal.
- **So:** Brotkrumen und Footer im Fuß (`.z-page__footer`). **Nicht:** als letzte Section in `<main>` oder den Footer weglassen. Sonst steht über ihnen eine Abschnittslinie, und die kleine Schrift des Fußes fehlt (Hinweise `page/site-footer`, `page/breadcrumbs-place`).

## Entscheidungen und Verlauf

- 27.11.2026: aus dem zeit.de-CSS übernommen (`.page__content`, 62,5rem). Die Breite steht als Token `--z-ds-page-width` im Paket.
- 28.11.2026: `withFooter` standardmäßig an; Kopf und Fuß einer ganzen Seite prüft `zds check` (`page/site-header`, `page/site-footer`, `page/breadcrumbs-place`), weil Agenten-Seiten sie oft wegließen.
