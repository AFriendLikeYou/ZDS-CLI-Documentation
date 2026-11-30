// @ts-check
import { escapeHtml } from '../../core/instantiate.js';

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'checkbox',
	name: 'Checkbox',
	category: 'Formular',
	level: 'atom',
	root: 'z-checkbox',
	extraClasses: ['z-checkbox__input', 'z-checkbox__label', 'z-checkbox--small'],
	files: { css: 'checkbox.css' },
	template:
		'<label class="z-checkbox{classes}"><input class="z-checkbox__input" type="checkbox"{nameAttr}{attrs}><span class="z-checkbox__label">{label}</span></label>',
	props: {
		size: {
			type: 'enum',
			default: 'default',
			description:
				'small: 12 px Schrift und kleineres Kästchen, für Listen in einem Aufklapper wie „Datum eingrenzen“ (filter-menu). Sonst default.',
			options: {
				default: { label: 'Normal' },
				small: { label: 'Klein', class: 'z-checkbox--small' }
			}
		},
		label: {
			type: 'text',
			default: 'Newsletter abonnieren',
			description: 'Sichtbare Beschriftung. Sie sagt, wofür man den Haken setzt.'
		},
		name: {
			type: 'text',
			default: '',
			description: 'name beim Absenden (etwa publish). Leer: kein name-Attribut.'
		},
		value: {
			type: 'text',
			default: '',
			description: 'Wert beim Absenden, wenn der Haken gesetzt ist. Leer: der Browser schickt „on“.'
		},
		checked: {
			type: 'boolean',
			default: false,
			description: 'Haken gesetzt (nativ als Attribut).',
			attr: 'checked',
			figma: 'Checked=True'
		},
		disabled: {
			type: 'boolean',
			default: false,
			description: 'Sperrt die Checkbox (nativ). Sie lässt sich nicht mehr ändern.',
			attr: 'disabled',
			figma: 'State=Disabled'
		},
		required: {
			type: 'boolean',
			default: false,
			description:
				'Muss gesetzt sein, bevor das Formular abgeschickt wird (nativ). Der Browser verhindert das Absenden und sagt, was fehlt.',
			attr: 'required'
		}
	},
	// name und value nur, wenn gesetzt: Ein leeres name="" würde den Haken beim Absenden verschlucken.
	derive: (v) => {
		const name = String(v.name ?? '').trim();
		const value = String(v.value ?? '').trim();
		return {
			nameAttr: `${name ? ` name="${escapeHtml(name)}"` : ''}${value ? ` value="${escapeHtml(value)}"` : ''}`
		};
	},
	states: {
		default: { label: 'Ruhe', implemented: true, figma: 'Unchecked' },
		checked: {
			label: 'Checked',
			implemented: true,
			values: { checked: true },
			figma: 'Checked'
		},
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-checkbox__input',
			figma: 'Hover'
		},
		focus: {
			label: 'Focus',
			implemented: true,
			force: [':focus-visible'],
			target: 'z-checkbox__input',
			figma: 'Focused'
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
			id: 'checkbox/label',
			fix: 'Einen kurzen Satz ergänzen, z. B. „Newsletter abonnieren“.',
			level: 'error',
			text: 'Eine Checkbox braucht eine sichtbare Beschriftung, die im Label steht.',
			check: ({ byClass, line }) =>
				byClass('z-checkbox')
					.filter((el) => !el.textContent.trim())
					.map((el) => ({
						rule: 'checkbox/label',
						level: 'error',
						line: line(el),
						message: '.z-checkbox ohne Text: Screenreader sagen nur „Kontrollkästchen“.',
						suggestion: 'Einen kurzen Satz ergänzen, z. B. „Newsletter abonnieren“.'
					}))
		},
		{
			id: 'checkbox/element',
			fix: '<label class="z-checkbox"><input class="z-checkbox__input" type="checkbox"><span class="z-checkbox__label">…</span></label>',
			level: 'error',
			text: '.z-checkbox ist ein <label> um ein <input type="checkbox">, kein <div> oder <span>.',
			check: ({ byClass, line }) =>
				byClass('z-checkbox')
					.filter(
						(el) =>
							el.tagName.toLowerCase() !== 'label' || !el.querySelector('input[type="checkbox"]')
					)
					.map((el) => ({
						rule: 'checkbox/element',
						level: 'error',
						line: line(el),
						message: `.z-checkbox auf <${el.tagName.toLowerCase()}> ohne <input type="checkbox"> im Label: Klick auf den Text und Tastatur greifen nicht.`,
						suggestion:
							'<label class="z-checkbox"><input class="z-checkbox__input" type="checkbox"><span class="z-checkbox__label">…</span></label>'
					}))
		}
	],
	related: ['button'],
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=973-945',
		stateProp: 'State'
	},
	anatomy: {
		parts: [
			{
				selector: '.z-checkbox__input',
				label: 'Kästchen',
				text: 'Quadrat mit dünnem Rand; mit Haken gefüllt in der Textfarbe.',
				properties: ['border', 'border-radius', 'background-color', 'width', 'height']
			},
			{
				selector: '.z-checkbox__label',
				target: 'text',
				label: 'Beschriftung',
				text: 'Steht neben dem Kästchen; ein Klick darauf setzt den Haken ebenfalls.',
				properties: ['color', 'font-size', 'line-height']
			}
		]
	},
	provenance: {
		source:
			'Nach Figma (ZDS, Checkbox 973:945), 25.11.2026; zeit.de-CSS lag nicht vor, Abgleich mit zeit.de offen'
	}
};
