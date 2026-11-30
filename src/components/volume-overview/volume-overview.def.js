// @ts-check
// Markup nach der gespeicherten Seite „Jahrgang 2026“ von zeit.de (27.11.2026). Abweichungen des
// Pakets: Platzhalterbilder statt Titelseiten, das Bild steht direkt in der <figure> (zeit.de lädt
// es per Skript nach und hat im Markup nur ein <noscript>).
import { listItems } from '../../core/instantiate.js';
import { imageSrc } from '../image-src.js';
import { headingLevel } from '../heading-level.js';

const DATES = [
	'25. November 2026',
	'18. November 2026',
	'11. November 2026',
	'4. November 2026',
	'28. Oktober 2026',
	'21. Oktober 2026',
	'14. Oktober 2026',
	'7. Oktober 2026'
];

/** Platzhalter für die Titelseite — das Paket bringt keine Bilder mit. */
const cover = (/** @type {number} */ w, /** @type {number} */ h, /** @type {string} */ text) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><rect width="100%" height="100%" fill="#d8d8d8"/><text x="50%" y="50%" fill="#69696c" font-family="sans-serif" font-size="${Math.round(h / 8)}" text-anchor="middle" dominant-baseline="middle">${text}</text></svg>`
	)}`;

/**
 * Acht Ausgaben, die neueste zuerst.
 * @param {'zeit'|'magazine'} product
 * @param {string[]} [sources]  eigene Titelbilder in derselben Reihenfolge; fehlende bleiben Platzhalter
 */
