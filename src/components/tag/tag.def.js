// @ts-check
// Nach Figma gebaut (Tag 643:673); das echte zeit.de-Markup lag nicht vor.

/** Icon mit Fläche (audio, kein z-icon-stroke): schmückend, der Name steckt im versteckten Text daneben. */
const ICON =
	'<svg class="svg-symbol z-icon z-tag__icon" aria-hidden="true"><use href="#svg-audio"></use></svg>';

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'tag',
	name: 'Tag',
	category: 'Inhalt',
	level: 'atom',
	root: 'z-tag',
	extraClasses: ['z-tag__text', 'z-tag__icon'],
	files: { css: 'tag.css' },
	template: '<span class="z-tag{classes}">{symbol}<span class="z-tag__text">{label}</span></span>',
	props: {
		label: {
			type: 'text',
			default: 'Podcast',
			description:
				'Das Wort auf dem Tag, kurz und ohne Satzzeichen. Beim Icon-Tag ist es nur für Screenreader sichtbar und beschreibt, was das Icon bedeutet.'
		},
		type: {
			type: 'enum',
			default: 'label',
			figma: 'Type',
			description:
				'label: Tag mit Wort. icon: runder Tag nur mit Icon; das Wort aus label bleibt für Screenreader im Markup.',
			options: {
				label: { label: 'Label', figma: 'Label', vars: { symbol: '' } },
				icon: { label: 'Icon', figma: 'Icon', class: 'z-tag--icon', vars: { symbol: ICON } }
			}
		},
		style: {
			type: 'enum',
			default: 'default',
			figma: 'Style',
			description:
				'default: hellgrau für Flächen ohne Bild; translucent: durchscheinend (dunkel mit Weiß) für Tags auf Bildern.',
			options: {
				default: { label: 'Standard', figma: 'Default' },
				translucent: { label: 'Durchscheinend', figma: 'Translucent', class: 'z-tag--translucent' }
			}
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'tag/name',
			fix: '<span class="z-tag__text">Podcast</span> neben das Icon setzen.',
			level: 'error',
			text: 'Ein Tag mit nur einem Icon braucht einen Namen für Screenreader: den Text in .z-tag__text.',
			check: ({ byClass, line }) =>
				byClass('z-tag--icon')
					.filter((el) => !el.textContent.trim())
					.map((el) => ({
						rule: 'tag/name',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Icon-Tag ohne Text: Screenreader sagen nichts.',
						suggestion: '<span class="z-tag__text">Podcast</span> neben das Icon setzen.'
					}))
		},
		{
			id: 'tag/keine-aktion',
			fix: '<span class="z-tag"><span class="z-tag__text">Podcast</span></span>',
			level: 'error',
			text: 'Ein Tag ist nur eine Markierung: kein Link und kein Button. Für Schlagwörter mit Ziel das Topic nehmen.',
			check: ({ byClass, line }) =>
				byClass('z-tag')
					.filter((el) => ['a', 'button'].includes(el.tagName.toLowerCase()))
					.map((el) => ({
						rule: 'tag/keine-aktion',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: `.z-tag auf <${el.tagName.toLowerCase()}>: Ein Tag löst nichts aus.`,
						suggestion: '<span class="z-tag"><span class="z-tag__text">Podcast</span></span>'
					}))
		}
	],
	related: ['topic', 'page-shortcut'],
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=643-673'
	},
	anatomy: {
		parts: [
			{
				selector: '.z-tag',
				label: 'Kapsel',
				text: 'Voll gerundet, 30 px hoch; hellgrau oder durchscheinend dunkel.',
				properties: ['background-color', 'border-radius', 'height', 'padding']
			},
			{
				selector: '.z-tag',
				target: 'text',
				label: 'Beschriftung',
				text: 'Ein Wort in 14 px, grau (Standard) oder weiß (durchscheinend).',
				properties: ['color', 'font-size', 'line-height']
			}
		]
	},
	provenance: {
		source:
			'Nach Figma (ZDS, Tag 643:673), 25.11.2026; zeit.de-CSS lag nicht vor, Abgleich mit zeit.de offen'
	}
};
