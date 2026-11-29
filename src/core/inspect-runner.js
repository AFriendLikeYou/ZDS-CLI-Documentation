// @ts-check
/**
 * Läuft als eigener Prozess (aus inspect.js): stellt die Seite über einen kleinen Server bereit,
 * damit Modul-Skripte laufen wie im echten Einsatz, öffnet sie in Chrome ohne Fenster, misst und
 * fotografiert. Eingabe als JSON auf stdin, Ergebnis als JSON auf stdout.
 *
 * Chrome rendert ohne Fenster nie schmaler als 500 px. Schmalere Breiten laufen deshalb in einem
 * Iframe genau dieser Breite.
 */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { FONTS_DIR, houseFontFaces } from './fonts.js';
import { extname, join, normalize } from 'node:path';

const input = JSON.parse(readFileSync(0, 'utf8'));
/** @type {{ html: string, baseDir: string, dist: string, widths: number[], outDir: string, chrome: string }} */
const { html, baseDir, dist, widths, outDir, chrome } = input;

const TYPES = {
	'.html': 'text/html; charset=utf-8',
	'.css': 'text/css',
	'.js': 'text/javascript',
	'.mjs': 'text/javascript',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.webp': 'image/webp',
	'.woff2': 'font/woff2',
	'.json': 'application/json'
};

/**
 * Läuft in der Seite (als Quelltext eingesetzt, darf nichts von außen benutzen): misst das Layout
 * der fertigen Seite bei dieser Breite und meldet, was sichtbar nicht zum System passt. Jede
 * Schwelle kommt aus den Tokens und Maßen des Pakets, gemessen in der Seite selbst (so gelten die
 * Werte der jeweiligen Breite). Lädt die Seite das Paket nicht, bleibt alles still.
 * Dazu das Gerüst: die Kinder von main, wie sie gerendert untereinander stehen.
 */
