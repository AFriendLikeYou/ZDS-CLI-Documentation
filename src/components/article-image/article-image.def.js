// @ts-check
// Markup nach dem gespeicherten Podcast-Artikel von zeit.de (Bild im Text, 28.11.2026):
// <figure class="article__media article__item u-apart variant variant--wide">. Abweichungen des Pakets:
// Platzhalterbild, Klassen auf z- (.article__media → .z-article-image, .figure__caption →
// .z-article-image__caption), ohne Nachladen per <noscript>. Die Breite regelt der Artikel
// (z-article__item--wide, --large, --rimless).
import { IMAGE_SRC_DESCRIPTION, imageSrc } from '../image-src.js';

const placeholder = (/** @type {number} */ w, /** @type {number} */ h) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#d8d8d8"/></svg>`
	)}`;

const img = (/** @type {number} */ w, /** @type {number} */ h) =>
	`<img class="z-article-image__item" src="{mediaSrc}" width="${w}" height="${h}" alt="{alt}" decoding="async">`;

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'article-image',
	name: 'Article Image',
	category: 'Inhalt',
	level: 'molecule',
	root: 'z-article-image',
	extraClasses: [
		'z-article-image--wide',
		'z-article-image--super',
		'z-article-image--square',
		'z-article-image--portrait',
		'z-article-image--small',
		'z-article-image--extra-small',
		'z-article-image__container',
		'z-article-image__item',
		'z-article-image__caption',
		'z-article-image__text',
		'z-article-image__copyright',
		'z-article__item--wide',
		'z-article__item--large',
		'z-article__item--rimless'
	],
	files: { css: 'article-image.css' },
	preview: 'fill',
	template: [
		'<figure class="z-article-image{classes}">',
		'\t<div class="z-article-image__container">{image}</div>',
		'\t<figcaption class="z-article-image__caption">{captionText}<span class="z-article-image__copyright">© {copyright}</span></figcaption>',
		'</figure>'
	].join('\n'),
	// Eigenes Bild statt des Platzhalters, den das Format mitbringt.
	derive: (values) => {
		const src = imageSrc(values.imageSrc, '', placeholder(822, 462));
		return src ? { mediaSrc: src } : {};
	},
	props: {
		format: {
			type: 'enum',
			default: 'wide',
			description:
				'Seitenverhältnis des Bildes (zeit.de variant--…): Wide 16:9 (wide), Super 3:2 (super), Quadrat 1:1 (square), Hochformat 3:4 (portrait). Das Bild füllt das Format und wird beschnitten.',
			options: {
				wide: {
					label: 'Wide 16:9',
					class: 'z-article-image--wide',
					vars: { image: img(822, 462), mediaSrc: placeholder(822, 462) }
				},
				super: {
					label: 'Super 3:2',
					class: 'z-article-image--super',
					vars: { image: img(822, 548), mediaSrc: placeholder(822, 548) }
				},
				square: {
					label: 'Quadrat',
					class: 'z-article-image--square',
					vars: { image: img(660, 660), mediaSrc: placeholder(660, 660) }
				},
				portrait: {
					label: 'Hochformat',
					class: 'z-article-image--portrait',
					vars: { image: img(660, 880), mediaSrc: placeholder(660, 880) }
				}
			}
		},
		width: {
			type: 'enum',
			default: 'column',
			description:
				'Breite im Artikel. Textspalte (column): 41,25 rem wie die Absätze. Wide: 55,75 rem. Large: 62,5 rem. Klein (small) und Sehr klein (extraSmall): in der Textspalte mit Rand links und rechts (40 px, ab 48em 80 px; 60, ab 48em 160 px), für Hochformate und Porträts. Die Klassen wide und large gehören zum Article.',
			options: {
				column: { label: 'Textspalte' },
				wide: { label: 'Wide', class: 'z-article__item--wide' },
				large: { label: 'Large', class: 'z-article__item--large' },
				small: { label: 'Klein', class: 'z-article-image--small' },
				extraSmall: { label: 'Sehr klein', class: 'z-article-image--extra-small' }
			}
		},
		rimless: {
			type: 'boolean',
			default: false,
			description:
				'Auf dem Handy randlos bis an die Kanten (zeit.de --rimless), ab 48em in der gewählten Breite. Oft zusammen mit width=wide. Die Klasse gehört zum Article.',
			class: 'z-article__item--rimless'
		},
		withText: {
			type: 'boolean',
			default: false,
			description:
				'Mit Bildunterschrift unter dem Bild. Ohne liegt nur das Copyright als kleines Schild unten links auf dem Bild (wie zeit.de, wenn der Text fehlt).',
			vars: { captionText: ['', '<span class="z-article-image__text">{caption}</span> '] }
		},
		caption: {
			type: 'text',
			onlyWith: 'withText',
			example: true,
			default: 'Olli Dittrich bei der Aufnahme von „Alles gesagt?“ in Hamburg.',
			description: 'Bildunterschrift, nur mit withText. Ein, zwei Sätze, was das Bild zeigt.'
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
			default: 'Olli Dittrich sitzt lachend vor einem Mikrofon',
			description:
				'Was das Bild zeigt, für Screenreader. zeit.de setzt hier den Titel des Artikels; besser ist eine Beschreibung des Bildes.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'article-image/copyright',
			fix: 'Das Copyright in die Bildunterschrift setzen: <span class="z-article-image__copyright">© …</span>.',
			level: 'warn',
			text: 'Jedes Bild im Text nennt seinen Urheber.',
			check: ({ byClass, line }) =>
				byClass('z-article-image')
					.filter((f) => !f.querySelector('.z-article-image__copyright'))
					.map((f) => ({
						rule: 'article-image/copyright',
						level: /** @type {const} */ ('error'),
						line: line(f),
						message: 'Bild im Text ohne Copyright.',
						suggestion:
							'Das Copyright in die Bildunterschrift setzen: <span class="z-article-image__copyright">© …</span>.'
					}))
		}
	],
	related: ['article', 'gallery-image', 'article-header'],
	anatomy: {
		parts: [
			{
				selector: '.z-article-image__container',
				label: 'Bild',
				text: 'Im gewählten Format, so breit wie der Platz im Artikel; 48 px Abstand oben und unten.',
				properties: ['aspect-ratio', 'width']
			},
			{
				selector: '.z-article-image__caption',
				label: 'Bildunterschrift',
				text: '14 px in text-70, Copyright in text-55, ab 48em höchstens 41,25 rem. Nur Copyright: 12 px weiß auf einem unscharfen Schild unten links im Bild.',
				properties: ['font-size', 'color', 'max-width']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheets (content.css: .article__media, .article__item, .figure__caption, .variant--…; base.css: .u-apart) und gespeicherter Podcast-Artikel, alles vom 2026-11-28'
	}
};
