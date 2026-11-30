// @ts-check
// Abgeleitet von der Checkbox des Pakets; für Radios lag weder Figma noch zeit.de-CSS vor.

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'radio',
	name: 'Radio',
	category: 'Formular',
	level: 'atom',
	root: 'z-radio',
	extraClasses: ['z-radio__input', 'z-radio__label', 'z-radio--small'],
	files: { css: 'radio.css' },
	template:
		'<label class="z-radio{classes}"><input class="z-radio__input" type="radio" name="{name}" value="{value}"{attrs}><span class="z-radio__label">{label}</span></label>',
	props: {
		size: {
			type: 'enum',
			default: 'default',
			description:
				'small: 12 px Schrift und kleineres Kästchen, für Listen in einem Aufklapper wie „Datum eingrenzen“ (filter-menu). Sonst default.',
			options: {
				default: { label: 'Normal' },
				small: { label: 'Klein', class: 'z-radio--small' }
			}
		},
		label: {
			type: 'text',
			default: '7 Tage',
			description: 'Sichtbare Beschriftung neben dem Kreis. Ein Klick darauf wählt das Radio.'
		},
		name: {
			type: 'text',
			default: 'range',
			description:
				'Name der Gruppe. Alle Radios einer Auswahl tragen denselben Namen; dann ist immer nur eines gewählt.'
		},
		value: {
			type: 'text',
			default: '7d',
			description: 'Wert, der beim Absenden übertragen wird.'
		},
		checked: {
			type: 'boolean',
			default: false,
			description:
				'Diese Option ist gewählt (Attribut checked). In einer Gruppe mit gleichem name höchstens eine.',
			attr: 'checked'
		},
		disabled: {
			type: 'boolean',
			default: false,
			description: 'Gesperrt (nativ): grau, nicht wählbar.',
			attr: 'disabled'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		checked: { label: 'Gewählt', implemented: true, values: { checked: true } },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-radio__input'
		},
		focus: {
			label: 'Focus',
			implemented: true,
			force: [':focus-visible'],
			target: 'z-radio__input'
		},
		disabled: { label: 'Disabled', implemented: true, values: { disabled: true } }
	},
	rules: [
		{
			id: 'radio/element',
			fix: '<label class="z-radio"><input class="z-radio__input" type="radio" name="…" value="…"><span class="z-radio__label">…</span></label>',
			level: 'error',
			text: 'Ein Radio ist ein <label class="z-radio"> mit einem <input type="radio"> darin; so wählt auch ein Klick auf die Beschriftung.',
			check: ({ byClass, line }) =>
				byClass('z-radio')
					.filter(
						(el) =>
							el.tagName.toLowerCase() !== 'label' ||
							!el.querySelector('input.z-radio__input[type="radio"]')
					)
					.map((el) => ({
						rule: 'radio/element',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: '.z-radio ist kein <label> mit <input type="radio" class="z-radio__input">.',
						suggestion:
							'<label class="z-radio"><input class="z-radio__input" type="radio" name="…" value="…"><span class="z-radio__label">…</span></label>'
					}))
		},
		{
			id: 'radio/name',
			fix: 'Allen Radios einer Auswahl denselben name geben.',
			level: 'error',
			text: 'Jedes Radio hat einen name. Ohne ihn lassen sich mehrere gleichzeitig wählen, und beim Absenden fehlt der Wert.',
			check: ({ byClass, line }) =>
				byClass('z-radio__input')
					.filter((el) => !el.getAttribute('name'))
					.map((el) => ({
						rule: 'radio/name',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Radio ohne name.',
						suggestion: 'Allen Radios einer Auswahl denselben name geben.'
					}))
		},
		{
			id: 'radio/label',
			fix: 'Eine sichtbare Beschriftung in .z-radio__label schreiben.',
			level: 'error',
			text: 'Jedes Radio hat eine sichtbare Beschriftung.',
			check: ({ byClass, line }) =>
				byClass('z-radio')
					.filter((el) => !el.querySelector('.z-radio__label')?.textContent.trim())
					.map((el) => ({
						rule: 'radio/label',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Radio ohne Beschriftung.',
						suggestion: 'Eine sichtbare Beschriftung in .z-radio__label schreiben.'
					}))
		}
	],
	related: ['checkbox', 'toggle', 'button-group'],
	anatomy: {
		values: { checked: true },
		parts: [
			{
				selector: '.z-radio__input',
				label: 'Kreis',
				text: '16 px, feine Linie; gewählt dunkel gefüllt mit hellem Punkt.',
				properties: ['width', 'height', 'border', 'background-color']
			},
			{
				selector: '.z-radio__label',
				target: 'text',
				css: '.z-radio',
				label: 'Beschriftung',
				text: '16 px, 8 px Abstand zum Kreis.',
				properties: ['font-size', 'gap']
			}
		]
	},
	provenance: {
		source:
			'Abgeleitet von der Checkbox des Pakets (Figma ZDS, Checkbox 973:945), 28.11.2026; Abgleich mit Figma offen'
	}
};
