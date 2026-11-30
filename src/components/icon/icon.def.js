// @ts-check
/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'icon',
	name: 'Icon',
	category: 'Medien',
	level: 'atom',
	root: 'z-icon',
	extraClasses: ['z-icon-stroke'],
	files: { css: 'icon.css' },
	// Wie auf zeit.de: Symbol aus dem Sprite (dist/icons-sprite.svg), schmückend versteckt.
	template:
		'<svg class="svg-symbol z-icon{classes}" aria-hidden="true"><use href="#svg-{name}"></use></svg>',
	props: {
		name: {
			type: 'text',
			default: 'bookmark',
			description: 'Name des Icons aus @zeitonline/icons (Übersicht unter Grundlagen › Icons).'
		},
		stroke: {
			type: 'boolean',
			default: true,
			description: 'Linien-Icon: Farbe aus der Textfarbe, Strichstärke 1,5px.',
			class: 'z-icon-stroke'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'icon/a11y',
			fix: 'Schmückend: aria-hidden="true". Allein stehend mit Bedeutung: role="img" aria-label="…".',
			level: 'error',
			text: 'Ein Icon ist entweder schmückend (aria-hidden="true") oder trägt Bedeutung (role="img" mit aria-label).',
			check: ({ root, line }) =>
				root
					.querySelectorAll('svg')
					.filter((el) => /(^|\s)z-icon(-stroke)?(\s|$)/.test(el.getAttribute('class') ?? ''))
					.filter(
						(el) =>
							el.getAttribute('aria-hidden') !== 'true' &&
							!(el.getAttribute('role') === 'img' && el.getAttribute('aria-label'))
					)
					.map((el) => ({
						rule: 'icon/a11y',
						level: 'error',
						line: line(el),
						message:
							'Icon ohne Entscheidung: Screenreader lesen es als leere Grafik vor oder überspringen es unvorhersehbar.',
						suggestion:
							'Schmückend: aria-hidden="true". Allein stehend mit Bedeutung: role="img" aria-label="…".'
					}))
		}
	],
	related: ['text-button'],
	anatomy: {
		parts: [
			{
				selector: '.z-icon',
				label: 'Icon',
				text: 'Feste Größe 18 × 18; Linien-Icons folgen der Textfarbe.',
				properties: ['height', 'width']
			}
		]
	},
	provenance: {
		source: 'zeit.de-Stylesheet (base.css) und @zeitonline/icons, übernommen am 2026-10-02'
	}
};
