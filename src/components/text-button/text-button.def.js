// @ts-check
/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'text-button',
	name: 'Text Button',
	category: 'Aktionen',
	level: 'atom',
	root: 'z-text-button',
	// Weitere Modifier der Produktion, die das Beispiel nicht zeigt (brauchen ein Icon aus z-icon):
	extraClasses: [
		'z-text-button--icon',
		'z-text-button--unpadded',
		'z-text-button--disabled',
		'z-text-button__arrow'
	],
	files: { css: 'text-button.css' },
	template:
		'<{tag}{typeAttr} class="z-text-button{classes}"{attrs}{hrefAttr}>{label}{arrowIcon}</{tag}>',
	props: {
		element: {
			type: 'enum',
			default: 'button',
			description:
				'button löst eine Aktion aus, link führt woandershin (dann mit href), etwa Themen-Links unter einer Bereichsüberschrift.',
			options: {
				button: {
					label: 'Knopf',
					vars: { tag: 'button', typeAttr: ' type="button"', hrefAttr: '' }
				},
				link: { label: 'Link', vars: { tag: 'a', typeAttr: '', hrefAttr: ' href="{href}"' } }
			}
		},
		href: {
			type: 'text',
			onlyWith: { element: 'link' },
			default: 'https://www.zeit.de/thema/beispiel',
			description:
				'Ziel des Links (https://… oder Pfad); nur mit element=link, sonst ist der Text Button ein <button>.',
			internal: true
		},
		size: {
			type: 'enum',
			default: 'default',
			description:
				'Größe: default normal, slim mit weniger Höhe, large mit größerer Schrift (16 px).',
			figma: 'Size',
			options: {
				default: { label: 'Default' },
				slim: { label: 'Slim', class: 'z-text-button--slim' },
				large: { label: 'Large', class: 'z-text-button--large' }
			}
		},
		weight: {
			type: 'enum',
			default: 'regular',
			description: 'Schriftstärke der Beschriftung: regular normal, bold fett.',
			figma: 'Weight',
			options: {
				regular: { label: 'Regular' },
				bold: { label: 'Bold', class: 'z-text-button--bold' }
			}
		},
		onImage: {
			type: 'boolean',
			default: false,
			description:
				'Helle Schrift für dunkle Bildflächen (im Playground die Bühne auf Dunkel stellen).',
			class: 'z-text-button--on-image'
		},
		disabled: {
			type: 'boolean',
			default: false,
			description:
				'Sperrt den Button (natives Attribut disabled). Nur für element=button: Ein Link lässt sich so nicht sperren.',
			attr: 'disabled',
			figma: 'State=Disabled'
		},
		arrow: {
			type: 'boolean',
			default: false,
			description:
				'Pfeil hinter der Beschriftung (14 px, Textfarbe 70), wie der Link zur ganzen Liste unter einem Bereich auf zeit.de (.headed-readmore: „Alle Podcasts ›“). Meist mit element=link.',
			vars: {
				arrowIcon: [
					'',
					' <svg class="z-text-button__arrow z-icon-stroke" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="m4 1 6 6-6 6"></path></svg>'
				]
			}
		},
		label: {
			type: 'text',
			default: 'Mehr anzeigen',
			description: 'Sichtbare Beschriftung, eine konkrete Aktion.',
			figma: 'Button Text'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true, figma: 'Default' },
		hover: { label: 'Hover', implemented: true, force: [':hover'], figma: 'Hover' },
		focus: { label: 'Focus', implemented: true, force: [':focus', ':focus-visible'] },
		disabled: {
			label: 'Disabled',
			implemented: true,
			values: { disabled: true },
			figma: 'Disabled'
		},
		active: {
			label: 'Aktiv',
			implemented: true,
			class: 'z-text-button--active',
			note: 'Gleiches Aussehen wie aria-expanded="true" — z. B. ein geöffnetes Menü.'
		}
	},
	rules: [
		{
			id: 'text-button/element',
			fix: 'Ein <button type="button"> oder <a href> verwenden.',
			level: 'warn',
			text: '.z-text-button gehört auf ein <button> (Aktion) oder ein <a href> (Seitenwechsel).',
			check: ({ byClass, line, inInteractive }) =>
				byClass('z-text-button')
					// Im Link, Button oder verknüpften Label ist das Umfeld bedienbar — kein Befund.
					.filter(
						(el) =>
							!['button', 'a'].includes(el.tagName.toLowerCase()) &&
							!inInteractive(el) &&
							!(
								el.tagName.toLowerCase() === 'label' &&
								(el.hasAttribute('for') || el.querySelector('input, select, textarea'))
							)
					)
					.map((el) => ({
						rule: 'text-button/element',
						level: 'warn',
						line: line(el),
						message: `.z-text-button auf <${el.tagName.toLowerCase()}>: ohne Nachbau nicht per Tastatur bedienbar.`,
						suggestion: 'Ein <button type="button"> oder <a href> verwenden.'
					}))
		},
		{
			id: 'text-button/type',
			fix: 'type="button" ergänzen.',
			level: 'warn',
			text: 'Ein <button> in einem Formular braucht ein type-Attribut; ohne es sendet er das Formular ab.',
			check: ({ byClass, line, ancestor }) =>
				byClass('z-text-button')
					// Nur im Formular wird ein Button ohne type zum Absende-Knopf.
					.filter(
						(el) =>
							el.tagName.toLowerCase() === 'button' &&
							!el.hasAttribute('type') &&
							ancestor(el, (n) => n.tagName.toLowerCase() === 'form')
					)
					.map((el) => ({
						rule: 'text-button/type',
						level: 'warn',
						line: line(el),
						message: '<button class="z-text-button"> ohne type.',
						suggestion: 'type="button" ergänzen.'
					}))
		},
		{
			id: 'text-button/link-disabled',
			fix: 'class="z-text-button--disabled" oder data-disabled="true", dazu aria-disabled="true" und tabindex="-1".',
			level: 'error',
			text: 'Ein Link im Text-Button-Look sperrt man mit --disabled oder data-disabled="true", nicht mit disabled.',
			check: ({ byClass, line }) =>
				byClass('z-text-button')
					.filter((el) => el.tagName.toLowerCase() === 'a' && el.hasAttribute('disabled'))
					.map((el) => ({
						rule: 'text-button/link-disabled',
						level: 'error',
						line: line(el),
						message:
							'disabled wirkt auf einem <a> nicht — der Link bleibt klickbar und sieht aktiv aus.',
						suggestion:
							'class="z-text-button--disabled" oder data-disabled="true", dazu aria-disabled="true" und tabindex="-1".'
					}))
		},
		{
			id: 'text-button/icon-label',
			fix: 'aria-label="…" mit der Aktion setzen, z. B. aria-label="Schließen".',
			level: 'error',
			text: 'Ein Text-Button nur mit Icon (--icon) braucht einen zugänglichen Namen (aria-label).',
			check: ({ byClass, line }) =>
				byClass('z-text-button--icon')
					.filter((el) => !el.getAttribute('aria-label') && !el.textContent.trim())
					.map((el) => ({
						rule: 'text-button/icon-label',
						level: 'error',
						line: line(el),
						message: 'Icon-Button ohne Namen: Screenreader sagen nur „Taste“.',
						suggestion: 'aria-label="…" mit der Aktion setzen, z. B. aria-label="Schließen".'
					}))
		}
	],
	related: ['button'],
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=1429-3708',
		stateProp: 'State'
	},
	anatomy: {
		parts: [
			{
				selector: '.z-text-button',
				label: 'Fläche',
				text: 'Ohne Hintergrund; erst Hover und Aktiv füllen sie.',
				properties: ['padding', 'border-radius', 'background-color', 'gap']
			},
			{
				selector: '.z-text-button',
				target: 'text',
				label: 'Beschriftung',
				text: 'Einzeilig, gedämpfte Textfarbe — wird beim Hover voll.',
				properties: ['color', 'font-size', 'line-height', 'white-space']
			}
		]
	},
	provenance: { source: 'zeit.de-Stylesheet (base.css), wörtlich übernommen am 2026-10-02' }
};
