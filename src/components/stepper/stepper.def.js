// @ts-check
// Nach Figma (ZDS, Stepper 4153:1351) gebaut: zeit.de-CSS lag nicht vor, das Markup ist
// eigener Entwurf aus echten Elementen und nicht mit der Produktion abgeglichen.

/** Das Sprite hat kein Minus-Icon: Der Strich ist hier von Hand gezeichnet (Figma: 12 px lang, 1,5 px stark). */
const MINUS =
	'<svg class="z-stepper__icon" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9h12"></path></svg>';
const PLUS =
	'<svg class="z-stepper__icon" viewBox="0 0 18 18" aria-hidden="true"><use href="#svg-plus"></use></svg>';

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'stepper',
	name: 'Stepper',
	category: 'Formular',
	level: 'atom',
	root: 'z-stepper',
	extraClasses: ['z-stepper__button', 'z-stepper__value', 'z-stepper__icon'],
	files: { css: 'stepper.css' },
	template: [
		'<div class="z-stepper" role="group" aria-label="{label}">',
		`\t<button class="z-stepper__button" type="button" aria-label="Weniger"{disabled}>${MINUS}</button>`,
		'\t<input class="z-stepper__value" type="number" value="{value}" min="{min}" max="{max}" aria-label="{label}"{disabled}>',
		`\t<button class="z-stepper__button" type="button" aria-label="Mehr"{disabled}>${PLUS}</button>`,
		'</div>'
	].join('\n'),
	props: {
		label: {
			type: 'text',
			default: 'Anzahl',
			description:
				'Name der Gruppe und der Zahl für Screenreader: Was wird gezählt? Zum Beispiel „Anzahl Exemplare“.'
		},
		value: {
			type: 'text',
			format: 'number',
			default: '2',
			description: 'Die Zahl beim Start (in Figma die Textebene „Placeholder“, keine Property).'
		},
		min: {
			type: 'text',
			format: 'number',
			default: '0',
			description: 'Kleinste erlaubte Zahl (Attribut min am Feld), als Ziffern, etwa 0.',
			internal: true
		},
		max: {
			type: 'text',
			format: 'number',
			default: '99',
			description: 'Größte erlaubte Zahl (Attribut max am Feld), als Ziffern, etwa 99.',
			internal: true
		},
		disabled: {
			type: 'boolean',
			default: false,
			description: 'Sperrt das Zahlenfeld und beide Knöpfe (Attribut disabled an allen dreien).',
			figma: 'State=Disabled',
			vars: { disabled: ['', ' disabled'] }
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true, figma: 'Default' },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-stepper__button',
			figma: 'Hover'
		},
		focus: {
			label: 'Focus',
			implemented: true,
			force: [':focus-visible'],
			target: 'z-stepper__button',
			figma: 'Focus'
		},
		disabled: {
			label: 'Disabled',
			implemented: true,
			values: { disabled: true },
			figma: 'Disabled'
		}
	},
	rules: [
		{
			id: 'stepper/button-name',
			fix: 'aria-label="Weniger" bzw. aria-label="Mehr" setzen.',
			level: 'error',
			text: 'Die Knöpfe zeigen nur Plus und Minus und brauchen deshalb einen Namen (aria-label).',
			check: ({ byClass, line }) =>
				byClass('z-stepper__button')
					.filter((el) => !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby'))
					.map((el) => ({
						rule: 'stepper/button-name',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Stepper-Knopf ohne Namen: Screenreader sagen nur „Taste“.',
						suggestion: 'aria-label="Weniger" bzw. aria-label="Mehr" setzen.'
					}))
		},
		{
			id: 'stepper/group-label',
			fix: 'role="group" mit aria-label (zum Beispiel „Anzahl Exemplare“) setzen.',
			level: 'error',
			text: 'Die Gruppe braucht eine Beschriftung (aria-label), sonst weiß niemand, was gezählt wird.',
			check: ({ byClass, line }) =>
				byClass('z-stepper')
					.filter((el) => !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby'))
					.map((el) => ({
						rule: 'stepper/group-label',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Stepper ohne Beschriftung der Gruppe.',
						suggestion: 'role="group" mit aria-label (zum Beispiel „Anzahl Exemplare“) setzen.'
					}))
		}
	],
	anatomy: {
		parts: [
			{
				selector: '.z-stepper',
				label: 'Rahmen',
				text: '38 px hoch, 1 px Linie, Radius 4, innen 6 px Abstand.',
				properties: ['border', 'border-radius', 'gap', 'padding']
			},
			{
				selector: '.z-stepper__button',
				label: 'Knopf',
				text: '26 × 26 px; im Hover grau hinterlegt, bei Fokus mit blauem Rahmen.',
				properties: ['height', 'width', 'color', 'border-radius']
			},
			{
				selector: '.z-stepper__value',
				label: 'Zahl',
				text: '14 px, zentriert, 36 px breit.',
				properties: ['color', 'font-size', 'text-align', 'width']
			}
		]
	},
	behavior: {
		entries: [],
		notHandled: [
			'Kein Skript im Paket: „Weniger“ und „Mehr“ ändern die Zahl nicht, und an min und max werden sie nicht gesperrt; das muss die Seite selbst'
		]
	},
	related: ['button', 'input', 'icon'],
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=4153-1351',
		stateProp: 'State'
	},
	provenance: {
		source:
			'Nach Figma (ZDS, Stepper 4153:1351), 25.11.2026; zeit.de-CSS lag nicht vor, Abgleich mit zeit.de offen'
	}
};
