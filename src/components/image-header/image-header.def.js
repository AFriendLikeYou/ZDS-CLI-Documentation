// @ts-check
// Markup nach der gespeicherten Newsletter-Seite von zeit.de (28.11.2026). Abweichung des Pakets:
// Platzhalterbild.

import { IMAGE_SRC_DESCRIPTION, imageSrc } from '../image-src.js';

const placeholder = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="600" viewBox="0 0 1500 600"><rect width="100%" height="100%" fill="#8c8c8c"/></svg>'
)}`;

const MEDIA = [
	'\t<figure class="z-image-header__media">',
	'\t\t<div class="z-image-header__media-container z-variant--mobile-cinema z-variant--desktop-cinema">',
	`\t\t\t<img class="z-image-header__media-item" src="{mediaSrc}" width="1500" height="600" alt="{imageAlt}">`,
	'\t\t</div>',
	'\t</figure>',
	''
].join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'image-header',
	name: 'Image Header',
	category: 'Inhalt',
	level: 'organism',
	root: 'z-image-header',
	extraClasses: [
		'z-image-header--has-image',
		'z-image-header--tiemann',
		'z-image-header__media',
		'z-image-header__media-container',
		'z-image-header__media-item',
		'z-image-header__heading',
		'z-image-header__kicker',
		'z-image-header__title'
	],
	files: { css: 'image-header.css' },
	preview: 'fill',
	template: [
		'<header class="z-image-header{classes}">',
		'{media}\t<h1 class="z-image-header__heading">',
		'\t\t<span class="z-image-header__kicker">{kicker}</span><span class="visually-hidden">: </span><span class="z-image-header__title">{title}</span>',
		'\t</h1>',
		'</header>'
	].join('\n'),
	// Eigenes Bild statt des Platzhalters; nur sichere Adressen (image-src.js).
	derive: (values) => ({ mediaSrc: imageSrc(values.imageSrc, placeholder, placeholder) }),
	props: {
		image: {
			type: 'boolean',
			default: true,
			description:
				'Mit Bild: Bild im Format 5:2 über die ganze Breite, abgedunkelt, Titel weiß darauf. Ohne Bild: nur die zentrierte Überschrift.',
			class: 'z-image-header--has-image',
			vars: { media: ['', MEDIA] }
		},
		tiemann: {
			type: 'boolean',
			default: false,
			description:
				'Titel in Tiemann Schmal statt Tablet Gothic (zeit.de: Seiten mit .main--tiemann, etwa Magazin-Übersichten).',
			class: 'z-image-header--tiemann'
		},
		kicker: {
			type: 'text',
			default: '',
			description:
				'Spitzmarke über dem Titel; leer lassen, wenn es keine gibt (wie auf der Newsletter-Seite).'
		},
		title: {
			type: 'text',
			default: 'Newsletter',
			description:
				'Titel der Seite, wenige Wörter; zusammen mit der Spitzmarke kicker die h1 der Seite.'
		},
		imageSrc: {
			type: 'text',
			default: '',
			description: IMAGE_SRC_DESCRIPTION
		},
		imageAlt: {
			type: 'text',
			default: '',
			description: 'Alternativtext; leer, wenn das Bild nur Stimmung macht (wie auf zeit.de).'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'image-header/h1',
			fix: 'Kicker und Titel in <h1 class="z-image-header__heading"> schreiben.',
			level: 'error',
			text: 'Der Titel ist die h1 der Seite.',
			check: ({ byClass, line }) =>
				byClass('z-image-header__heading')
					.filter((el) => el.tagName.toLowerCase() !== 'h1')
					.map((el) => ({
						rule: 'image-header/h1',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: `.z-image-header__heading auf <${el.tagName.toLowerCase()}>.`,
						suggestion: 'Kicker und Titel in <h1 class="z-image-header__heading"> schreiben.'
					}))
		}
	],
	related: ['page-header', 'article-header'],
	anatomy: {
		values: { image: true },
		parts: [
			{
				selector: '.z-image-header__media-container',
				label: 'Bild',
				text: 'Format 5:2, über die ganze Breite, mit 30 % Schwarz abgedunkelt.',
				properties: ['aspect-ratio']
			},
			{
				selector: '.z-image-header__title',
				label: 'Titel',
				text: 'Weiß, 34 px, ab 768 px 42 px, unten mittig im Bild.',
				properties: ['font-size', 'color']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (centerpage.css, Block .header-image) und gespeicherte Newsletter-Seite, beides vom 2026-11-28'
	}
};
