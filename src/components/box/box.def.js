// @ts-check
// Markup aus den Klassen des zeit.de-CSS abgeleitet: Seiten von zeit.de ruft das Paket
// nicht ab, das echte Markup der Produktion ist deshalb nicht nachgemessen.

/** Linien-Icon: Das Sprite trägt keine Strichfarbe, die setzt z-icon-stroke. */
const CROSS =
	'<svg class="z-box__close-icon z-icon-stroke" viewBox="0 0 18 18" aria-hidden="true"><use href="#svg-close"></use></svg>';

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'box',
	name: 'Box',
	category: 'Inhalt',
	level: 'molecule',
	root: 'z-box',
	extraClasses: ['z-box__title', 'z-box__close-button', 'z-box__close-icon'],
	files: { css: 'box.css' },
	template: [
		'<div class="z-box{classes}">',
		'{dismissible}\t<{headingLevel} class="z-box__title">{title}</{headingLevel}>',
		'\t<p>{text}</p>',
		'</div>'
	].join('\n'),
	props: {
		title: {
			type: 'text',
			default: 'Gut zu wissen',
			description:
				'Überschrift der Box, wenige Wörter, etwa „Gut zu wissen“; Ebene in headingLevel.'
		},
		headingLevel: {
			type: 'enum',
			default: 'h3',
			description:
				'Überschriften-Ebene des Titels; eine Stufe unter der Zwischenüberschrift, in der die Box steht.',
			options: {
				h2: { label: 'H2', vars: { headingLevel: 'h2' } },
				h3: { label: 'H3', vars: { headingLevel: 'h3' } },
				h4: { label: 'H4', vars: { headingLevel: 'h4' } }
			}
		},
		text: {
			type: 'text',
			example: true,
			default: 'Die Zahlen stammen aus der Erhebung von 2025 und wurden von der Redaktion geprüft.',
			description:
				'Der Hinweistext als reiner Text, ein oder wenige Sätze; der Baustein setzt ihn in einen Absatz (p).'
		},
		dismissible: {
			type: 'boolean',
			default: false,
			description: 'Zeigt einen Knopf, mit dem die Leserin die Box ausblendet (rechts oben).',
			vars: {
				dismissible: [
					'',
					`\t<button class="z-box__close-button" type="button" aria-label="Hinweis schließen">${CROSS}</button>\n`
				]
			}
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'box/close-label',
			fix: 'aria-label="Hinweis schließen" setzen.',
			level: 'error',
			text: 'Der Schließen-Knopf zeigt nur ein Kreuz und braucht deshalb einen Namen (aria-label).',
			check: ({ byClass, line }) =>
				byClass('z-box__close-button')
					.filter((el) => !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby'))
					.map((el) => ({
						rule: 'box/close-label',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Schließen-Knopf ohne Namen: Screenreader sagen nur „Taste“.',
						suggestion: 'aria-label="Hinweis schließen" setzen.'
					}))
		}
	],
	anatomy: {
		values: { dismissible: true },
		parts: [
			{
				selector: '.z-box',
				label: 'Fläche',
				text: 'Hinterlegte Fläche mit kleinem Radius, innen und unten ein Abstand.',
				properties: ['background-color', 'border-radius', 'padding', 'margin-bottom']
			},
			{
				selector: '.z-box__title',
				label: 'Titel',
				text: 'Eigene Zeile über dem Text.',
				properties: ['display', 'margin']
			},
			{
				selector: '.z-box__close-button',
				label: 'Schließen',
				text: 'Rechts oben, vom Text umflossen.',
				properties: ['float', 'margin']
			}
		]
	},
	behavior: {
		entries: [],
		notHandled: [
			'Kein Skript im Paket: Der Schließknopf (dismissible) tut nichts; Ausblenden (und sich merken, dass er zu ist) muss die Seite selbst'
		]
	},
	related: ['notice-box', 'toast-message'],
	provenance: {
		source:
			'zeit.de-Stylesheet (base.css), lokale Kopie, Stand Februar 2026; Markup aus den Klassen abgeleitet'
	}
};
