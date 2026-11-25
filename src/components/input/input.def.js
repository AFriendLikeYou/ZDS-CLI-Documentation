// @ts-check
// Nach Figma (ZDS, Input 477:3021 und Form Item 948:964) gebaut. Das Markup ist eigener Entwurf:
// zeit.de-CSS lag nicht vor.

/** Linien-Icon: Das Sprite trägt keine Strichfarbe, die setzt z-icon-stroke. */
const SEARCH =
	'<svg class="z-input__icon z-icon-stroke" viewBox="0 0 18 18" aria-hidden="true"><use href="#svg-search"></use></svg>';

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'input',
	name: 'Eingabefeld',
	category: 'Formular',
	root: 'z-input',
	extraClasses: [
		'z-input__label',
		'z-input__box',
		'z-input__icon',
		'z-input__field',
		'z-input__hint',
		'z-input__error',
		'z-input--error',
		'z-input--icon'
	],
	files: { css: 'input.css' },
	// Das Feld ist ein Textfeld und braucht Breite.
	preview: 'fill',
	template: [
		'<div class="z-input{classes}">',
		'\t<label class="z-input__label" for="{kennung}">{beschriftung}</label>',
		'\t<div class="z-input__box">',
		'{symbol}\t\t<input class="z-input__field" id="{kennung}" type="{typ}" placeholder="{platzhalter}" value="{wert}" aria-describedby="{kennung}-hinweis {kennung}-fehler"{ungueltig}{attrs}>',
		'\t</div>',
		'\t<p class="z-input__hint" id="{kennung}-hinweis"{hinweisVersteckt}>{hinweistext}</p>',
		'\t<p class="z-input__error" id="{kennung}-fehler"{fehlerVersteckt}>{fehlertext}</p>',
		'</div>'
	].join('\n'),
	props: {
		kennung: {
			type: 'text',
			default: 'eingabe-ort',
			description:
				'Kennung des Feldes; verbindet Beschriftung, Hinweis und Fehlertext mit ihm. Je Feld auf einer Seite eindeutig wählen.'
		},
		beschriftung: {
			type: 'text',
			default: 'Ort',
			description: 'Sichtbare Beschriftung über dem Feld. Sagt, was hineingehört.'
		},
		platzhalter: {
			type: 'text',
			default: 'Zum Beispiel Hamburg',
			description: 'Beispiel im leeren Feld. Ersetzt die Beschriftung nicht.'
		},
		wert: {
			type: 'text',
			default: '',
			description: 'Eingegebener Text. Leer = das Feld zeigt den Platzhalter.'
		},
		typ: {
			type: 'enum',
			default: 'text',
			description: 'Art der Eingabe. Sie bestimmt die Tastatur auf dem Handy und die Prüfung.',
			options: {
				text: { label: 'Text', vars: { typ: 'text' } },
				email: { label: 'E-Mail', vars: { typ: 'email' } },
				search: { label: 'Suche', vars: { typ: 'search' } },
				tel: { label: 'Telefon', vars: { typ: 'tel' } },
				url: { label: 'Webadresse', vars: { typ: 'url' } }
			}
		},
		icon: {
			type: 'boolean',
			default: false,
			description: 'Lupe vor dem Text.',
			class: 'z-input--icon',
			figma: 'Leading Icon',
			vars: { symbol: ['', `\t\t${SEARCH}\n`] }
		},
		hinweis: {
			type: 'boolean',
			default: false,
			description:
				'Zeigt einen Hinweistext unter dem Feld. Ohne Hinweis bleibt der Absatz im Markup, ist aber versteckt.',
			vars: { hinweisVersteckt: [' hidden', ''] }
		},
		hinweistext: {
			type: 'text',
			default: 'Nur der Ort, ohne Straße.',
			description: 'Kurze Hilfe, was gemeint ist oder wie es aussehen soll.'
		},
		fehler: {
			type: 'boolean',
			default: false,
			description: 'Markiert das Feld als falsch ausgefüllt und zeigt den Fehlertext.',
			class: 'z-input--error',
			figma: 'State=Error',
			vars: { ungueltig: ['', ' aria-invalid="true"'], fehlerVersteckt: [' hidden', ''] }
		},
		fehlertext: {
			type: 'text',
			default: 'Bitte gib einen Ort ein.',
			description: 'Sagt, was falsch ist und was zu tun ist. Nicht nur „Fehler“.'
		},
		disabled: {
			type: 'boolean',
			default: false,
			description:
				'Sperrt das Feld (nativ). Es lässt sich nicht mehr anwählen und wird nicht gesendet.',
			attr: 'disabled',
			figma: 'State=Disabled'
		}
	},
	states: {
		ruhe: { label: 'Ruhe', implemented: true, figma: 'Default' },
		fokus: {
			label: 'Fokus',
			implemented: true,
			force: [':focus', ':focus-visible'],
			target: 'z-input__field',
			figma: 'Active'
		},
		gefuellt: {
			label: 'Gefüllt',
			implemented: true,
			values: { wert: 'Hamburg' },
			figma: 'Filled'
		},
		fehler: {
			label: 'Fehler',
			implemented: true,
			values: { fehler: true },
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
	related: ['button', 'icon'],
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=477-3021',
		stateProp: 'State'
	},
	provenance: {
		source:
			'Nach Figma (ZDS, Input 477:3021), 25.11.2026; zeit.de-CSS lag nicht vor, Abgleich mit zeit.de offen'
	}
};