const teasers = (product, sources = /** @type {string[]} */ ([])) =>
	DATES.map((date, i) => {
		const issue = `${51 - i}/2026`;
		const [w, h] = product === 'magazine' ? [240, 324] : [620, 413];
		const name = product === 'magazine' ? 'ZEITmagazin' : 'Ausgabe';
		return [
			'\t<article class="z-volume-overview__teaser">',
			`\t\t<{headingLevel} class="visually-hidden">${name} ${issue}</{headingLevel}>`,
			`\t\t<a class="z-text-button z-text-button--unpadded z-volume-overview__link" href="https://www.zeit.de/2026/${51 - i}/index">`,
			'\t\t\t<figure class="z-volume-overview__media">',
			`\t\t\t\t<img class="z-volume-overview__media-item" src="${imageSrc(sources[i], cover(w, h, issue), '')}" width="${w}" height="${h}" alt="">`,
			'\t\t\t</figure>',
			`\t\t\t<span class="z-volume-overview__date">${date}</span>`,
			`\t\t\t<p class="z-volume-overview__issue"><strong>${issue}</strong></p>`,
			'\t\t</a>',
			'\t</article>'
		].join('\n');
	}).join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'volume-overview',
	name: 'Volume Overview',
	category: 'Inhalt',
	level: 'organism',
	root: 'z-volume-overview',
	// Fest im Markup, ohne Eigenschaft: die Erscheinungstage der acht Ausgaben. check meldet sie auf fertigen Seiten.
	exampleTexts: DATES,
	extraClasses: [
		'z-volume-overview__teaser',
		'z-volume-overview__link',
		'z-volume-overview__media',
		'z-volume-overview__media-item',
		'z-volume-overview__date',
		'z-volume-overview__issue'
	],
	files: { css: 'volume-overview.css' },
	preview: 'fill',
	template: ['<div class="z-volume-overview{classes}">', '{teasers}', '</div>'].join('\n'),
	// Mit eigenen Titelbildern die Reihe neu bauen; ohne sie gilt die Vorgabe der Auswahl product.
	derive: (values) => {
		const sources = listItems(values.covers);
		return sources.some(Boolean)
			? { teasers: teasers(values.product === 'magazine' ? 'magazine' : 'zeit', sources) }
			: {};
	},
	props: {
		covers: {
			type: 'text',
			aliases: ['imageSrc'],
			list: ['Adresse'],
			default: '',
			description:
				'Titelbilder der acht Ausgaben, neueste zuerst, als Liste von Adressen (["https://…", …] oder mit Semikolon getrennt; https://…, Pfad oder data:image/…). Fehlende oder unsichere Adressen bleiben graue Platzhalter.'
		},
		headingLevel: headingLevel(
			'h3',
			'Ebene der versteckten Überschrift je Ausgabe („Ausgabe 51/2026“): h3 unter dem Bereichstitel des Jahrgangs (h2), h2 direkt unter der Seitenüberschrift.'
		),
		product: {
			type: 'enum',
			default: 'zeit',
			description:
				'DIE ZEIT (zeit): Titelseiten quer (3 : 2). ZEITmagazin (magazine): Titel hoch (240 : 324), kleinere Ausgabennummer, kein Hover-Hintergrund.',
			options: {
				zeit: { label: 'DIE ZEIT', vars: { teasers: teasers('zeit') } },
				magazine: {
					label: 'ZEITmagazin',
					class: 'z-volume-overview--magazine',
					vars: { teasers: teasers('magazine') }
				}
			}
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-volume-overview__link',
			note: 'Hover und Fokus kommen vom Text Button: getönte Fläche hinter der ganzen Ausgabe.'
		}
	},
	rules: [
		{
			id: 'volume-overview/heading',
			fix: '<h3 class="visually-hidden">Ausgabe 51/2026</h3>',
			level: 'warn',
			text: 'Jede Ausgabe hat eine (versteckte) Überschrift mit Namen und Nummer, damit man per Überschriften-Navigation durch die Ausgaben springt.',
			check: ({ byClass, line }) =>
				byClass('z-volume-overview__teaser')
					.filter((el) => !el.querySelector('h2, h3, h4'))
					.map((el) => ({
						rule: 'volume-overview/heading',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: 'Ausgabe ohne Überschrift.',
						suggestion: '<h3 class="visually-hidden">Ausgabe 51/2026</h3>'
					}))
		},
		{
			id: 'volume-overview/link',
			fix: '<a class="z-text-button z-text-button--unpadded z-volume-overview__link" href="…">…</a>',
			level: 'error',
			text: 'Die ganze Ausgabe ist ein Link (Text Button ohne Innenabstand) auf ihre Ausgabenseite.',
			check: ({ byClass, line }) =>
				byClass('z-volume-overview__teaser')
					.filter((el) => !el.querySelector('a.z-volume-overview__link[href]'))
					.map((el) => ({
						rule: 'volume-overview/link',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Ausgabe ohne a.z-volume-overview__link mit href.',
						suggestion:
							'<a class="z-text-button z-text-button--unpadded z-volume-overview__link" href="…">…</a>'
					}))
		}
	],
	related: ['date-picker', 'teaser', 'text-button'],
	anatomy: {
		parts: [
			{
				selector: '.z-volume-overview',
				label: 'Raster',
				text: 'So viele Spalten, wie passen: mindestens 128 px breit, ab 768 px 172 px.',
				properties: ['grid-template-columns', 'gap']
			},
			{
				selector: '.z-volume-overview__media-item',
				label: 'Titelseite',
				text: '3 : 2 mit feiner Linie und kleinem Radius.',
				properties: ['aspect-ratio', 'border', 'border-radius']
			},
			{
				selector: '.z-volume-overview__date',
				label: 'Datum',
				text: 'Erscheinungstag, 14 px, gedämpft.',
				properties: ['color', 'font-size']
			},
			{
				selector: '.z-volume-overview__issue',
				label: 'Ausgabe',
				text: 'Nummer und Jahr, fett, 16 px, ab 768 px 18 px.',
				properties: ['font-size', 'font-weight']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheets (volume-overview.css, centerpage.css) und gespeicherte Seite „Jahrgang 2026“, alles vom 2026-11-27'
	}
};
