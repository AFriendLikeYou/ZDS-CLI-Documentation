// @ts-check
// Markup nach der gespeicherten Startseite von zeit.de (Karussell „Jetzt für Sie am Kiosk“, 28.11.2026):
// <article class="zon-printkiosk"> mit Titelseite und Name. Abweichungen des Pakets: Klassen auf z-,
// Platzhalter statt Titelseite, h3 statt h4, alt mit dem Namen des Hefts.

import { IMAGE_SRC_DESCRIPTION, imageSrc } from '../image-src.js';
import { headingLevel } from '../heading-level.js';

const placeholder = (/** @type {number} */ w, /** @type {number} */ h) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#d8d8d8"/></svg>`
	)}`;

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'kiosk-item',
	name: 'Kiosk Item',
	category: 'Inhalt',
	level: 'molecule',
	root: 'z-kiosk-item',
	extraClasses: [
		'z-kiosk-item__link',
		'z-kiosk-item__media',
		'z-kiosk-item__image',
		'z-kiosk-item__title'
	],
	files: { css: 'kiosk-item.css' },
	template: [
		'<article class="z-kiosk-item{classes}">',
		'\t<a class="z-kiosk-item__link" href="{href}">',
		`\t\t<figure class="z-kiosk-item__media"><img class="z-kiosk-item__image" src="{mediaSrc}" alt="Titelseite {title}" width="196" height="245" loading="lazy"></figure>`,
		'\t\t<{headingLevel} class="z-kiosk-item__title">{title}</{headingLevel}>',
		'\t</a>',
		'</article>'
	].join('\n'),
	// Eigenes Bild statt des Platzhalters; nur sichere Adressen (image-src.js).
	derive: (values) => ({
		mediaSrc: imageSrc(values.imageSrc, placeholder(196, 245), placeholder(196, 245))
	}),
	props: {
		title: {
			type: 'text',
			example: true,
			default: 'ZEIT GESCHICHTE',
			description:
				'Name des Hefts, wie er auf dem Titel steht (etwa „ZEIT GESCHICHTE“); Überschrift unter dem Titelbild, Ebene in headingLevel.'
		},
		headingLevel: headingLevel(
			'h3',
			'Ebene des Titels: h3 unter dem Bereichstitel des Kiosks (h2), h2 direkt unter der Seitenüberschrift.'
		),
		href: {
			type: 'text',
			example: true,
			default: 'https://abo.zeit.de/zg-testen',
			description: 'Ziel des ganzen Eintrags (https://… oder Pfad): Shop- oder Abo-Seite des Hefts.'
		},
		imageSrc: {
			type: 'text',
			default: '',
			description: `${IMAGE_SRC_DESCRIPTION} Hier die Titelseite des Hefts; den alt-Text bildet das Paket aus title.`
		}
	},
	states: { default: { label: 'Ruhe', implemented: true } },
	rules: [],
	related: ['carousel', 'shop-teaser', 'teaser'],
	anatomy: {
		parts: [
			{
				selector: '.z-kiosk-item__media',
				label: 'Titelseite',
				text: 'Hochformat 4:5, das Heft ganz zu sehen (object-fit contain).',
				properties: ['aspect-ratio']
			},
			{
				selector: '.z-kiosk-item__title',
				label: 'Name',
				text: '12 px, mittig, 8 px Abstand.',
				properties: ['font-size', 'text-align']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (centerpage.css, .zon-printkiosk, .zon-teaser__media--desktop-tile) und gespeicherte Startseite, alles vom 2026-11-28'
	}
};
