---
status: test
summary: "Proof of Concept für eine Web Component: ein Button, der einen Link kopiert und kurz „Link kopiert“ zeigt."
a11y:
  - topic: Rolle
    text: Ein echtes <button> — per Tab erreichbar, mit Enter und Leertaste auslösbar, als Knopf vorgelesen.
  - topic: Ansage
    text: 'Der Hinweis trägt role="status"; „Link kopiert“ wird vorgelesen, ohne den Fokus zu verschieben.'
  - topic: Ohne JavaScript
    text: Bis das Skript geladen ist, bleibt die Komponente unsichtbar (Platz reserviert) — ein Knopf ohne Wirkung wäre verwirrender.
  - topic: Bewegung
    text: Der Hinweis blendet in 200 ms ein; prefers-reduced-motion schaltet die Bewegung ab.
---

## Steckbrief

### Andere Namen

Link kopieren, Teilen-Link

### Art

Eine **Web Component**: ein eigenes HTML-Tag, `<zon-copy-link>`, das in jedem Projekt gleich funktioniert — in Angular, in Svelte und im Server-HTML von zeit.de.

### Aufbau

Sie ist aus zwei Bausteinen zusammengesetzt, die es schon gibt: dem **Button** und dem kleinen **Hinweis** aus der Toast Message. Das Tag bringt nur das Verhalten mit — kopieren, Hinweis zeigen, ansagen. Gestaltet wird nichts neu.

## Wann verwenden

- Zum Teilen eines Artikels oder einer Seite, wenn kein Teilen-Menü nötig ist.
- Für Adressen, die man weitergeben soll: Gutscheine, Einladungen, Kalender.

## Wann nicht

- Für Texte, die man lesen soll: dafür einfach den Text zeigen.
- Wenn auf dem Handy geteilt werden soll: das Teilen-Menü des Systems öffnen; dafür gibt es noch keine Komponente.

## Im Code einbinden

Paket einbinden, dann das Tag verwenden:

```js
import '@zeitonline/zds/dist/zds.css';
import '@zeitonline/zds/dist/behaviors.js'; // definiert <zon-copy-link>
```

**Angular:** `CUSTOM_ELEMENTS_SCHEMA` im Component setzen, dann

```html
<zon-copy-link class="z-copy-link" [attr.url]="artikelUrl" (zon-copy)="track($event)">…</zon-copy-link>
```

**Svelte:** Das Skript nur im Browser laden — `onMount(() => import('@zeitonline/zds/dist/behaviors.js'))` — dann

```svelte
<zon-copy-link class="z-copy-link" url={artikelUrl} onzon-copy={track}>…</zon-copy-link>
```

Das vollständige Markup liefert `npx zds render copy-link`.

## Häufige Fragen

**Warum steckt der Button sichtbar im Tag?**
Damit Gestaltung und Barrierefreiheit beim bekannten Button bleiben und die Seite schon vom Server mit dem richtigen Markup kommt. Eine Web Component mit eingeschlossenem Innenleben (Shadow DOM) wäre kürzer zu schreiben, bräuchte aber eine eigene Kopie der Gestaltung.

**Was passiert, wenn Kopieren nicht erlaubt ist?**
Dann zeigt der Hinweis nichts an — kein falsches „kopiert“.

## Entscheidungen und Verlauf

### Von Figma zum Code

Was in Figma eine Eigenschaft ist, ist im Code ein Wert mit demselben Namen.

| In Figma | Im Code |
|---|---|
| Variante = Primary | Klasse `z-button--primary` am Button |
| Beschriftung „Link kopieren“ | Text im `<button>` |
| Hinweis „Link kopiert“ | Text im Hinweis |
| Zustand = Kopiert | entsteht nach dem Klick von selbst |
