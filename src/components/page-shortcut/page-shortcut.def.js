// @ts-check

/** Linien-Icon vor der Beschriftung: schmückend (aria-hidden), die Beschriftung nennt das Ziel. */
const ICON =
	'<svg class="svg-symbol z-icon z-icon-stroke" aria-hidden="true"><use href="#svg-comment"></use></svg>';

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'page-shortcut',
	name: 'Page Shortcut',
	category: 'Navigation',
	level: 'molecule',
	root: 'z-page-shortcut',
	files: { css: 'page-shortcut.css' },
	template: '<a class="z-page-shortcut{classes}" href="{href}">{icon}{label}</a>',
	props: {
		label: {
			type: 'text',
			default: 'Zu den Kommentaren',
			description:
				'Sichtbare Beschriftung — nennt das Ziel, damit der Link allein verständlich ist.'
		},
		href: {
			type: 'text',
			default: 'https://www.zeit.de/beispiel-artikel#kommentare',
			description: 'Adresse der Seite oder des Abschnitts, zu dem der Shortcut springt.'
		},
		icon: {
			type: 'boolean',
			default: false,
			description: 'Icon vor der Beschriftung (Beispiel: Kommentar-Icon, rein schmückend).',
			vars: { icon: ['', ICON] }
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true, figma: 'Enabled' },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			note: 'Auf zeit.de dunklere Linie; in Figma nicht gezeichnet.'
		},
		focus: { label: 'Focus', implemented: true, force: [':focus', ':focus-visible'] },
		active: {
			label: 'Aktiv',
			implemented: false,
			figma: 'Aktive',
			note: 'In Figma hinterlegt (Background/10) für die Seite, auf der man gerade ist; im zeit.de-Stylesheet fehlt die Regel.'
		}
	},
	rules: [
		{
			id: 'page-shortcut/link',
			fix: '<a class="z-page-shortcut" href="…">Zu den Kommentaren</a>',
			level: 'error',
			text: 'Ein Seiten-Shortcut führt auf eine Seite oder einen Abschnitt: ein <a href>, kein <button> und kein <span>.',
			check: ({ byClass, line }) =>
				byClass('z-page-shortcut')
					.filter((el) => el.tagName.toLowerCase() !== 'a' || !el.getAttribute('href'))
					.map((el) => ({
						rule: 'page-shortcut/link',
						level: 'error',
						line: line(el),
						message: `.z-page-shortcut auf <${el.tagName.toLowerCase()}>${el.tagName.toLowerCase() === 'a' ? ' ohne href' : ''}: Hover und Fokus greifen nur an a.z-page-shortcut.`,
						suggestion: '<a class="z-page-shortcut" href="…">Zu den Kommentaren</a>'
					}))
		},
		{
			id: 'page-shortcut/label',
			fix: 'Das Ziel in Worten nennen, z. B. „Zum Liveblog“.',
			level: 'error',
			text: 'Ein Seiten-Shortcut braucht eine sichtbare Beschriftung, die das Ziel nennt; ein Icon allein genügt nicht.',
			check: ({ byClass, line }) =>
				byClass('z-page-shortcut')
					.filter((el) => !el.textContent.trim())
					.map((el) => ({
						rule: 'page-shortcut/label',
						level: 'error',
						line: line(el),
						message: '.z-page-shortcut ohne Text: Screenreader sagen nur „Link“.',
						suggestion: 'Das Ziel in Worten nennen, z. B. „Zum Liveblog“.'
					}))
		}
	],
	related: ['topic', 'text-button', 'button'],
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=16572-9182',
		stateProp: 'State'
	},
	anatomy: {
		parts: [
			{
				selector: '.z-page-shortcut',
				label: 'Rahmen',
				text: 'Dünne Linie mit kleinem Radius; im Hover und Fokus wird sie dunkler.',
				properties: ['border', 'border-radius', 'padding', 'gap']
			},
			{
				selector: '.z-page-shortcut',
				target: 'text',
				label: 'Beschriftung',
				text: 'Einzeilig, in der vollen Textfarbe.',
				properties: ['color', 'font-size', 'line-height', 'white-space']
			}
		]
	},
	provenance: {
		source:
			'Lokale Kopie des zeit.de-Stylesheets (base.css), Stand Februar 2026, wörtlich übernommen'
	}
};
