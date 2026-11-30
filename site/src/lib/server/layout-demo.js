/**
 * Darstellungen für die Layout-Bausteine. Grid, Stack, Section und Page zeigen ohne Inhalt nichts;
 * hier bekommen sie nummerierte Platzhalter, gebaut mit `instantiate` und `nest` aus dem Paket,
 * damit die Bilder dasselbe Markup und CSS zeigen, das auch Agenten bekommen.
 */
import { instantiate, nest } from '@zeitonline/zds/instantiate';
import tokenList from '@zeitonline/zds/dist/tokens.json';
import { findComponent, renderable } from './data.js';

/** @param {string} slug @param {Record<string, unknown>} [values] */
const render = (slug, values = {}) =>
	instantiate(/** @type {any} */ (renderable(findComponent(slug))), values);

/** @param {number} n @param {string} [label] */
const box = (n, label = String(n)) => `<div class="layout-demo__box">${label}</div>`;
/** @param {number} count */
const boxes = (count) => Array.from({ length: count }, (_, i) => box(i + 1));

/** Wie viele Platzhalter je Aufteilung des Grids zeigen, was sie macht. */
const GRID_COUNT = {
	halves: 2,
	'narrow-wide': 2,
	'wide-narrow': 2,
	featured: 3,
	auto: 6,
	'auto-narrow': 8
};

/** @param {string} slug */
const optionsOf = (slug, prop) => {
	const p = findComponent(slug)?.props?.[prop];
	return p?.type === 'enum' ? Object.entries(p.options) : [];
};

/**
 * @param {string} slug
 * @returns {{ kind: 'variants', items: { label: string, value: string, html: string }[] } | { kind: 'measures', html: string, values: { name: string, value: string, text: string }[] } | null}
 */
export function layoutDemo(slug) {
	if (slug === 'grid')
		return {
			kind: 'variants',
			items: optionsOf('grid', 'columns').map(([value, o]) => ({
				label: o.label,
				value,
				html: nest(render('grid', { columns: value }), boxes(GRID_COUNT[value] ?? 3))
			}))
		};
	if (slug === 'stack')
		return {
			kind: 'variants',
			items: optionsOf('stack', 'gap').map(([value, o]) => ({
				label: o.label,
				value,
				html: nest(render('stack', { gap: value, stretch: true }), boxes(3))
			}))
		};
	if (slug === 'page' || slug === 'section' || slug === 'page-header') {
		const value = (/** @type {string} */ name) =>
			tokenList.find((t) => t.name === name)?.light ?? '';
		const sections = [1, 2].map((n) =>
			nest(render('section', { title: `Abschnitt ${n}`, headingId: `demo-${n}` }), [
				box(n, 'Inhaltsbreite')
			])
		);
		// Maßstäbliches Schema: was bei 1280 und 360 px vom Bildschirm übrig bleibt (rem × 16).
		const px = (/** @type {string} */ name) => parseFloat(value(name)) * 16;
		const screens = [1280, 768, 360].map((width) => {
			const gap = width >= 768 ? 32 : 16; // --z-gap: 1rem, ab 48em 2rem (layout.css)
			return {
				width,
				gap,
				page: Math.min(px('--z-ds-page-width'), width),
				content: Math.min(px('--z-ds-content-width'), width - 2 * gap)
			};
		});
		return {
			kind: 'measures',
			screens,
			html: nest(render('page', { withFooter: false }), sections),
			values: [
				{
					name: '--z-ds-page-width',
					value: value('--z-ds-page-width'),
					text: 'Seitenrahmen (Page): so breit wird die Seite höchstens.'
				},
				{
					name: '--z-ds-content-width',
					value: value('--z-ds-content-width'),
					text: 'Inhaltsbreite (Section): Überschriften, Teaser und Text stehen darin, mittig.'
				},
				{
					name: '--z-gap',
					value: `${value('--z-gap')}, ab 48em 2rem`,
					text: 'Seitenrand links und rechts, solange die Seite schmaler ist als der Rahmen.'
				},
				{
					name: '--z-ds-space-teaser',
					value: `${value('--z-ds-space-teaser')}, ab 48em 3,5rem`,
					text: 'Abstand zwischen zwei Abschnitten, mit einer Linie in der Mitte.'
				}
			]
		};
	}
	return null;
}
