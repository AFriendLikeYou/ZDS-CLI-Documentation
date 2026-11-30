// @ts-check
// ENTWURF ohne Figma-Vorlage (29.11.2026, Entscheidung Sören: neue Bausteine aus den Agenten-Tests als
// Entwurf, klar gekennzeichnet, mit Erinnerung an Figma). Aufbau und Maße wie Input (Figma Input
// 477:3021 hat eine Ausprägung „Dropdown“), das native <select> mit Pfeil aus dem Icon-Sprite.
import { escapeHtml, listEntries } from '../../core/instantiate.js';

const slug = (/** @type {string} */ s) =>
	s
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/ß/g, 'ss')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

/** Vorgabetexte von Hinweis und Fehler; versteckt bleiben sie leer (wie bei Input). */
const DEFAULTS = {
	hintText: 'Wählen Sie ein Ressort.',
	errorText: 'Bitte wählen Sie ein Ressort.'
};

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'select',
	name: 'Select',
	category: 'Formular',
	level: 'atom',
	root: 'z-select',
	extraClasses: [
		'z-select__label',
		'z-select__box',
		'z-select__field',
		'z-select__icon',
		'z-select__hint',
		'z-select__error',
		'z-select--error'
	],
	files: { css: 'select.css' },
	preview: 'fill',
	proposal: {
		figma: 'Input 477:3021, Ausprägung Dropdown, als eigene Komponente „Select“',
		reason:
			'In Testläufen brauchten Agenten mehrfach ein Auswahlfeld (Ressort im Leserbrief) und setzten eine Lücke.'
	},
	template: [
		'<div class="z-select{classes}">',
		'\t<label class="z-select__label" for="{id}">{label}</label>',
		'\t<div class="z-select__box">',
		'\t\t<select class="z-select__field" id="{id}" name="{name}" aria-describedby="{id}-hint {id}-error"{invalid}{attrs}>',
		'{options}\t\t</select>',
		'\t\t<svg class="svg-symbol z-icon z-icon-stroke z-select__icon" aria-hidden="true"><use href="#svg-chevron-down"></use></svg>',
		'\t</div>',
		'\t<p class="z-select__hint" id="{id}-hint"{hintHidden}>{hintBody}</p>',
		'\t<p class="z-select__error" id="{id}-error"{errorHidden}>{errorBody}</p>',
		'</div>'
	].join('\n'),
	props: {
		label: {
			type: 'text',
			default: 'Ressort',
			description: 'Sichtbare Beschriftung über dem Feld. Sagt, was gewählt wird.'
		},
		items: {
			type: 'text',
			list: ['Text', 'Wert'],
			legacyList: true,
			default: 'Politik; Wirtschaft; Kultur; Sonstiges',
			description:
				'Möglichkeiten als Liste, je Eintrag Text und eigener Wert ([["Kultur", "feuilleton"], ["Politik"]] oder „Kultur|feuilleton; Politik“). Ohne eigenen Wert entsteht er aus dem Text.'
		},
		placeholder: {
			type: 'text',
			default: 'Bitte wählen',
			description:
				'Erste Zeile ohne Wert, gewählt und nicht wählbar: zeigt, dass noch nichts gewählt ist. Mit "" weglassen, wenn die erste Möglichkeit vorgewählt sein soll (etwa „Sortieren: Neueste“).'
		},
		name: {
			type: 'text',
			default: 'ressort',
			description:
				'name-Attribut des Felds: Schlüssel des Werts beim Absenden des Formulars, englisch ohne Leerzeichen (etwa „ressort“).'
		},
		id: {
			type: 'text',
			default: 'select-ressort',
			description: 'Kennung; verbindet Beschriftung, Hinweis und Fehler. Je Seite eindeutig.',
			internal: true
		},
		hint: {
			type: 'boolean',
			default: false,
			description:
				'Zeigt den Hinweis hintText unter dem Feld (ohne hidden); das Feld verweist per aria-describedby darauf.',
			vars: { hintHidden: [' hidden', ''] }
		},
		hintText: {
			type: 'text',
			default: DEFAULTS.hintText,
			description: 'Kurze Hilfe unter dem Feld, ein Satz; sichtbar nur mit hint=true.'
		},
		error: {
			type: 'boolean',
			default: false,
			description: 'Markiert das Feld als falsch und zeigt den Fehlertext.',
			class: 'z-select--error',
			vars: { invalid: ['', ' aria-invalid="true"'], errorHidden: [' hidden', ''] }
		},
		errorText: {
			type: 'text',
			default: DEFAULTS.errorText,
			description:
				'Fehlermeldung unter dem Feld, die sagt, was zu tun ist (etwa „Bitte wählen Sie ein Ressort.“); sichtbar nur mit error=true.'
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
				'Sperrt das Feld (natives Attribut disabled); sein Wert wird nicht mitgeschickt.',
			attr: 'disabled'
		}
	},
	derive: (v) => {
		const on = (/** @type {unknown} */ x) => x === true || x === 'true';
		const body = (/** @type {'hintText' | 'errorText'} */ key, /** @type {unknown} */ shown) =>
			on(shown) || String(v[key]) !== DEFAULTS[key] ? escapeHtml(String(v[key] ?? '')) : '';
		const placeholder = String(v.placeholder ?? '');
		const options = [
			...(placeholder
				? [`\t\t\t<option value="" disabled selected>${escapeHtml(placeholder)}</option>`]
				: []),
			...listEntries(v.items)
				.filter(([label]) => label)
				.map(([label, own]) => {
					return `\t\t\t<option value="${escapeHtml(own || slug(label))}">${escapeHtml(label)}</option>`;
				})
		];
		return {
			options: `${options.join('\n')}\n`,
			hintBody: body('hintText', v.hint),
			errorBody: body('errorText', v.error)
		};
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		focus: {
			label: 'Fokus',
			implemented: true,
			force: [':focus', ':focus-visible'],
			target: 'z-select__field'
		},
		error: { label: 'Fehler', implemented: true, values: { error: true } },
		disabled: { label: 'Gesperrt', implemented: true, values: { disabled: true } }
	},
	rules: [
		{
			id: 'select/label',
			level: 'error',
			text: 'Jedes Auswahlfeld hat ein <label for> mit der id des Feldes.',
			fix: 'Dem Feld eine id geben und <label for="…"> davorsetzen.',
			check: ({ root, byClass, line }) =>
				byClass('z-select__field')
					.filter((el) => {
						const id = el.getAttribute('id');
						return !id || !root.querySelectorAll('label').some((l) => l.getAttribute('for') === id);
					})
					.map((el) => ({
						rule: 'select/label',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Auswahlfeld ohne verknüpfte Beschriftung.',
						suggestion: 'Dem Feld eine id geben und <label for="…"> davorsetzen.'
					}))
		}
	],
	anatomy: {
		parts: [
			{
				selector: '.z-select__label',
				label: 'Beschriftung',
				text: '14 px wie bei Input.',
				properties: ['font-size', 'color']
			},
			{
				selector: '.z-select__field',
				label: 'Feld',
				text: '40 px hoch, Rahmen Border/100, Radius 4, rechts Platz für den Pfeil.',
				properties: ['height', 'border', 'border-radius', 'padding']
			},
			{
				selector: '.z-select__icon',
				label: 'Pfeil',
				text: 'Chevron aus dem Sprite, 12 px, Text/70.',
				properties: ['width', 'color']
			}
		]
	},
	related: ['input', 'radio', 'filter-menu'],
	provenance: {
		source:
			'Entwurf 29.11.2026 aus den Agenten-Tests, nach Input; keine Figma-Vorlage, kein zeit.de-Vorbild'
	}
};
