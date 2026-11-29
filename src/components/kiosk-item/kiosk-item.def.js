// @ts-check
// Markup nach der gespeicherten Startseite von zeit.de (Karussell „Jetzt für Sie am Kiosk“, 28.11.2026):
// <article class="zon-printkiosk"> mit Titelseite und Name. Abweichungen des Pakets: Klassen auf z-,
// Platzhalter statt Titelseite, h3 statt h4, alt mit dem Namen des Hefts.

const placeholder = (/** @type {number} */ w, /** @type {number} */ h) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#d8d8d8"/></svg>`
	)}`;

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'kiosk-item',
	name: 'Kiosk Item',
	category: 'Inhalt',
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
		`\t\t<figure class="z-kiosk-item__media"><img class="z-kiosk-item__image" src="${placeholder(196, 245)}" alt="Titelseite {title}" width="196" height="245" loading="lazy"></figure>`,
		'\t\t<h3 class="z-kiosk-item__title">{title}</h3>',
		'\t</a>',
		'</article>'
	].join('\n'),
	props: {
		title: { type: 'text', default: 'ZEIT GESCHICHTE', description: 'Name des Hefts.' },
		href: {
			type: 'text',
			default: 'https://abo.zeit.de/zg-testen',
			description: 'Ziel: Shop oder Abo des Hefts.'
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
