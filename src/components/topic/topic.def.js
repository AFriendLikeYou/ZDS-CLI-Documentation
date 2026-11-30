// @ts-check
/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'topic',
	name: 'Topic',
	category: 'Navigation',
	level: 'atom',
	root: 'z-topic',
	files: { css: 'topic.css' },
	template: '<a class="z-topic{classes}" href="{href}" rel="tag">{label}</a>',
	props: {
		label: {
			type: 'text',
			default: 'Kaschmir',
			description: 'Das Schlagwort — kurz, damit es nicht umbricht.'
		},
		href: {
			type: 'text',
			example: true,
			default: 'https://www.zeit.de/thema/kaschmir',
			description:
				'Adresse der Themenseite (https://… oder Pfad), meist https://www.zeit.de/thema/<thema>.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true, figma: 'Default' },
		hover: { label: 'Hover', implemented: true, force: [':hover'], figma: 'Hover' },
		focus: {
			label: 'Focus',
			implemented: true,
			force: [':focus', ':focus-visible'],
			figma: 'Focused',
			note: 'Figma zeichnet den Fokus als 1,5-px-Rahmen in Fokusblau; zeit.de setzt einen 2-px-Umriss außen.'
		}
	},
	rules: [
		{
			id: 'topic/link',
			fix: '<a class="z-topic" href="/thema/…" rel="tag">…</a>',
			level: 'error',
			text: 'Ein Topic führt immer auf eine Themenseite: ein <a href>, kein <button> und kein <span>.',
			check: ({ byClass, line }) =>
				byClass('z-topic')
					.filter((el) => el.tagName.toLowerCase() !== 'a' || !el.getAttribute('href'))
					.map((el) => ({
						rule: 'topic/link',
						level: 'error',
						line: line(el),
						message: `.z-topic auf <${el.tagName.toLowerCase()}>${el.tagName.toLowerCase() === 'a' ? ' ohne href' : ''}: Hover und Fokus greifen nur an a.z-topic.`,
						suggestion: '<a class="z-topic" href="/thema/…" rel="tag">…</a>'
					}))
		},
		{
			id: 'topic/rel',
			fix: 'rel="tag" ergänzen.',
			level: 'warn',
			text: 'Topics tragen rel="tag" — so erkennen Suchmaschinen und Hilfsmittel sie als Schlagwort.',
			check: ({ byClass, line }) =>
				byClass('z-topic')
					.filter(
						(el) =>
							el.tagName.toLowerCase() === 'a' &&
							!(el.getAttribute('rel') ?? '').split(/\s+/).includes('tag')
					)
					.map((el) => ({
						rule: 'topic/rel',
						level: 'warn',
						line: line(el),
						message: 'Topic ohne rel="tag".',
						suggestion: 'rel="tag" ergänzen.'
					}))
		}
	],
	related: ['text-button'],
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=1651-3962',
		stateProp: 'State'
	},
	anatomy: {
		parts: [
			{
				selector: '.z-topic',
				label: 'Rahmen',
				text: 'Dünne Linie mit kleinem Radius — die Marke füllt sich erst beim Hover.',
				properties: ['border', 'border-radius', 'padding']
			},
			{
				selector: '.z-topic',
				target: 'text',
				label: 'Schlagwort',
				text: 'Gedämpfte Schrift, einzeilig.',
				properties: ['color', 'font-size', 'line-height', 'white-space']
			}
		]
	},
	provenance: { source: 'zeit.de-Stylesheet (base.css), wörtlich übernommen am 2026-10-02' }
};
