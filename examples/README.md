# Beispiel: das Paket in einer Svelte-App

Zeigt, wie ein Projekt `@zeitonline/zds` nutzt — so, wie es später aus npm käme. Hier ist
es lokal verlinkt (`"@zeitonline/zds": "file:../.."`), sonst ist nichts besonders.

```bash
cd examples/svelte
npm install
npm run dev   # http://localhost:5331
```

## Was ein Projekt einbinden muss

```js
import '@zeitonline/zds/dist/tokens.css'; // Farben, Abstände, Schrift
import '@zeitonline/zds/dist/zds.css'; // Aussehen aller Komponenten
import '@zeitonline/zds/dist/behaviors.js'; // Verhalten (Accordion, Toast Message, <zon-copy-link>)
document.documentElement.classList.add('js'); // wie auf zeit.de, sonst bleibt das Accordion offen
```

Danach ist es normales HTML: Klassen wie `z-button`, `z-card`, `z-accordion` und das eigene
Tag `<zon-copy-link>`. Svelte bindet Werte und Ereignisse daran wie an jedes andere Element:

```svelte
<button class="z-button" class:z-button--primary={primary}>…</button>
<zon-copy-link class="z-copy-link" {url} onzon-copy={() => kopiert++}>…</zon-copy-link>
```

Das passende Markup liefert `npx zds render <komponente>`.
