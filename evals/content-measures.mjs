// @ts-check
/**
 * Inhaltsmaße: zählt in gespeicherten zeit.de-Seiten, wie lang Texte je Stelle sind (Kicker, Titel,
 * Anriss, Autorenzeile) und wie viele Einträge Listen haben. Daraus entstehen Prüfregeln und
 * realistische Beispieltexte. Liest nur lokale Dateien; zeit.de wird nicht abgerufen.
 *
 *   node evals/content-measures.mjs <ordner-mit-html> [--json] [--out datei]
 *
 * Gezählt wird in Zeichen nach dem Zusammenziehen von Leerraum. Je Stelle: Anzahl, Median, 90 %-Wert,
 * Maximum und das längste Beispiel. Gleiche Texte auf mehreren Seiten zählen einmal.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'node-html-parser';

/** Teile eines Teasers auf zeit.de → Eigenschaft im Paket. */
export const TEASER_PARTS = /** @type {const} */ ({
	'kicker-text': 'kicker',
	title: 'title',
	summary: 'summary',
	author: 'author'
});

const clean = (/** @type {string} */ s) =>
	s
		.replace(/&nbsp;| /g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&quot;/g, '"')
		.replace(/\s+/g, ' ')
		.trim();

/**
 * Variante eines Teasers aus den Klassen der Wurzel: zon-teaser-wide → wide, zon-teaser--news → news.
 * @param {string} cls
 */
export function teaserVariant(cls) {
	const tokens = cls.split(/\s+/);
	const own = tokens.find((t) => /^zon-teaser-[a-z]+$/.test(t) && t !== 'zon-teaser-wrapper');
	if (own) return own.replace('zon-teaser-', '');
	const mod = tokens.find((t) => /^zon-teaser--[a-z-]+$/.test(t));
	return mod ? mod.replace('zon-teaser--', '') : 'standard';
}

/**
 * Texte je Stelle aus einer Seite.
 * @param {string} html
 * @returns {{ place: string, text: string }[]}
 */
export function measurePage(html) {
	const root = parse(html, { blockTextElements: { script: false, style: false } });
	/** @type {{ place: string, text: string }[]} */
	const out = [];
	for (const article of root.querySelectorAll('article')) {
		const cls = article.getAttribute('class') ?? '';
		if (!/\bzon-teaser/.test(cls)) continue;
		const variant = teaserVariant(cls);
		for (const [part, prop] of Object.entries(TEASER_PARTS)) {
			const el = article.querySelector(`[class*="__${part}"]`);
			const text = el ? clean(el.text) : '';
			if (text) out.push({ place: `teaser ${variant} / ${prop}`, text });
		}
	}
	const one = (/** @type {string} */ place, /** @type {string} */ selector) => {
		for (const el of root.querySelectorAll(selector)) {
			const text = clean(el.text);
			if (text) out.push({ place, text });
		}
	};
	one('page-header / title', '.centerpage-header__title, .centerpage-header-rebrush__title');
	one(
		'page-header / introText',
		'.centerpage-header__description, .centerpage-header-rebrush__description'
	);
	one('article-header / title', '.article-heading__title, .article-header__title');
	one('article-header / kicker', '.article-heading__kicker, .article-header__kicker');
	one('article-header / summary', '.summary, .article__summary');
	one('author-header / name', '.author-header__name');
	one('author-list / name', '.author-list__name');
	one('section / title', '.cp-area__headline, .cp-area__title, .headed-meta__headline');
	one('section / kicker', '.headed-meta__kicker');
	one('author-header / role', '.author-header__summary');
	one('author-header / bio', '.author-biography');
	one('author-list / name', '.author-list__item');
	return out;
}

/**
 * Anzahlen je Liste aus einer Seite.
 * @param {string} html
 * @returns {{ place: string, count: number }[]}
 */
