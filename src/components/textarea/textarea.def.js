// @ts-check
// ENTWURF ohne Figma-Vorlage (29.11.2026, Entscheidung Sören: neue Bausteine aus den Agenten-Tests als
// Entwurf, klar gekennzeichnet, mit Erinnerung an Figma). Aufbau, Rahmen und Schrift wie Input
// (Figma Input 477:3021), nur mehrzeilig.
import { escapeHtml } from '../../core/instantiate.js';

/** Vorgabetexte von Hinweis und Fehler; versteckt bleiben sie leer (wie bei Input). */
const DEFAULTS = {
	hintText: 'Höchstens 2.000 Zeichen.',
	errorText: 'Bitte schreiben Sie Ihren Brief.'
};

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'textarea',
	name: 'Textarea',
	category: 'Formular',
	level: 'atom',
	root: 'z-textarea',
	extraClasses: [
		'z-textarea__label',
		'z-textarea__field',
		'z-textarea__hint',
		'z-textarea__error',
		'z-textarea--error'
	],
	files: { css: 'textarea.css' },
	preview: 'fill',
	proposal: {
		figma: 'nach Input 477:3021 als eigene Komponente „Textarea“ (mehrzeilig, Höhe nach Zeilen)',
		reason:
			'In Testläufen brauchten Agenten mehrfach ein mehrzeiliges Feld (Brieftext) und setzten eine Lücke.'
	},
	template: [
		'<div class="z-textarea{classes}">',
		'\t<label class="z-textarea__label" for="{id}">{label}</label>',
		'\t<textarea class="z-textarea__field" id="{id}" name="{name}" rows="{rows}" placeholder="{placeholder}" aria-describedby="{id}-hint {id}-error"{invalid}{attrs}>{value}</textarea>',
		'\t<p class="z-textarea__hint" id="{id}-hint"{hintHidden}>{hintBody}</p>',
		'\t<p class="z-textarea__error" id="{id}-error"{errorHidden}>{errorBody}</p>',
		'</div>'
	].join('\n'),
	props: {
		label: {
			type: 'text',
			default: 'Ihr Brief',
			description: 'Sichtbare Beschriftung über dem Feld.'
		},
		placeholder: {
			type: 'text',
			default: '',
			description: 'Beispiel im leeren Feld. Ersetzt die Beschriftung nicht; meist leer lassen.'
		},
		value: {
			type: 'text',
			default: '',
			description:
				'Bereits eingegebener Text im Feld, etwa beim erneuten Anzeigen nach einem Fehler; leer lassen für ein neues Formular.'
		},
		size: {
			type: 'enum',
			default: 'medium',
			description:
				'Höhe in Zeilen: small 3, medium 6, large 10. Das Feld lässt sich nach unten ziehen.',
			options: {
				small: { label: '3 Zeilen', vars: { rows: '3' } },
				medium: { label: '6 Zeilen', vars: { rows: '6' } },
				large: { label: '10 Zeilen', vars: { rows: '10' } }
			}
		},
		name: {
			type: 'text',
			default: 'text',
			description:
				'name-Attribut des Felds: Schlüssel des Texts beim Absenden des Formulars, englisch ohne Leerzeichen (etwa „text“).'
		},
		id: {
			type: 'text',
			default: 'textarea-text',
			description: 'Kennung; verbindet Beschriftung, Hinweis und Fehler. Je Seite eindeutig.',
			internal: true
		},
		hint: {
			type: 'boolean',
			default: false,
			description: 'Zeigt den Hinweis unter dem Feld, etwa die erlaubte Länge.',
			vars: { hintHidden: [' hidden', ''] }
		},
		hintText: {
			type: 'text',
			default: DEFAULTS.hintText,
			description:
				'Kurze Hilfe unter dem Feld, ein Satz, etwa die Höchstlänge; sichtbar nur mit hint=true.'
		},
		error: {
			type: 'boolean',
			default: false,
			description: 'Markiert das Feld als falsch und zeigt den Fehlertext.',
			class: 'z-textarea--error',
			vars: { invalid: ['', ' aria-invalid="true"'], errorHidden: [' hidden', ''] }
		},
		errorText: {
			type: 'text',
			default: DEFAULTS.errorText,
			description:
				'Fehlermeldung unter dem Feld, die sagt, was zu tun ist (etwa „Bitte schreiben Sie Ihren Brief.“); sichtbar nur mit error=true.'
		},
		required: {
			type: 'boolean',
			default: false,
			description: 'Pflichtfeld (nativ). Die Beschriftung sagt es dazu.',
			attr: 'required'
		},
		disabled: {
			type: 'boolean',
			default: false,
			description:
				'Sperrt das Feld (natives Attribut disabled); sein Text wird nicht mitgeschickt.',
			attr: 'disabled'
		}
	},
	derive: (v) => {
		const on = (/** @type {unknown} */ x) => x === true || x === 'true';
		const body = (/** @type {'hintText' | 'errorText'} */ key, /** @type {unknown} */ shown) =>
			on(shown) || String(v[key]) !== DEFAULTS[key] ? escapeHtml(String(v[key] ?? '')) : '';
		return { hintBody: body('hintText', v.hint), errorBody: body('errorText', v.error) };
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		focus: {
			label: 'Fokus',
			implemented: true,
			force: [':focus', ':focus-visible'],
			target: 'z-textarea__field'
		},
		filled: { label: 'Gefüllt', implemented: true, values: { value: 'Sehr geehrte Redaktion, …' } },
		error: { label: 'Fehler', implemented: true, values: { error: true } },
		disabled: { label: 'Gesperrt', implemented: true, values: { disabled: true } }
	},
	rules: [
		{
			id: 'textarea/label',
			level: 'error',
			text: 'Jedes mehrzeilige Feld hat ein <label for> mit der id des Feldes.',
			fix: 'Dem Feld eine id geben und <label for="…"> davorsetzen.',
			check: ({ root, byClass, line }) =>
				byClass('z-textarea__field')
					.filter((el) => {
						const id = el.getAttribute('id');
						return !id || !root.querySelectorAll('label').some((l) => l.getAttribute('for') === id);
					})
					.map((el) => ({
						rule: 'textarea/label',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Mehrzeiliges Feld ohne verknüpfte Beschriftung.',
						suggestion: 'Dem Feld eine id geben und <label for="…"> davorsetzen.'
					}))
		}
	],
	anatomy: {
		parts: [
			{
				selector: '.z-textarea__label',
				label: 'Beschriftung',
				text: '14 px wie bei Input.',
				properties: ['font-size', 'color']
			},
			{
				selector: '.z-textarea__field',
				label: 'Feld',
				text: 'Rahmen Border/100, Radius 4, 16 px, Innenabstand 12; Höhe nach Zeilen, nach unten ziehbar.',
				properties: ['border', 'border-radius', 'padding', 'font-size']
			}
		]
	},
	related: ['input'],
	provenance: {
		source:
			'Entwurf 29.11.2026 aus den Agenten-Tests, nach Input; keine Figma-Vorlage. Abgeglichen am 30.11.2026 mit dem einzigen mehrzeiligen Feld im Stylesheet von zeit.de (.summy__feedback-textarea in content.css): Fläche, Rahmen, Radius und Schriftgröße stimmen überein, der Innenabstand ist von dort'
	}
};
