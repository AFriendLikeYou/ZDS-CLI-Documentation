// @ts-check
// Markup nach der gespeicherten Startseite von zeit.de (Karussell des ZEIT Shops, 28.11.2026):
// <article class="teaser-shop"> mit Bild, Titel, Text und Knopf in einem Link. Abweichungen des Pakets:
// Klassen auf z-, Platzhalterbild, „Mehr erfahren“ statt „Mehr Erfahren“.

import { IMAGE_SRC_DESCRIPTION, imageSrc } from '../image-src.js';
import { headingLevel } from '../heading-level.js';

const placeholder = (/** @type {number} */ w, /** @type {number} */ h) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#d8d8d8"/></svg>`
	)}`;

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'shop-teaser',
	name: 'Shop Teaser',
	category: 'Inhalt',
	level: 'molecule',
	root: 'z-shop-teaser',
	extraClasses: [
		'z-shop-teaser__link',
		'z-shop-teaser__media',
		'z-shop-teaser__image',
		'z-shop-teaser__info',
		'z-shop-teaser__title',
		'z-shop-teaser__text',
		'z-shop-teaser__button',
		'z-button'
	],
	files: { css: 'shop-teaser.css' },
	template: [
		'<article class="z-shop-teaser{classes}">',
		'\t<a class="z-shop-teaser__link" href="{href}">',
		`\t\t<figure class="z-shop-teaser__media"><img class="z-shop-teaser__image" src="{mediaSrc}" alt="" width="320" height="213" loading="lazy"></figure>`,
		'\t\t<div class="z-shop-teaser__info">',
		'\t\t\t<{headingLevel} class="z-shop-teaser__title">{title}</{headingLevel}>',
		'\t\t\t<p class="z-shop-teaser__text">{text}</p>',
		'\t\t</div>',
		'\t\t<span class="z-shop-teaser__button z-button">{button}</span>',
		'\t</a>',
		'</article>'
	].join('\n'),
	// Eigenes Bild statt des Platzhalters; nur sichere Adressen (image-src.js).
	derive: (values) => ({
		mediaSrc: imageSrc(values.imageSrc, placeholder(320, 213), placeholder(320, 213))
	}),
	props: {
		title: {
			type: 'text',
			example: true,
			default: 'ZEIT Buch-Editionen',
			description:
				'Name des Angebots, wenige Wörter; Überschrift des Teasers, Ebene in headingLevel.'
		},
		headingLevel: headingLevel(
			'h3',
			'Ebene des Titels: h3 unter einem Bereichstitel (h2), h2 direkt unter der Seitenüberschrift.'
		),
		text: {
			type: 'text',
			example: true,
			default: 'Zwölf Romane in einer Edition, ausgewählt von der Redaktion.',
			description: 'Ein, zwei Sätze zum Angebot als reiner Text: was man bekommt.'
		},
		button: {
			type: 'text',
			default: 'Mehr erfahren',
			description: 'Text des Knopfs; der ganze Teaser ist ein Link, der Knopf zeigt nur, wohin.'
		},
		href: {
			type: 'text',
			example: true,
			default: 'https://shop.zeit.de/',
			description: 'Seite des Angebots im Shop (https://… oder Pfad), Ziel des ganzen Teasers.'
		},
		imageSrc: {
			type: 'text',
			default: '',
			description: `${IMAGE_SRC_DESCRIPTION} Hier das Produktbild; es schmückt nur (alt=""), den Namen trägt der Titel.`
		}
	},
	states: { default: { label: 'Ruhe', implemented: true } },
	rules: [],
	related: ['carousel', 'kiosk-item', 'teaser'],
	anatomy: {
		parts: [
			{
				selector: '.z-shop-teaser',
				label: 'Karte',
				text: 'Rahmen in border-70, Ecken 4 px; Bild 3:2 oben, darunter Titel 16 px, Text 14 px, Knopf unten.',
				properties: ['border', 'border-radius']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (centerpage.css, .teaser-shop) und gespeicherte Startseite, alles vom 2026-11-28'
	}
};