export function countPage(html) {
	const root = parse(html, { blockTextElements: { script: false, style: false } });
	/** @type {{ place: string, count: number }[]} */
	const out = [];
	const per = (
		/** @type {string} */ place,
		/** @type {string} */ list,
		/** @type {string} */ item
	) => {
		for (const el of root.querySelectorAll(list)) {
			const count = el.querySelectorAll(item).length;
			if (count) out.push({ place, count });
		}
	};
	per('header / Themen-Links', '.nav__topics, .header__topics, [class*="topicbar"]', 'a');
	per('breadcrumbs / Einträge', '.breadcrumbs, [class*="breadcrumbs__list"]', 'li');
	per('article-tags / Schlagworte', '.article-tags, [class*="article-tags__list"]', 'a');
	per('section / Teaser je Bereich', '.cp-area', 'article');
	per('carousel / Einträge', '[class*="zon-carousel__list"], .zon-carousel', 'article');
	return out;
}

/** @param {number[]} values @param {number} q */
const quantile = (values, q) => {
	const sorted = [...values].sort((a, b) => a - b);
	return sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
};

/**
 * @param {string} dir
 */
export function measure(dir) {
	const files = readdirSync(dir).filter((f) => f.endsWith('.html'));
	/** @type {Map<string, Set<string>>} */
	const texts = new Map();
	/** @type {Map<string, number[]>} */
	const counts = new Map();
	for (const f of files) {
		const html = readFileSync(join(dir, f), 'utf8');
		for (const { place, text } of measurePage(html))
			(texts.get(place) ?? texts.set(place, new Set()).get(place))?.add(text);
		for (const { place, count } of countPage(html))
			(counts.get(place) ?? counts.set(place, []).get(place))?.push(count);
	}
	const lengths = [...texts.entries()]
		.map(([place, set]) => {
			const list = [...set];
			const sizes = list.map((t) => t.length);
			const longest = list.reduce((a, b) => (b.length > a.length ? b : a), '');
			return {
				place,
				n: list.length,
				median: quantile(sizes, 0.5),
				p90: quantile(sizes, 0.9),
				max: Math.max(...sizes),
				longest
			};
		})
		.sort((a, b) => a.place.localeCompare(b.place));
	const lists = [...counts.entries()]
		.map(([place, list]) => ({
			place,
			n: list.length,
			median: quantile(list, 0.5),
			p90: quantile(list, 0.9),
			max: Math.max(...list)
		}))
		.sort((a, b) => a.place.localeCompare(b.place));
	return { pages: files.length, lengths, lists };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
	const argv = process.argv.slice(2);
	const dir = argv.find((a) => !a.startsWith('--') && argv[argv.indexOf(a) - 1] !== '--out');
	const out = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : '';
	if (!dir) {
		console.error(
			'Ordner fehlt: node evals/content-measures.mjs <ordner-mit-html> [--json] [--out datei]'
		);
		process.exit(2);
	}
	const result = measure(resolve(dir));
	const pad = (/** @type {unknown} */ v, /** @type {number} */ n) => String(v).padStart(n);
	const text = argv.includes('--json')
		? JSON.stringify(result, null, '\t')
		: [
				`${result.pages} Seiten. Länge in Zeichen: Anzahl, Median, 90 %, Maximum.`,
				...result.lengths.map(
					(l) =>
						`${l.place.padEnd(34)} ${pad(l.n, 5)} ${pad(l.median, 4)} ${pad(l.p90, 4)} ${pad(l.max, 4)}`
				),
				'',
				'Einträge je Liste: Anzahl Listen, Median, 90 %, Maximum.',
				...result.lists.map(
					(l) =>
						`${l.place.padEnd(34)} ${pad(l.n, 5)} ${pad(l.median, 4)} ${pad(l.p90, 4)} ${pad(l.max, 4)}`
				)
			].join('\n');
	if (out) {
		writeFileSync(out, `${text}\n`);
		console.log(`Geschrieben: ${out}`);
	} else console.log(text);
}
