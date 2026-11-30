// @ts-check
/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'toggle',
	name: 'Toggle',
	category: 'Formular',
	level: 'atom',
	root: 'z-toggle',
	extraClasses: ['z-toggle__input', 'z-toggle__track', 'z-toggle__label'],
	files: { css: 'toggle.css' },
	template:
		'<label class="z-toggle{classes}"><input class="z-toggle__input" type="checkbox" role="switch"{attrs}><span class="z-toggle__track" aria-hidden="true"></span><span class="z-toggle__label">{label}</span></label>',
	props: {
		label: {
			type: 'text',
			default: 'Benachrichtigungen',
			description:
				'Sichtbare Beschriftung — nennt die Einstellung, nicht den Zustand („Benachrichtigungen“, nicht „An“).'
		},
		checked: {
			type: 'boolean',
			default: false,
			description: 'Schalter ist angeschaltet (HTML-Attribut checked).',
			attr: 'checked',
			figma: 'Active=On'
		},
		disabled: {
			type: 'boolean',
			default: false,
			description: 'Sperrt den Schalter (nativ). Er lässt sich nicht mehr umlegen.',
			attr: 'disabled'
		},
		labelStart: {
			type: 'boolean',
			default: false,
			description: 'Beschriftung links vom Schalter statt rechts.',
			class: 'z-toggle--label-start'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		on: {
			label: 'An',
			implemented: true,
			values: { checked: true },
			note: 'In Figma Active=On.'
		},
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			note: 'In Figma nicht gezeichnet; Schiene wird dunkler (eigene Annahme).'
		},
		focus: {
			label: 'Focus',
			implemented: true,
			force: [':focus-visible'],
			target: 'z-toggle__input',
			note: 'In Figma nicht gezeichnet; Ring in focus-100 um die Schiene.'
		},
		disabled: {
			label: 'Disabled',
			implemented: true,
			values: { disabled: true },
			note: 'In Figma nicht gezeichnet; abgeblendet (eigene Annahme).'
		}
	},
	rules: [
		{
			id: 'toggle/switch-role',
			fix: '<input class="z-toggle__input" type="checkbox" role="switch">',
			level: 'error',
			text: 'Der Schalter ist ein <input type="checkbox" role="switch">: Screenreader sagen dann „Schalter, an/aus“.',
			check: ({ byClass, line }) =>
				byClass('z-toggle__input')
					.filter(
						(el) => el.getAttribute('role') !== 'switch' || el.getAttribute('type') !== 'checkbox'
					)
					.map((el) => ({
						rule: 'toggle/switch-role',
						level: 'error',
						line: line(el),
						message: '.z-toggle__input ohne type="checkbox" und role="switch".',
						suggestion: '<input class="z-toggle__input" type="checkbox" role="switch">'
					}))
		},
		{
			id: 'toggle/label',
			fix: 'Die Einstellung nennen, z. B. „Benachrichtigungen“.',
			level: 'error',
			text: 'Ein Schalter braucht eine sichtbare Beschriftung im selben <label>; ohne sie weiß niemand, was er schaltet.',
			check: ({ byClass, line }) =>
				byClass('z-toggle')
					.filter((el) => !el.textContent.trim())
					.map((el) => ({
						rule: 'toggle/label',
						level: 'error',
						line: line(el),
						message: '.z-toggle ohne Beschriftung: Screenreader sagen nur „Schalter“.',
						suggestion: 'Die Einstellung nennen, z. B. „Benachrichtigungen“.'
					}))
		},
		{
			id: 'toggle/no-save',
			fix: 'Den Speichern-Knopf weglassen: Der Schalter wirkt beim Umlegen. Felder mit eigenem Speichern in eine eigene section.',
			level: 'warn',
			text: 'Schalter wirken sofort: Ein Abschnitt (section oder form), der nur Schalter enthält, hat keinen Speichern- oder Absenden-Knopf.',
			check: ({ root, line, ancestor }) =>
				root
					.querySelectorAll('.z-button--primary, button[type=submit], input[type=submit]')
					.flatMap((button) => {
						const box = ancestor(
							button,
							(n) =>
								n.tagName.toLowerCase() === 'form' ||
								(n.getAttribute?.('class') ?? '').split(/\s+/).includes('z-section')
						);
						if (!box || !box.querySelector('.z-toggle')) return [];
						// Ein anderes Feld im selben Abschnitt macht den Knopf zum Speichern der Angaben.
						const other = box
							.querySelectorAll(
								'input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]), select, textarea'
							)
							.some((f) => !ancestor(f, (n) => n.classList?.contains('z-toggle')));
						return other
							? []
							: [
									{
										rule: 'toggle/no-save',
										level: /** @type {const} */ ('warn'),
										line: line(button),
										message:
											'Speichern-Knopf in einem Abschnitt nur mit Schaltern: Schalter wirken schon beim Umlegen.',
										suggestion:
											'Den Knopf weglassen; den Zustand nach dem Umlegen höchstens als toast-message bestätigen.'
									}
								];
					})
		}
	],
	related: ['button', 'text-button'],
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=2397-5201'
	},
	anatomy: {
		parts: [
			{
				selector: '.z-toggle__track',
				label: 'Schiene',
				text: '26 × 16 px, ganz rund; grau im Aus-Zustand, dunkel im An-Zustand.',
				properties: ['width', 'height', 'border-radius', 'background-color']
			},
			{
				selector: '.z-toggle__track',
				target: 'after',
				css: '.z-toggle__track::after',
				label: 'Knopf',
				text: 'Weißer Kreis (12 px), rutscht von links nach rechts.',
				properties: ['width', 'height', 'background-color', 'transform', 'transition']
			},
			{
				selector: '.z-toggle__label',
				target: 'text',
				label: 'Beschriftung',
				text: 'Sichtbarer Text neben der Schiene; ein Klick darauf schaltet ebenfalls um.',
				properties: ['color', 'font-size', 'line-height']
			}
		]
	},
	provenance: {
		source:
			'Nach Figma (ZDS, Toggle 2397:5201), 25.11.2026; zeit.de-CSS lag nicht vor, Abgleich mit zeit.de offen'
	}
};
