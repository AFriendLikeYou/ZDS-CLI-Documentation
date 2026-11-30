// @ts-check
// Test-Komponente: zeigt, wie eine neue Komponente ins Paket kommt. Kein Gegenstück
// auf zeit.de oder in Figma — das CSS entsteht hier im Paket.
import { headingLevel } from '../heading-level.js';

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'card',
	name: 'Card',
	category: 'Inhalt',
	level: 'atom',
	root: 'z-card',
	extraClasses: ['z-card__title', 'z-card__link', 'z-card__text'],
	files: { css: 'card.css' },
	template: [
		'<article class="z-card{classes}">',
		'\t<{headingLevel} class="z-card__title"><a class="z-card__link" href="{href}">{title}</a></{headingLevel}>',
		'\t<p class="z-card__text">{text}</p>',
		'</article>'
	].join('\n'),
	props: {
		variant: {
			type: 'enum',
			default: 'default',
			description: 'Fläche der Card: default graue Fläche, outlined heller Grund mit Rahmen.',
			options: {
				default: { label: 'Standard' },
				outlined: { label: 'Mit Rahmen', class: 'z-card--outlined' }
			}
		},
		title: {
			type: 'text',
			default: 'Was heute wichtig ist',
			description: 'Überschrift und Link zugleich: Die ganze Card ist klickbar.'
		},
		headingLevel: headingLevel(
			'h3',
			'Ebene des Titels: h3 unter einem Bereichstitel (h2), h2 direkt unter der Seitenüberschrift.'
		),
		text: {
			type: 'text',
			default: 'Ein kurzer Anriss in höchstens zwei Zeilen.',
			description: 'Anriss unter der Überschrift als reiner Text, höchstens zwei Zeilen.'
		},
		href: {
			type: 'text',
			default: 'https://www.zeit.de/beispiel-artikel',
			description:
				'Ziel des Titellinks (https://… oder Pfad); die ganze Card ist darüber klickbar.',
			internal: true
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-card__link'
		},
		focus: {
			label: 'Focus',
			implemented: true,
			force: [':focus-visible'],
			target: 'z-card__link'
		}
	},
	rules: [
		{
			id: 'card/heading',
			fix: 'Eine Überschrift passender Ebene verwenden: Eigenschaft headingLevel (h2, h3, h4), meist h3.',
			level: 'warn',
			text: 'Der Titel ist eine Überschrift (h2–h6), damit die Überschriften-Navigation die Card findet.',
			check: ({ byClass, line }) =>
				byClass('z-card__title')
					.filter((el) => !/^h[2-6]$/i.test(el.tagName))
					.map((el) => ({
						rule: 'card/heading',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: `.z-card__title auf <${el.tagName.toLowerCase()}>.`,
						suggestion:
							'Eine Überschrift passender Ebene verwenden: Eigenschaft headingLevel (h2, h3, h4), meist h3.'
					}))
		}
	],
	anatomy: {
		parts: [
			{
				selector: '.z-card',
				label: 'Fläche',
				text: 'Hintergrund, Radius und Innenabstand.',
				properties: ['background-color', 'border-radius', 'padding']
			},
			{
				selector: '.z-card__title',
				label: 'Titel',
				text: 'Überschrift; ihr Link spannt sich über die ganze Card.',
				properties: ['font-size', 'line-height']
			},
			{
				selector: '.z-card__text',
				label: 'Anriss',
				text: 'Zurückhaltende Textfarbe, kleiner als der Titel.',
				properties: ['color', 'font-size']
			}
		]
	},
	related: ['button'],
	provenance: { source: 'Test-Komponente, neu im Paket (2026-10-13)' }
};
