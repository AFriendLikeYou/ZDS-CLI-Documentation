// @ts-check
/**
 * Darstellung der Leitfäden. Die Texte in src/docs bleiben reines Markdown (dieselbe Fassung
 * lesen Agenten über `zds docs`); hier wird das fertige HTML in die Muster der Seite gebracht:
 *
 *   Zitatblock, der mit **Do** oder **Don’t** beginnt  → Beispielkarte, Nachbarn als Paar
 *   - [ ] Punkt                                          → Kästchen zum Abhaken
 *   ### Thema + Inhalt                                   → Zeile mit Themenspalte
 */
import { closeSync, existsSync, openSync, readSync } from 'node:fs';
import { renderMarkdown } from './markdown.js';

/**
 * Breite und Höhe eines PNG aus dessen Kopf (liegt unter site/static).
 * @param {string} src  z. B. /media/a11y/12-2103.png
 */
function pngSize(src) {
	const file = `static${src}`;
	if (!src.endsWith('.png') || !existsSync(file)) return null;
	const head = Buffer.alloc(24);
	const fd = openSync(file, 'r');
	readSync(fd, head, 0, 24, 0);
	closeSync(fd);
	return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
}

/**
 * Abbildungen sind in doppelter Auflösung exportiert: Mit festen Maßen erscheinen sie in ihrer
 * gezeichneten Größe statt auf Spaltenbreite gezogen, und die Seite springt beim Laden nicht.
 * @param {string} html
 */
const sizeImages = (html) =>
	html.replace(/<img src="(\/media\/[^"]+)"/g, (tag, src) => {
		const size = pngSize(src);
		return size
			? `${tag} width="${Math.round(size.width / 2)}" height="${Math.round(size.height / 2)}" loading="lazy"`
			: tag;
	});

// Marken für die Zwischenschritte; kommen im Text nicht vor.
const OPEN = '\u0001';
const CLOSE = '\u0002';

/** Do/Don’t-Zitatblöcke → Karten; aufeinanderfolgende Karten stehen nebeneinander. */
function doDont(/** @type {string} */ html) {
	const cards = html.replace(
		/<blockquote>\s*<p><strong>(Do|Don’t)<\/strong><\/p>([\s\S]*?)<\/blockquote>/g,
		(_, kind, body) => {
			const tone = kind === 'Do' ? 'do' : 'dont';
			// Bild(er) oben, Begründung darunter in einem eigenen Feld
			const images = (body.match(/<p><img[^>]*><\/p>/g) ?? []).join('');
			const notes = body.replace(/<p><img[^>]*><\/p>/g, '').trim();
			// Zeigt das Bild schon die ganze Karte samt Begründung (Alt-Text endet auf „Karte mit
			// Begründung“), bleibt der Text nur für Screenreader stehen — sonst stünde er doppelt da.
			const complete = /alt="[^"]*Karte mit Begründung"/.test(images);
			return `${OPEN}<div class="do-dont do-dont--${tone}${complete ? ' do-dont--complete' : ''}"><div class="do-dont__example">${images}</div><div class="do-dont__note"><span class="do-dont__badge">${kind}</span>${notes}</div></div>${CLOSE}`;
		}
	);
	return cards
		.replace(
			new RegExp(`(?:${OPEN}[^${OPEN}${CLOSE}]*${CLOSE}\\s*)+`, 'g'),
			(run) => `<div class="do-dont-group">${run}</div>`
		)
		.replaceAll(OPEN, '')
		.replaceAll(CLOSE, '');
}

/** Aufgabenlisten: Kästchen freigeben und mit dem Text verbinden. */
const checklists = (/** @type {string} */ html) =>
	html
		.replace(
			/<li>(?:<p>)?<input (?:checked="" )?disabled="" type="checkbox">([\s\S]*?)(?:<\/p>)?<\/li>/g,
			(_, text) =>
				`<li class="check-item"><label><input type="checkbox"><span>${text.trim().replace(/<br>\s*/, '<small>')}${/<br>/.test(text) ? '</small>' : ''}</span></label></li>`
		)
		.replace(/<ul>(\s*<li class="check-item">)/g, '<ul class="check-list">$1');

/** Jede Zwischenüberschrift (h3) mit ihrem Inhalt → Zeile: Thema links, Inhalt rechts. */
function rows(/** @type {string} */ html) {
	return html
		.split(/(?=<h2[ >])/)
		.map((chapter) => {
			const [head, ...topics] = chapter.split(/(?=<h3[ >])/);
			if (!topics.length) return chapter;
			return (
				head +
				topics
					.map((topic) => {
						const end = topic.indexOf('</h3>') + 5;
						const heading = topic.slice(0, end).replace('<h3', '<h3 class="guide-row__topic"');
						return `<section class="guide-row">${heading}<div class="guide-row__body">${topic.slice(end)}</div></section>`;
					})
					.join('')
			);
		})
		.join('');
}

/** @param {string} md */
export const renderGuide = (md) => rows(checklists(doDont(sizeImages(renderMarkdown(md)))));