function layoutProbe() {
	/** @param {Element} e */
	const R = (e) => e.getBoundingClientRect();
	const style = (/** @type {Element} */ e, /** @type {string} */ pseudo = '') =>
		getComputedStyle(e, pseudo || null);
	const round = (/** @type {number} */ n) => Math.round(n);
	const text = (/** @type {Element | null} */ e) =>
		(e?.textContent ?? '').replace(/\s+/g, ' ').trim();
	const main = document.querySelector('main');

	// Tokens und Maße in px, an einem Hilfselement gemessen.
	const ruler = document.createElement('div');
	ruler.style.cssText = 'position:absolute;visibility:hidden;height:0;left:0;top:0';
	document.body.append(ruler);
	const px = (/** @type {string} */ value) => {
		ruler.style.width = value;
		return R(ruler).width;
	};
	const T = {
		teaser: px('var(--z-ds-space-teaser, 0px)'),
		l: px('var(--z-ds-space-l, 0px)'),
		m: px('var(--z-ds-space-m, 0px)'),
		s20: px('var(--z-ds-space-20, 0px)'),
		xl: px('var(--z-ds-space-xl, 0px)'),
		// Kleinster Abstand der Skala: Toleranz für Kantenglättung und Fokusrahmen.
		s4: px('var(--z-ds-space-4, 0px)'),
		gap: px('var(--z-gap, 0px)'),
		// Spalte für Fließtext (Artikel, Text Block, Einleitung): 41,25rem im ganzen Paket.
		article: px('41.25rem'),
		content: px('var(--z-ds-content-width, 0px)'),
		// Die schmale Seite (page narrow) setzt die Inhaltsbreite an .z-page kleiner.
		mainContent: main ? px(style(main).getPropertyValue('--z-ds-content-width').trim() || '0px') : 0
	};
	ruler.remove();
	/** @type {any[]} */
	const layout = [];
	/** @type {any[]} */
	const outline = [];
	if (!main || !T.teaser || !T.content) return { layout, outline };

	/** Sichtbar: hat Fläche, ist nicht versteckt und nicht nur für Screenreader (1 px, clip). */
	const visible = (/** @type {Element} */ e) => {
		const r = R(e);
		if (r.width <= 1 || r.height <= 1) return false;
		const s = style(e);
		if (s.visibility === 'hidden' || s.opacity === '0') return false;
		return !e.closest('.visually-hidden, [hidden], dialog:not([open]), template');
	};
	const MEDIA = 'img, picture, video, canvas, iframe, svg';
	const ownText = (/** @type {Element} */ e) =>
		[...e.childNodes].some((n) => n.nodeType === 3 && /\S/.test(n.textContent ?? ''));
	/** Sichtbarer Inhalt: Text, Bild oder Bedienelement. */
	const isInk = (/** @type {Element} */ e) =>
		visible(e) &&
		(ownText(e) ||
			(e.matches(MEDIA) && R(e).width > 8 && R(e).height > 8) ||
			e.matches('input:not([type=hidden]), select, textarea, button'));
	/** Erster sichtbarer Inhalt in root (Dokumentreihenfolge), sonst null. */
	const firstInk = (/** @type {Element} */ root) => {
		const walk = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
		for (let n = walk.nextNode(); n; n = walk.nextNode()) {
			const e = /** @type {Element} */ (n);
			if (e.closest('svg') && !e.matches('svg')) continue;
			if (isInk(e)) return e;
		}
		return null;
	};
	/** Name eines Elements: Tag und Wurzelklasse (die z-Klasse ohne __ und --). */
	const name = (/** @type {Element} */ e) => {
		const z = [...e.classList].filter((c) => c.startsWith('z-'));
		const root = z.find((c) => !c.includes('__') && !c.includes('--')) ?? z[0] ?? e.classList[0];
		return e.tagName.toLowerCase() + (root ? `.${root}` : '');
	};
	/** Kurzer Selektor ab main: Kind von main mit Stelle, ein Baustein dazwischen, das Element. */
	const selector = (/** @type {Element} */ e) => {
		/** @type {Element[]} */
		const path = [];
		for (let n = /** @type {Element | null} */ (e); n && n !== main; n = n.parentElement)
			path.unshift(n);
		if (!main.contains(e) || e === main) return name(e);
		const top = path[0];
		const mid = path
			.slice(1, -1)
			.filter((p) => [...p.classList].some((c) => c.startsWith('z-') && !c.includes('__')))
			.slice(-1);
		return [
			`main > ${name(top)}:nth-child(${[...main.children].indexOf(top) + 1})`,
			...mid.map(name),
			...(path.length > 1 ? [name(e)] : [])
		].join(' ');
	};
	/** Überschrift des Abschnitts, in dem e steht, für die Meldung. */
	const where = (/** @type {Element} */ e) => {
		const title = text(e.closest('.z-section')?.querySelector('.z-section__title') ?? null);
		return title ? ` im Abschnitt „${title.slice(0, 40)}“` : '';
	};
	/**
	 * @param {string} rule @param {string} message @param {string} suggestion
	 * @param {Element} e @param {Record<string, number | string>} measured
	 * @param {'warn' | 'info'} [level]
	 */
	const report = (rule, message, suggestion, e, measured, level = 'warn') =>
		layout.push({
			rule: `layout/${rule}`,
			level,
			message,
			suggestion,
			element: selector(e),
			measured
		});
	const kidsOf = (/** @type {Element} */ e) =>
		[...e.children].filter((c) => !c.matches('script, style, template, dialog') && visible(c));
	/** Kinder in Zeilen nach ihrer Oberkante (2 px Toleranz). */
	const rowsOf = (/** @type {Element[]} */ kids) => {
		/** @type {Element[][]} */
		const rows = [];
		for (const k of kids) {
			const row = rows.find((r) => Math.abs(R(r[0]).top - R(k).top) <= 2);
			if (row) row.push(k);
			else rows.push([k]);
		}
		return rows;
	};
	const columnsOf = (/** @type {Element} */ grid) =>
		style(grid)
			.gridTemplateColumns.split(' ')
			.filter((t) => /px$/.test(t)).length;

	const header = document.querySelector('.z-header');
	const headerBefore =
		header &&
		visible(header) &&
		!main.contains(header) &&
		!!(header.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING);

	// Gerüst: Kinder von main mit Baustein, Varianten, Lage und Abstand zum vorigen.
	const top = kidsOf(main);
	top.forEach((e, i) => {
		const r = R(e);
		const root = name(e).split('.')[1] ?? '';
		const title = e.matches('.z-section')
			? text(e.querySelector(':scope > .z-section__head .z-section__title'))
			: '';
		outline.push({
			component: root || e.tagName.toLowerCase(),
			variants: [...e.classList]
				.filter((c) => root && c.startsWith(`${root}--`))
				.map((c) => c.slice(root.length + 2)),
			...(title ? { title: title.slice(0, 40) } : {}),
			top: round(r.top + scrollY),
			height: round(r.height),
			gap: i ? round(r.top - R(top[i - 1]).bottom) : null
		});
	});

	// Inhaltsbreite dort, wo main steht (die schmale Seite setzt sie kleiner), höchstens bis zum Rand.
	const contentWidth = Math.min(T.mainContent || T.content, R(main).width - 2 * T.gap);
	/** Bild über die Inhaltsbreite: Aufmacher, Bildkopf. Es darf bündig am Seitenkopf stehen. */
	const wideMedia = (/** @type {Element} */ e) =>
		e.matches(MEDIA) && R(e).width >= contentWidth - 2;
	const first = firstInk(main);

	// 1. Erster Inhalt klebt am Seitenkopf. Ein durchsichtiger Kopf über dem Bildkopf (main beginnt
	// unter dem Kopf) und ein bündiges großes Bild sind gewollt.
	if (headerBefore && header && first && !wideMedia(first) && R(main).top >= R(header).bottom - 1) {
		const gap = R(first).top - R(header).bottom;
		if (gap < T.l - 2)
			report(
				'heading-at-header',
				`Der erste Inhalt (${first.matches(MEDIA) ? 'ein Bild' : `„${text(first).slice(0, 40)}“`}) steht ${round(gap)} px unter dem Seitenkopf; normal sind mindestens ${round(T.l)} px (--z-ds-space-l, so weit steht der Titel im Page Header).`,
				'Vor den ersten Abschnitt einen Page Header mit dem Seitentitel setzen (zds render page-header), er bringt den Abstand mit. Keine eigenen Abstände nachbauen.',
				first,
				{ gap: round(gap), min: round(T.l) }
			);
	}

	const grids = [...main.querySelectorAll('.z-grid')].filter(visible);
	for (const grid of grids) {
		const kids = kidsOf(grid);
		const cols = columnsOf(grid);
		const rows = rowsOf(kids);
		// 2. Restzeile.
		if (
			!grid.matches('.z-grid--featured') &&
			cols >= 2 &&
			rows.length === 2 &&
			rows[1].length < cols
		)
			report(
				'grid-orphan',
				`Raster mit Restzeile${where(grid)}: ${rows.map((r) => r.length).join(' + ')} Einträge in ${cols} Spalten.`,
				`Zahl der Einträge an die Spalten anpassen (${cols} oder ${cols * 2}), ein Grid mit passenden Spalten nehmen (columns=halves für 2 oder 4) oder die Einträge als Liste untereinander setzen (Teaser layout=list ohne Grid).`,
				grid,
				{ columns: cols, items: kids.length, lastRow: rows[1].length }
			);
		if (cols < 2) continue;
		// 3. Bild oder Teaser ragt aus der Zelle.
		let worst = { excess: 0, /** @type {Element | null} */ el: null, cell: 0 };
		for (const cell of kids) {
			const c = R(cell);
			for (const e of cell.querySelectorAll(`${MEDIA}, figure, .z-teaser`)) {
				if (!visible(e) || e.closest('.z-carousel')) continue;
				if (e.closest('svg') && !e.matches('svg')) continue;
				const r = R(e);
				const excess = Math.max(r.right - c.right, c.left - r.left);
				if (excess > worst.excess) worst = { excess, el: e, cell: c.width };
			}
		}
		if (worst.el && worst.excess > 2)
			report(
				'overflow-cell',
				`${name(worst.el)} ragt ${round(worst.excess)} px aus seiner Rasterzelle (${round(worst.cell)} px breit)${where(grid)}.`,
				'Der Baustein ist zu breit für diese Spalte. In schmale Spalten nur Teaser layout=list oder Kacheln (layout=cell, tile); Standard- und breite Teaser über die ganze Breite der Section setzen, nicht ins Grid.',
				worst.el,
				{ excess: round(worst.excess), cellWidth: round(worst.cell) }
			);
		// 4. Trennlinien ungleich in einer Zeile.
		const line = (/** @type {Element} */ e) => {
			for (
				let n = /** @type {Element | null} */ (e), d = 0;
				n && d < 3;
				n = n.firstElementChild, d++
			) {
				const s = style(n);
				if (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none') return 1;
				const b = style(n, '::before');
				if (b.content !== 'none' && parseFloat(b.borderTopWidth) > 0 && b.borderTopStyle !== 'none')
					return 1;
			}
			return 0;
		};
		const pattern = rows.filter((r) => r.length > 1).map((r) => r.map(line));
		const mixed = pattern.findIndex((p) => p.some((x) => x) && p.some((x) => !x));
		if (mixed >= 0)
			report(
				'uneven-dividers',
				`Trennlinien ungleich${where(grid)}: In Zeile ${mixed + 1} haben ${pattern[mixed].filter((x) => x).length} von ${pattern[mixed].length} Einträgen eine Linie oben (Muster ${pattern[mixed].join('')}).`,
				'Teaser layout=list ziehen die Linie zum vorigen Listen-Teaser; nebeneinander im Grid stimmt das nicht. Listen-Teaser untereinander in eine Spalte setzen oder im Grid Kacheln (layout=cell, tile) nehmen.',
				grid,
				{ row: mixed + 1, pattern: pattern[mixed].join('') }
			);
	}

	// 5. Rhythmus zwischen den Kindern von main. Die Bausteine setzen dort nur Werte der Skala:
	// 0 (bündig), --z-ds-space-m und -20 (Seitenkopf, Meldungen auf dem Handy), -l, -xl und
	// --z-ds-space-teaser (zwischen Abschnitten). Zwei Abschnitte stehen nie enger als -teaser.
	const scale = [0, T.m, T.s20, T.l, T.xl, T.teaser];
	const component = (/** @type {Element} */ e) =>
		[...e.classList].some((c) => /^z-[a-z0-9-]+$/.test(c));
	const rhythm = [];
	for (let i = 1; i < top.length; i++) {
		const [prev, next] = [top[i - 1], top[i]];
		const gap = R(next).top - R(prev).bottom;
		const pair = `${name(prev)} → ${name(next)}`;
		if (!scale.some((v) => Math.abs(gap - v) <= 2))
			rhythm.push({
				e: next,
				gap,
				message: `Abstand ${round(gap)} px zwischen ${pair} gehört nicht zur Abstandsskala (${[...new Set(scale.map(round))].join(', ')} px).`,
				suggestion:
					'Eigene Abstände (margin, padding, style-Attribute) entfernen: Section, Page Header und Teaser bringen den Abstand mit.'
			});
		else if (gap < T.teaser - 2 && prev.matches('.z-section') && next.matches('.z-section'))
			rhythm.push({
				e: next,
				gap,
				message: `Zwei Abschnitte nur ${round(gap)} px auseinander (${pair}); zwischen Abschnitten stehen ${round(T.teaser)} px (--z-ds-space-teaser).`,
				suggestion:
					'Abschnitte als .z-section direkt hintereinander setzen, ohne eigene Abstände; gehören die Inhalte zusammen, in einen Abschnitt legen.'
			});
		else if (
			gap < T.teaser - 2 &&
			((prev.matches('.z-section') && !component(next)) ||
				(next.matches('.z-section') && !component(prev)))
		)
			rhythm.push({
				e: component(prev) ? next : prev,
				gap,
				message: `${name(component(prev) ? next : prev)} steht ohne Baustein direkt in main, ${round(gap)} px am Abschnitt (${pair}); zwischen Abschnitten stehen ${round(T.teaser)} px.`,
				suggestion:
					'Den Inhalt in eine Section setzen (zds render section) oder in den Abschnitt davor; .z-section__body und eigene Hüllen gehören nicht direkt in main.'
			});
	}
	// Je Element eine Meldung, höchstens drei.
	for (const r of rhythm.filter((r, i) => rhythm.findIndex((x) => x.e === r.e) === i).slice(0, 3))
		report('section-rhythm', r.message, r.suggestion, r.e, { gap: round(r.gap) });

	const sections = [...main.querySelectorAll('.z-section')].filter(visible);
	// 6. Abschnitt mit Überschrift, aber ohne sichtbaren Inhalt.
	for (const s of sections) {
		const title = s.querySelector(':scope > .z-section__head .z-section__title');
		if (!title) continue;
		const body = s.querySelector(':scope > .z-section__body');
		if (body && firstInk(body)) continue;
		report(
			'empty-section',
			`Abschnitt „${text(title).slice(0, 40)}“ hat keinen sichtbaren Inhalt (nur die Überschrift).`,
			'Inhalt in .z-section__body setzen. Fehlt ein Baustein, an diese Stelle einen Gap Marker setzen (zds render gap-marker --set name="…") oder den Abschnitt weglassen.',
			s,
			{ bodyHeight: body ? round(R(body).height) : 0 }
		);
	}

	// 7. Zu lange Zeilen: Text breiter als die Textspalte des Pakets (41,25rem: Artikel, Text Block,
	// Einleitung) und mehr als 120 Zeichen auf einer vollen Zeile. Die Zeichen je Zeile kommen aus den
	// gerenderten Zeilen (Breite der längsten Zeile im Verhältnis zur Textmenge).
	for (const p of main.querySelectorAll('p, li, dd, blockquote, figcaption')) {
		if (!visible(p) || p.querySelector('p, li, dd') || R(p).width <= T.article + 1) continue;
		const t = text(p);
		if (t.length <= 120) continue;
		const range = document.createRange();
		range.selectNodeContents(p);
		/** @type {Map<number, { left: number, right: number }>} */
		const lines = new Map();
		for (const q of range.getClientRects()) {
			if (q.width <= 0) continue;
			const key = [...lines.keys()].find((k) => Math.abs(k - q.top) < q.height / 2) ?? q.top;
			const line = lines.get(key) ?? { left: q.left, right: q.right };
			lines.set(key, { left: Math.min(line.left, q.left), right: Math.max(line.right, q.right) });
		}
		if (lines.size < 2) continue;
		const widths = [...lines.values()].map((l) => l.right - l.left);
		const perLine = (t.length * Math.max(...widths)) / widths.reduce((a, b) => a + b, 0);
		if (perLine > 120) {
			report(
				'long-line',
				`Zeilen zu lang${where(p)}: etwa ${round(perLine)} Zeichen je Zeile auf ${round(R(p).width)} px; die Textspalte des Pakets ist ${round(T.article)} px (41,25rem).`,
				p.closest('.z-teaser')
					? 'Teaser layout=list ohne Bild füllen die ganze Inhaltsbreite: Bild dazunehmen (image=true), den Anriss kürzen oder Teaser layout=default nehmen.'
					: 'Fließtext in einen Text Block setzen (zds render text-block, höchstens 41,25rem breit), nicht frei in .z-section__body.',
				p,
				{ charsPerLine: round(perLine), width: round(R(p).width), max: round(T.article) }
			);
			break;
		}
	}

	// 8. Abgeschnitten: overflow hidden/clip schneidet sichtbaren Inhalt seitlich ab. Reihen zum
	// Scrollen (overflow auto) sind gewollt, ebenso Karussells, Auslassungspunkte und Entwürfe.
	for (const e of document.body.querySelectorAll('*')) {
		const s = style(e);
		if (!/^(hidden|clip)$/.test(s.overflowX) || s.textOverflow === 'ellipsis') continue;
		if (e.scrollWidth <= e.clientWidth + T.s4 || !visible(e)) continue;
		if (e.closest('.z-carousel, [data-zds-draft]')) continue;
		const box = R(e);
		let worst = { cut: 0, /** @type {Element | null} */ el: null };
		for (const k of e.querySelectorAll('*')) {
			if (!isInk(k) || /^(absolute|fixed)$/.test(style(k).position)) continue;
			// Text kann über sein eigenes Element hinauslaufen (nowrap): die Zeilen selbst messen.
			let r = R(k);
			if (ownText(k)) {
				const range = document.createRange();
				range.selectNodeContents(k);
				r = range.getBoundingClientRect();
			}
			const c = Math.max(r.right - box.right, box.left - r.left);
			if (c > worst.cut) worst = { cut: c, el: k };
		}
		if (worst.el && worst.cut > T.s4)
			report(
				'clipped',
				`${name(e)} schneidet Inhalt seitlich ab: ${name(worst.el)} („${text(worst.el).slice(0, 30)}“) ragt ${round(worst.cut)} px heraus, overflow: ${s.overflowX}.`,
				'Feste Breiten und white-space: nowrap im eigenen CSS entfernen; soll die Reihe wischbar sein, ein Karussell (zds render carousel) oder eine Button Group nehmen, die selbst scrollt.',
				e,
				{ cut: round(worst.cut), width: round(box.width) }
			);
	}

	// 9. Mehrere Primary-Knöpfe in einem Abschnitt; der Pager bringt seinen eigenen mit.
	/** @type {Map<Element, Element[]>} */
	const primaries = new Map();
	for (const b of main.querySelectorAll('.z-button--primary')) {
		if (!visible(b) || b.closest('.z-pager')) continue;
		const group = b.closest('.z-section') ?? top.find((t) => t.contains(b)) ?? main;
		primaries.set(group, [...(primaries.get(group) ?? []), b]);
	}
	for (const [group, list] of primaries)
		if (list.length > 1)
			report(
				'many-primary',
				`${list.length} Primary-Knöpfe sichtbar${where(list[0]) || ` in ${name(group)}`}: ${list.map((b) => `„${text(b).slice(0, 20)}“`).join(', ')}.`,
				'Je Abschnitt eine Hauptaktion: einen Knopf variant=primary lassen, die anderen als Button ohne Variante oder als Text Button (zds render text-button).',
				list[1],
				{ count: list.length }
			);

	// 10. Karussell: mindestens drei Folien (carousel.md: „Wann nicht: für weniger als drei Folien“),
	// Folien nur aus den Bausteinen, für die das Karussell gemacht ist.
	const SLIDES = '.z-teaser--poster, .z-kiosk-item, .z-gallery-image, .z-shop-teaser';
	for (const c of main.querySelectorAll('.z-carousel')) {
		const row = c.querySelector('.z-carousel__scroll-container');
		if (!row || !visible(c)) continue;
		const slides = [...row.children].filter((k) => !k.matches('script, style, template'));
		if (slides.length < 3)
			report(
				'carousel-slides',
				`Karussell${where(c)} mit ${slides.length} ${slides.length === 1 ? 'Folie' : 'Folien'}; es braucht mindestens 3.`,
				'Bis zwei Einträge ohne Karussell zeigen: Teaser untereinander oder ein Grid (columns=halves).',
				c,
				{ slides: slides.length, min: 3 }
			);
		if (c.matches('.z-carousel--single')) continue;
		const wrong = slides.filter((k) => !k.matches(SLIDES) && !k.querySelector(SLIDES));
		if (wrong.length)
			report(
				'carousel-slides',
				`Karussell${where(c)}: ${wrong.length} von ${slides.length} Folien sind ${[...new Set(wrong.map((k) => [...k.classList].filter((x) => /^z-teaser--/.test(x)).join('.') || name(k)))].join(', ')}.`,
				'Folien nur aus Teasern layout=poster oder posterTiny (Videos, Podcasts), Kiosk Items (Karussell variant=kiosk), Gallery Images (variant=gallery) oder Shop Teasern. Andere Teaser als Liste untereinander oder im Grid zeigen.',
				wrong[0],
				{ slides: slides.length, wrong: wrong.length }
			);
	}

	// 11. Kein sichtbarer Seitentitel (nur Hinweis, die Regel zur h1 ist noch offen). Still, wenn die
	// Seite eine h1 bewusst versteckt (Suche), mit einem großen Bild beginnt (Aufmacher, Bildkopf: so
	// tragen Ressort- und Video-Seite die h1 im Logo) oder mit einem Kopf, der den Titel zeigt.
	const h1 = [...document.querySelectorAll('h1')].filter((h) => !h.closest('.z-header'));
	const titled =
		(first && wideMedia(first)) ||
		!!top[0]?.matches('.z-podcast-header, .z-image-header, .z-article, .z-page-header');
	if (!h1.length && !titled && top[0])
		report(
			'no-visible-h1',
			'Kein sichtbarer Seitentitel: Die h1 steht nur im Logo des Seitenkopfs, und die Seite beginnt nicht mit einem Aufmacher.',
			'Oben in main einen Page Header mit dem Seitentitel setzen (zds render page-header) und logoHeading im Header ausschalten.',
			top[0],
			{ h1: document.querySelectorAll('h1').length },
			'info'
		);

	// 13. Formular als schmale Spalte: drei und mehr Felder genau untereinander, jedes schmaler als die
	// halbe Formularbreite, und rechts daneben ist nichts (seiten-bauen.md, Formulare). Nur ab 48em:
	// auf dem Handy stehen Felder richtig untereinander.
	if (window.innerWidth >= 768)
		for (const form of document.querySelectorAll('main form')) {
			const box = R(form);
			const fields = [...form.querySelectorAll('.z-input')].filter(visible);
			/** @type {Map<number, Element[]>} */
			const columns = new Map();
			for (const f of fields) {
				const left = [...columns.keys()].find((x) => Math.abs(x - R(f).left) <= 2) ?? R(f).left;
				columns.set(left, [...(columns.get(left) ?? []), f]);
			}
			for (const column of columns.values()) {
				if (column.length < 3) continue;
				const right = Math.max(...column.map((f) => R(f).right));
				const top = Math.min(...column.map((f) => R(f).top));
				const bottom = Math.max(...column.map((f) => R(f).bottom));
				if (right - box.left > box.width / 2) continue;
				const beside = [...form.querySelectorAll('*')].some((e) => {
					const r = R(e);
					return (
						visible(e) && r.left > right + 4 && r.top < bottom && r.bottom > top && r.width > 0
					);
				});
				if (beside) continue;
				report(
					'form-column',
					`Formular${where(form)}: ${column.length} Felder als schmale Spalte untereinander, rechts daneben bleibt die halbe Breite leer.`,
					'Zusammengehörige Felder in eine Reihe setzen: zds render grid --set columns=halves (Jahr von / Jahr bis), kurze Werte in columns=auto-narrow. Siehe zds docs seiten-bauen, Formulare.',
					column[0],
					{ fields: column.length, used: round(right - box.left), width: round(box.width) }
				);
			}
		}

	// 12. Rahmen: Skip Link, Seitenkopf vor main, Footer.
	const missing = [
		!document.querySelector('.z-skip-link') && 'Skip Link',
		!headerBefore && 'Seitenkopf (header) vor main',
		![...document.querySelectorAll('.z-footer')].some(visible) && 'Footer'
	].filter(Boolean);
	if (missing.length)
		report(
			'page-frame',
			`Zum Seitenrahmen fehlt: ${missing.join(', ')}.`,
			'Den Rahmen aus einer Vorlage übernehmen (zds template <name> --document) oder ergänzen: zds render skip-link und zds render header vor main, zds render footer in .z-page__footer.',
			main,
			{ missing: missing.join(', ') },
			'info'
		);

	return { layout, outline };
}

// Messung nach dem Laden: Breite, Überlauf und die Elemente, die ihn verursachen (die innersten).
const PROBE = `<script>addEventListener('load',()=>setTimeout(()=>{
const d=document.documentElement,W=d.clientWidth;
const wide=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>W+1});
const leaves=wide.filter(e=>![...e.children].some(c=>wide.includes(c)));
const name=e=>e.tagName.toLowerCase()+(e.classList.length?'.'+[...e.classList].join('.'):'')+(e.id?'#'+e.id:'');
const res={width:W,scrollWidth:d.scrollWidth,height:Math.min(Math.max(200,Math.ceil(Math.max(0,...[...document.body.querySelectorAll('*')].map(e=>e.getBoundingClientRect().bottom))+24)),8000),
overflow:leaves.slice(0,6).map(e=>({element:name(e),width:Math.round(e.getBoundingClientRect().width)})),
start:wide.filter(e=>!wide.includes(e.parentElement)).slice(0,3).map(e=>({element:name(e),width:Math.round(e.getBoundingClientRect().width),parent:name(e.parentElement),display:getComputedStyle(e.parentElement).display})),
fontsLoaded:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family).filter((v,i,a)=>a.indexOf(v)===i)};
try{Object.assign(res,(${layoutProbe})())}catch(err){res.layoutError=String(err)}
const host=window.parent!==window?window.parent.document.body:document.body;host.setAttribute('data-probe',JSON.stringify(res));
},400))</script>`;

// Hausschriften: Auf zeit.de lädt sie die Seite selbst, hier fehlen sie im Markup. Damit die Bilder
// zeigen, wie es dort aussieht, kommen sie vorn dazu, wenn sie im Repo liegen. Eigene @font-face der
// Seite stehen danach und gehen vor.
const FONTS = houseFontFaces((file) => `/zds-fonts/${file}`);
const fontStyle = FONTS.length ? `<style data-zds-fonts>\n${FONTS.join('\n')}\n</style>` : '';

// Paketpfade (node_modules/@zeitonline/zds/dist/…, @zeitonline/zds/dist/…) zeigen auf dieses dist/.
const page = html
	.replace(/(?:\.{1,2}\/)*(?:node_modules\/)?@zeitonline\/zds\/dist\//g, '/dist/')
	.replace(/<head\b[^>]*>/i, (m) => `${m}${fontStyle}`)
	.replace(/<\/body>/i, `${PROBE}</body>`);
const withProbe =
	(/<head\b/i.test(html) ? '' : fontStyle) + (/<\/body>/i.test(html) ? page : `${page}${PROBE}`);

const server = createServer((req, res) => {
	const path = decodeURIComponent((req.url ?? '/').split('?')[0]);
	if (path === '/') return res.writeHead(200, { 'content-type': TYPES['.html'] }).end(withProbe);
	if (path.startsWith('/frame/')) {
		const [w, h = 8000] = path.slice(7).split('/').map(Number);
		return res
			.writeHead(200, { 'content-type': TYPES['.html'] })
			.end(
				`<!doctype html><body style="margin:0;background:#d4d4d4"><iframe src="/" style="width:${w}px;height:${h}px;border:0;display:block"></iframe></body>`
			);
	}
	const file = path.startsWith('/dist/')
		? join(dist, normalize(path.slice(6)))
		: path.startsWith('/zds-fonts/')
			? join(FONTS_DIR, normalize(path.slice(11)))
			: join(baseDir, normalize(path));
	if (!existsSync(file)) return res.writeHead(404).end();
	res
		.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
		.end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(undefined)));
const address = server.address();
const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;

/** @param {string[]} flags @returns {Promise<string>} */
const runChrome = (flags) =>
	new Promise((ok) => {
		let out = '';
		const child = spawn(
			chrome,
			[
				'--headless=new',
				'--disable-gpu',
				'--hide-scrollbars',
				'--no-first-run',
				`--user-data-dir=${join(outDir, '.chrome')}`,
				'--blink-settings=preferredColorScheme=1',
				'--virtual-time-budget=3000',
				...flags
			],
			{ stdio: ['ignore', 'pipe', 'ignore'] }
		);
		const timer = setTimeout(() => child.kill(), 30000);
		child.stdout.on('data', (d) => (out += d));
		child.on('exit', () => {
			clearTimeout(timer);
			ok(out);
		});
	});

mkdirSync(outDir, { recursive: true });
const views = [];
// Das Chrome-Profil ist nur Arbeitsmaterial (rund 10 MB je Aufruf): immer löschen, auch nach einem
// Fehler. Die Bilder und ergebnis.json bleiben.
try {
	for (const width of widths) {
		const narrow = width < 500;
		const url = narrow ? `${base}/frame/${width}` : `${base}/`;
		const windowWidth = narrow ? 500 : width;
		const dom = await runChrome([`--window-size=${windowWidth},1200`, '--dump-dom', url]);
		const raw = /data-probe="([^"]*)"/.exec(dom)?.[1];
		const probe = raw
			? JSON.parse(
					raw
						.replace(/&quot;/g, '"')
						.replace(/&lt;/g, '<')
						.replace(/&gt;/g, '>')
						.replace(/&nbsp;/g, '\u00a0')
						.replace(/&amp;/g, '&')
				)
			: null;
		const height = probe?.height ?? 2000;
		const png = join(outDir, `ansicht-${width}.png`);
		// Schmale Ansicht: Iframe genau so hoch wie die Seite, sonst wird das Bild 8000 px hoch.
		const shotUrl = narrow ? `${base}/frame/${width}/${height}` : url;
		await runChrome([`--window-size=${windowWidth},${height}`, `--screenshot=${png}`, shotUrl]);
		views.push({ width, probe, png: existsSync(png) ? png : null, narrow });
	}
} finally {
	server.close();
	rmSync(join(outDir, '.chrome'), { recursive: true, force: true, maxRetries: 3 });
}
writeFileSync(join(outDir, 'ergebnis.json'), JSON.stringify(views, null, 2));
process.stdout.write(JSON.stringify(views));
