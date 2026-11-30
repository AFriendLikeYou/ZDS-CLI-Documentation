// @ts-check
// Markup nach dem gespeicherten Podcast-Artikel von zeit.de (Bildergalerie, 28.11.2026):
// <figure class="gallery__media"> mit Bild und Bildunterschrift. Abweichungen des Pakets: Platzhalterbild,
// Klassen auf z- (.gallery__media → .z-gallery-image, .figure__caption → .z-gallery-image__caption),
// ohne Nachladen per <noscript>.

import { IMAGE_SRC_DESCRIPTION, imageSrc } from '../image-src.js';

const placeholder = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="666" viewBox="0 0 1000 666"><rect width="100%" height="100%" fill="#d8d8d8"/></svg>'
)}`;

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'gallery-image',
	name: 'Gallery Image',
	category: 'Medien',
	level: 'molecule',
	root: 'z-gallery-image',
	extraClasses: [
		'z-gallery-image__container',
		'z-gallery-image__item',
		'z-gallery-image__caption',
		'z-gallery-image__text',
		'z-gallery-image__copyright'
	],
	files: { css: 'gallery-image.css' },
	preview: 'fill',
	template: [
		'<figure class="z-gallery-image{classes}">',
		`\t<div class="z-gallery-image__container"><img class="z-gallery-image__item" src="{mediaSrc}" width="1000" height="666" alt="{alt}" decoding="async"></div>`,
		'\t<figcaption class="z-gallery-image__caption">{captionText}<span class="z-gallery-image__copyright">© {copyright}</span></figcaption>',
		'</figure>'
	].join('\n'),
	// Eigenes Bild statt des Platzhalters; nur sichere Adressen (image-src.js).
	derive: (values) => ({ mediaSrc: imageSrc(values.imageSrc, placeholder, placeholder) }),
	props: {
		withText: {
			type: 'boolean',
			default: false,
			description:
				'Mit Bildunterschrift vor dem Copyright. Auf zeit.de haben Galeriebilder oft nur das Copyright (der Text bleibt leer).',
			vars: {
				captionText: ['', '<span class="z-gallery-image__text">{caption}</span> ']
			}
		},
		caption: {
			type: 'text',
			onlyWith: 'withText',
			example: true,
			default: 'Olli Dittrich im Studio von „Alles gesagt?“.',
			description: 'Bildunterschrift, nur mit withText. Ein Satz, was das Bild zeigt.'
		},
		copyright: {
			type: 'text',
			example: true,
			default: 'Alena Schmick für DIE ZEIT',
			description: 'Urheber des Bildes, ohne ©; das Zeichen setzt die Komponente.'
		},
		imageSrc: {
			type: 'text',
			default: '',
			description: IMAGE_SRC_DESCRIPTION
		},
		alt: {
			type: 'text',
			example: true,
			default: 'Olli Dittrich lacht in ein Mikrofon',
			description:
				'Was das Bild zeigt, für Screenreader. zeit.de setzt hier den Titel des Artikels; besser ist eine Beschreibung je Bild.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'gallery-image/copyright',
			fix: 'Das Copyright in die Bildunterschrift setzen: <span class="z-gallery-image__copyright">© …</span>.',
			level: 'warn',
			text: 'Jedes Bild der Galerie nennt seinen Urheber.',
			check: ({ byClass, line }) =>
				byClass('z-gallery-image')
					.filter((f) => !f.querySelector('.z-gallery-image__copyright'))
					.map((f) => ({
						rule: 'gallery-image/copyright',
						level: /** @type {const} */ ('error'),
						line: line(f),
						message: 'Galeriebild ohne Copyright.',
						suggestion:
							'Das Copyright in die Bildunterschrift setzen: <span class="z-gallery-image__copyright">© …</span>.'
					}))
		}
	],
	related: ['carousel', 'article-header'],
	anatomy: {
		parts: [
			{
				selector: '.z-gallery-image__item',
				label: 'Bild',
				text: 'Höchstens 38,75 rem hoch und so breit wie der Platz; Hochformate stehen mittig.',
				properties: ['max-height', 'max-width']
			},
			{
				selector: '.z-gallery-image__caption',
				label: 'Bildunterschrift',
				text: '14 px in text-70, das Copyright in text-55; so breit wie das Bild, ab 48em höchstens 41,25 rem.',
				properties: ['font-size', 'color', 'max-width']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheets (zon-carousel.css [variant=gallery], content.css .figure__caption) und gespeicherter Podcast-Artikel, alles vom 2026-11-28'
	}
};
