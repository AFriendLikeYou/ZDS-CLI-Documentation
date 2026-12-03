// @ts-check
import { escapeHtml } from '../../core/instantiate.js';

// Nach Figma (ZDS, Input 477:3021 und Form Item 948:964) gebaut. Das Markup ist eigener Entwurf:
// zeit.de-CSS lag nicht vor.

/** Linien-Icon: Das Sprite trägt keine Strichfarbe, die setzt z-icon-stroke. */
const SEARCH =
	'<svg class="z-input__icon z-icon-stroke" viewBox="0 0 18 18" aria-hidden="true"><use href="#svg-search"></use></svg>';

/** Absendeknopf mit Lupe, mit dem Feld verbunden (zeit.de .search-submit in .search-text-input). */
const SUBMIT =
	'\t\t<button type="submit" class="z-input__action" aria-label="Suche starten"><svg class="svg-symbol z-icon z-icon-stroke z-input__action-icon" aria-hidden="true"><use href="#svg-search"></use></svg></button>\n';

/** Vorgabetexte von Hinweis und Fehler; derive vergleicht damit. */
const INPUT_DEFAULTS = {
	hintText: 'Nur der Ort, ohne Straße.',
	errorText: 'Bitte geben Sie einen Ort ein.'
};

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'input',
	name: 'Input',
	category: 'Formular',
	level: 'atom',
	root: 'z-input',
	extraClasses: [
		'z-input__label',
		'z-input__box',
		'z-input__icon',
		'z-input__field',
		'z-input__hint',
		'z-input__error',
		'z-input--error',
		'z-input--icon',
		'z-input--action',
		'z-input__action',
		'z-input__action-icon'
	],
	files: { css: 'input.css' },
	// Das Feld ist ein Textfeld und braucht Breite.
	preview: 'fill',
	template: [
		'<div class="z-input{classes}">',
		'\t<label class="z-input__label{labelHidden}" for="{id}">{label}</label>',
		'\t<div class="z-input__box">',
		'{symbol}\t\t<input class="z-input__field" id="{id}"{nameAttr} type="{type}"{numeric} placeholder="{placeholder}" value="{value}" aria-describedby="{id}-hint {id}-error"{invalid}{attrs}>',
		'{actionButton}\t</div>',
		'\t<p class="z-input__hint" id="{id}-hint"{hintHidden}>{hintBody}</p>',
		'\t<p class="z-input__error" id="{id}-error"{errorHidden}>{errorBody}</p>',
		'</div>'
	].join('\n'),
	props: {
		id: {
			type: 'text',
			default: 'input-city',
			description:
				'Kennung des Feldes; verbindet Beschriftung, Hinweis und Fehlertext mit ihm. Je Feld auf einer Seite eindeutig wählen.'
		},
		name: {
			type: 'text',
			default: '',
			description:
				'name beim Absenden des Formulars (etwa email). Leer: kein name-Attribut; ein Formular braucht ihn, damit der Wert ankommt.'
		},
		label: {
			type: 'text',
			default: 'Ort',
			description: 'Sichtbare Beschriftung über dem Feld. Sagt, was hineingehört.'
		},
		placeholder: {
			type: 'text',
			// Beispieltext: bleibt er an einem Feld für etwas anderes stehen, meldet check zds/default-text.
			example: true,
			default: 'Zum Beispiel Hamburg',
			description: 'Beispiel im leeren Feld. Ersetzt die Beschriftung nicht.'
		},
		value: {
			type: 'text',
			default: '',
			description: 'Eingegebener Text. Leer = das Feld zeigt den Platzhalter.'
		},
		type: {
			type: 'enum',
			default: 'text',
			description:
				'Art der Eingabe (type-Attribut): text, email, search, tel, url oder number. Sie bestimmt die Tastatur auf dem Handy und die Prüfung. number (Zahl): nur Ziffern, etwa eine Jahreszahl oder Postleitzahl; ein Textfeld mit Zifferntastatur (inputmode numeric) statt type="number", das beim Scrollen den Wert ändert. Für einen Bereich „von – bis“ zwei Felder mit eigener Beschriftung.',
			options: {
				text: { label: 'Text', vars: { type: 'text', numeric: '' } },
				email: { label: 'E-Mail', vars: { type: 'email', numeric: '' } },
				search: { label: 'Suche', vars: { type: 'search', numeric: '' } },
				tel: { label: 'Telefon', vars: { type: 'tel', numeric: '' } },
				url: { label: 'Webadresse', vars: { type: 'url', numeric: '' } },
				// Bewusst kein type="number": Das Mausrad und die Pfeiltasten ändern dort den Wert
				// unbemerkt, Screenreader lesen Zahlenfelder uneinheitlich (Empfehlung von GOV.UK).
				number: {
					label: 'Zahl',
					vars: { type: 'text', numeric: ' inputmode="numeric" pattern="[0-9]*"' }
				}
			}
		},
		icon: {
			type: 'boolean',
			default: false,
			description:
				'Zeigt eine Lupe (Icon search) vor dem Text im Feld, für Suchfelder; schmückend, ohne eigenen Namen.',
			class: 'z-input--icon',
			figma: 'Leading Icon',
			vars: { symbol: ['', `\t\t${SEARCH}\n`] }
		},
		action: {
			type: 'enum',
			default: 'none',
			description:
				'Knopf im Feld. none: keiner. search: die Lupe als Absendeknopf rechts, mit dem Feld zu einem Element verbunden, wie das Suchfeld auf zeit.de. Dann keinen eigenen Knopf „Suchen“ daneben.',
			options: {
				none: { label: 'Ohne', vars: { actionButton: '' } },
				search: {
					label: 'Suchen',
					class: 'z-input--action',
					vars: { actionButton: SUBMIT }
				}
			}
		},
		hideLabel: {
			type: 'boolean',
			default: false,
			description:
				'Beschriftung nur für Screenreader (visually-hidden), wie im Suchfeld von zeit.de. Nur, wenn der Zweck ohne sie klar ist: ein einzelnes Suchfeld mit Lupe und Platzhalter. In Formularen mit mehreren Feldern immer sichtbar lassen.',
			vars: { labelHidden: ['', ' visually-hidden'] }
		},
		hint: {
			type: 'boolean',
			default: false,
			description:
				'Zeigt einen Hinweistext unter dem Feld. Ohne Hinweis bleibt der Absatz im Markup, ist aber versteckt.',
			vars: { hintHidden: [' hidden', ''] }
		},
		hintText: {
			type: 'text',
			default: INPUT_DEFAULTS.hintText,
			description: 'Kurze Hilfe, was gemeint ist oder wie es aussehen soll.'
		},
		error: {
			type: 'boolean',
			default: false,
			description: 'Markiert das Feld als falsch ausgefüllt und zeigt den Fehlertext.',
			class: 'z-input--error',
			figma: 'State=Error',
			vars: { invalid: ['', ' aria-invalid="true"'], errorHidden: [' hidden', ''] }
		},
		errorText: {
			type: 'text',
			default: INPUT_DEFAULTS.errorText,
			description: 'Sagt, was falsch ist und was zu tun ist. Nicht nur „Fehler“.'
		},
		disabled: {
			type: 'boolean',
			default: false,
			description:
				'Sperrt das Feld (nativ). Es lässt sich nicht mehr anwählen und wird nicht gesendet.',
			attr: 'disabled',
			figma: 'State=Disabled'
		},
		required: {
			type: 'boolean',
			default: false,
			description:
				'Pflichtfeld (nativ): Der Browser verhindert das Absenden, solange es leer ist. Die Beschriftung sagt es trotzdem dazu, etwa „(Pflicht)“.',
			attr: 'required'
		}
	},
	// Versteckter Hinweis und Fehler bleiben leer, solange sie aus sind und ihr Text noch die Vorgabe ist.
	// Sonst stand „Nur der Ort, ohne Straße“ versteckt in jedem Feld (Runde 22), und keine Prüfung sah es.
	derive: (v) => {
		const on = (/** @type {unknown} */ x) => x === true || x === 'true';
		const body = (/** @type {string} */ key, /** @type {unknown} */ shown) => {
			const text = String(v[key] ?? '');
			const isDefault = text === String(/** @type {any} */ (INPUT_DEFAULTS)[key]);
			return on(shown) || !isDefault ? escapeHtml(text) : '';
		};
		const name = String(v.name ?? '').trim();
		return {
			hintBody: body('hintText', v.hint),
			errorBody: body('errorText', v.error),
			nameAttr: name ? ` name="${escapeHtml(name)}"` : ''
		};
	},
	states: {
		default: { label: 'Ruhe', implemented: true, figma: 'Default' },
		focus: {
			label: 'Fokus',
			implemented: true,
			force: [':focus', ':focus-visible'],
			target: 'z-input__field',
			figma: 'Active'
		},
		filled: {
			label: 'Gefüllt',
			implemented: true,
			values: { value: 'Hamburg' },
			figma: 'Filled'
		},
		error: {
			label: 'Fehler',
			implemented: true,
			values: { error: true },
			figma: 'Error'
		},
		disabled: {
			label: 'Gesperrt',
			implemented: true,
			values: { disabled: true },
			figma: 'Disabled'
		}
	},
	rules: [
		{
			id: 'input/label',
			fix: 'Dem Feld eine id geben und <label for="…"> mit derselben id davorsetzen.',
			level: 'error',
			text: 'Jedes Feld braucht eine verknüpfte Beschriftung: <label for> mit der id des Feldes.',
			check: ({ root, byClass, line }) =>
				byClass('z-input__field')
					.filter((el) => {
						if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return false;
						const id = el.getAttribute('id');
						return !id || !root.querySelectorAll('label').some((l) => l.getAttribute('for') === id);
					})
					.map((el) => ({
						rule: 'input/label',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Feld ohne verknüpfte Beschriftung: Screenreader nennen keinen Namen.',
						suggestion: 'Dem Feld eine id geben und <label for="…"> mit derselben id davorsetzen.'
					}))
		},
		{
			id: 'input/error-text',
			fix: 'Einen Absatz .z-input__error mit dem Fehlertext ergänzen und nicht verstecken.',
			level: 'error',
			text: 'Ein Feld mit aria-invalid="true" braucht einen sichtbaren Fehlertext (.z-input__error) im selben Block.',
			check: ({ byClass, line, ancestor }) =>
				byClass('z-input__field')
					.filter((el) => el.getAttribute('aria-invalid') === 'true')
					.filter((el) => {
						const block = ancestor(el, (n) =>
							(n.getAttribute('class') ?? '').split(/\s+/).includes('z-input')
						);
						const text = block
							?.querySelectorAll('.z-input__error')
							.find((e) => !e.hasAttribute('hidden') && e.text.trim());
						return !text;
					})
					.map((el) => ({
						rule: 'input/error-text',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message:
							'Fehlerzustand ohne sichtbaren Fehlertext: Man sieht nur, dass etwas falsch ist.',
						suggestion:
							'Einen Absatz .z-input__error mit dem Fehlertext ergänzen und nicht verstecken.'
					}))
		}
	],
	anatomy: {
		parts: [
			{
				selector: '.z-input__label',
				label: 'Beschriftung',
				text: '14 px, sagt, was hineingehört. Bleibt auch beim Tippen sichtbar.',
				properties: ['color', 'font-size']
			},
			{
				selector: '.z-input__field',
				label: 'Feld',
				text: '40 px hoch, 1 px Rahmen, Radius 4. Im Fokus dunklerer Rahmen und blauer Ring.',
				properties: ['height', 'border', 'border-radius', 'padding', 'font-size']
			},
			{
				selector: '.z-input__hint',
				label: 'Hinweis',
				text: 'Kurze Hilfe unter dem Feld, 14 px.',
				properties: ['color', 'font-size']
			},
			{
				selector: '.z-input__error',
				label: 'Fehlertext',
				text: 'Sagt, was falsch ist; in der Fehlerfarbe, 14 px.',
				properties: ['color', 'font-size']
			}
		]
	},
	behavior: {
		entries: [],
		notHandled: [
			'Kein Skript im Paket: Fehlerzustand (aria-invalid, Fehlertext ohne hidden) setzt und entfernt die Seite selbst'
		]
	},
	related: ['button', 'icon'],
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=477-3021',
		stateProp: 'State',
		// Für „Nach Figma ablegen“: Schlüssel der Komponente; die Beschriftung steht in Figma außerhalb.
		key: '6155ac0dff041baebec3b0dfb1d19c515b1e1284',
		fill: true,
		texts: { Placeholder: 'placeholder' },
		label: { prop: 'label', place: 'above' }
	},
	provenance: {
		source:
			'Nach Figma (ZDS, Input 477:3021), 25.11.2026; action=search und hideLabel nach search.css und der gespeicherten Suchseite von zeit.de (29.11.2026)'
	}
};
