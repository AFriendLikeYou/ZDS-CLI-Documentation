// @ts-check
/**
 * Der eine Markdown-Renderer der Website (nur auf dem Server — marked kommt nie
 * in den Browser). Leitfäden, Brandhub und die Redaktion der Komponenten nutzen ihn.
 */
import { marked } from 'marked';
import { highlight } from '$lib/highlight.js';

// Codeblöcke in Markdown wie überall auf der Website: eingefärbt, mit hängendem Einzug.
// HTML mitten im Satz ("im <main>", "ein <button>") ist in der Redaktion ein Elementname und wird
// als Text gezeigt; sonst verschluckt der Browser es. HTML-Blöcke auf eigener Zeile bleiben HTML
// (die Website setzt so eigene Bausteine ein, etwa auf den Brand-Seiten).
const escapeHtml = (/** @type {string} */ s) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
marked.use({
	renderer: {
		html({ text, block }) {
			return block ? text : escapeHtml(text);
		},
		code({ text, lang }) {
			return `<pre class="code"><code>${highlight(text, lang ?? '')}</code></pre>\n`;
		}
	}
});

/** @param {string} md */
export function renderMarkdown(md) {
	return /** @type {string} */ (marked.parse(md ?? '', { async: false }));
}

/**
 * Redaktion einer Komponente: wie renderMarkdown, dazu wird jede FAQ-Zeile
 * („**Frage?**“ und darunter die Antwort) zu einem Aufklapper.
 * @param {string} md
 */
export function renderGuidance(md) {
	return renderMarkdown(md).replace(
		/<p><strong>([^<]+?)<\/strong>\n([\s\S]*?)<\/p>/g,
		'<details><summary>$1</summary><p>$2</p></details>'
	);
}
