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
import { blockList } from './blocks.js';
import { COMPONENTS } from './data.js';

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

/**
 * „Wann verwenden“ und „Wann nicht“ einer Komponente nebeneinander als Kartenpaar. Fehlt einer
 * der beiden Abschnitte, bleibt der Text, wie er ist.
 * @param {string} html
 * @param {ReturnType<typeof blockList>} blocks
 */
export const usageCards = (html, blocks) =>
	html.replace(
		// Absätze vor oder nach den Listen bleiben als Text über dem Kartenpaar stehen.
		/<h2>Wann verwenden<\/h2>\s*((?:<p>.*?<\/p>\s*)*)(<ul>[\s\S]*?<\/ul>)\s*((?:<p>.*?<\/p>\s*)*)<h2>Wann nicht<\/h2>\s*((?:<p>.*?<\/p>\s*)*)(<ul>[\s\S]*?<\/ul>)/,
		(_, before, yes, after, beforeNo, no) =>
			`<h2>Verwenden</h2>${before}${after}${beforeNo}${blocks.add({
				type: 'dodont',
				cards: [
					{ tone: 'do', label: 'Verwenden, wenn', note: yes, variant: 'text' },
					{ tone: 'dont', label: 'Nicht verwenden, wenn', note: no, variant: 'text' }
				]
			})}`
	);

/**
 * Do/Don’t-Zitatblöcke → Kartenpaare; aufeinanderfolgende Karten bilden eine Gruppe.
 * @param {string} html
 * @param {ReturnType<typeof blockList>} blocks
 */
function doDont(html, blocks) {
	/** @type {import('./blocks.js').Card[]} */
	const cards = [];
	const marked = html.replace(
		/<blockquote>\s*<p><strong>(Do|Don’t)<\/strong><\/p>([\s\S]*?)<\/blockquote>/g,
		(_, kind, body) => {
			// Bild(er) oben, Begründung darunter in einem eigenen Feld
			const example = (body.match(/<p><img[^>]*><\/p>/g) ?? []).join('');
			// Zeigt das Bild schon die ganze Karte samt Begründung (Alt-Text endet auf „Karte mit
			// Begründung“), bleibt der Text nur für Screenreader stehen — sonst stünde er doppelt da.
			const complete = /alt="[^"]*Karte mit Begründung"/.test(example);
			cards.push({
				tone: kind === 'Do' ? 'do' : 'dont',
				label: kind,
				note: body.replace(/<p><img[^>]*><\/p>/g, '').trim(),
				example,
				variant: complete ? 'complete' : undefined
			});
			return `${OPEN}${cards.length - 1}${CLOSE}`;
		}
	);
	// Läufe direkt aufeinanderfolgender Karten werden ein Paar
	return marked.replace(new RegExp(`(?:${OPEN}\\d+${CLOSE}\\s*)+`, 'g'), (run) =>
		blocks.add({
			type: 'dodont',
			cards: [...run.matchAll(new RegExp(`${OPEN}(\\d+)${CLOSE}`, 'g'))].map(
				(m) => cards[Number(m[1])]
			)
		})
	);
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

/**
 * Jede Zwischenüberschrift (h3) mit ihrem Inhalt wird eine Zeile: Thema oben, Inhalt darunter.
 * @param {string} html
 * @param {ReturnType<typeof blockList>} blocks
 * @returns {import('./blocks.js').Block[]}
 */
function rows(html, blocks) {
	return html.split(/(?=<h2[ >])/).flatMap((chapter) => {
		const [head, ...topics] = chapter.split(/(?=<h3[ >])/);
		return [
			...blocks.split(head),
			...topics.map((topic) => {
				const end = topic.indexOf('</h3>') + 5;
				return /** @type {const} */ ({
					type: 'row',
					topic: topic.slice(0, end).replace('<h3', '<h3 class="guide-row__topic"'),
					body: blocks.split(topic.slice(end))
				});
			})
		];
	});
}

/** Sprungmarke aus einer Überschrift: „Checklist statische Medien“ → checklist-statische-medien */
export const anchor = (/** @type {string} */ text) =>
	text
		.toLowerCase()
		.replace(/ä/g, 'ae')
		.replace(/ö/g, 'oe')
		.replace(/ü/g, 'ue')
		.replace(/ß/g, 'ss')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

/** Kapitel (h2) bekommen eine Sprungmarke, damit andere Seiten darauf verweisen können. */
const anchors = (/** @type {string} */ html) =>
	html.replace(/<h2>([^<]+)<\/h2>/g, (_, text) => `<h2 id="${anchor(text)}">${text}</h2>`);

/**
 * Verweise wie [Grid](grid) meinen in der Redaktion die Komponente. Auf einer Komponentenseite
 * stimmt der relative Link, auf einer Leitfaden-Seite (/docs/…) nicht: hier auf /components/… zeigen.
 */
const componentLinks = (/** @type {string} */ html) =>
	html.replace(/href="([a-z0-9-]+)"/g, (match, slug) =>
		COMPONENTS.some((c) => c.slug === slug) ? `href="/components/${slug}"` : match
	);

/**
 * Leitfaden: Markdown → Bausteine für Blocks.svelte.
 * @param {string} md
 */
export function renderGuide(md) {
	const blocks = blockList();
	return rows(
		checklists(doDont(sizeImages(anchors(componentLinks(renderMarkdown(md)))), blocks)),
		blocks
	);
}
