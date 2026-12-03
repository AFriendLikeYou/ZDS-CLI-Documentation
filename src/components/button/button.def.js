// @ts-check
/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'button',
	name: 'Button',
	category: 'Aktionen',
	level: 'atom',
	root: 'z-button',
	files: { css: 'button.css' },
	template: '<button type="{type}" class="z-button{classes}"{attrs}>{label}</button>',
	props: {
		type: {
			type: 'enum',
			default: 'button',
			description:
				'Art des Knopfs: button für Aktionen, submit sendet das Formular ab, in dem er steht.',
			options: {
				button: { label: 'Aktion', vars: { type: 'button' } },
				submit: { label: 'Absenden', vars: { type: 'submit' } }
			}
		},
		variant: {
			type: 'enum',
			default: 'default',
			description:
				'Gewicht der Aktion: default graue Fläche für nachrangige Aktionen, primary dunkle Fläche mit heller Schrift für die eine Hauptaktion, zplus rote Fläche mit weißer Schrift für Z+-Angebote.',
			figma: 'Type',
			options: {
				default: { label: 'Default', figma: 'Secondary' },
				primary: { label: 'Primary', class: 'z-button--primary' },
				zplus: { label: 'Z+', class: 'z-button--zplus', figma: 'Premium' }
			}
		},
		fullwidth: {
			type: 'boolean',
			default: false,
			description: 'Streckt den Button auf die Breite des Containers.',
			class: 'z-button--fullwidth'
		},
		disabled: {
			type: 'boolean',
			default: false,
			description:
				'Sperrt den Button (nativ). Auf zeit.de ohne eigenes Aussehen — nur nicht mehr klickbar.',
			attr: 'disabled',
			figma: 'State=Disabled'
		},
		label: {
			type: 'text',
			default: 'Speichern',
			description: 'Sichtbare Beschriftung, eine konkrete Verb-Aktion.',
			figma: 'Button Text'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true, figma: 'Default' },
		hover: { label: 'Hover', implemented: true, force: [':hover', ':focus'], figma: 'Hover' },
		focus: { label: 'Focus', implemented: true, force: [':focus', ':focus-visible'] },
		disabled: {
			label: 'Disabled',
			implemented: true,
			values: { disabled: true },
			figma: 'Disabled'
		},
		active: {
			label: 'Active',
			implemented: true,
			force: [':active'],
			note: 'Auf zeit.de umgesetzt (gedrückt), in Figma nicht vorhanden.'
		},
		loading: {
			label: 'Loading',
			implemented: false,
			note: 'Im Bestands-Modell genannt — weder in Figma noch im CSS.'
		}
	},
	rules: [
		{
			id: 'button/submit-disabled',
			level: 'warn',
			text: 'Den Absenden-Knopf nicht sperren: Er sieht wie auf zeit.de unverändert aus, und niemand erfährt, warum er nicht geht.',
			fix: 'Pflichtfelder mit required markieren (Input, Checkbox); dann nennt der Browser beim Absenden, was fehlt.',
			check: ({ root, line }) =>
				root
					.querySelectorAll('button.z-button[type="submit"][disabled]')
					.slice(0, 1)
					.map((el) => ({
						rule: 'button/submit-disabled',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: 'Gesperrter Absenden-Knopf: sieht aus wie aktiv und erklärt nichts.',
						suggestion:
							'Knopf aktiv lassen und Pflichtfelder mit required markieren (zds render checkbox --set required=true).'
					}))
		},
		{
			id: 'button/element',
			fix: 'Ein <button type="button"> oder <a href> verwenden.',
			level: 'warn',
			text: '.z-button gehört auf ein <button> (Aktion) oder ein <a href> (Seitenwechsel).',
			check: ({ byClass, line, inInteractive }) =>
				byClass('z-button')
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
						rule: 'button/element',
						level: 'warn',
						line: line(el),
						message: `.z-button auf <${el.tagName.toLowerCase()}>: nicht per Tastatur bedienbar ohne Nachbau.`,
						suggestion: 'Ein <button type="button"> oder <a href> verwenden.'
					}))
		},
		{
			id: 'button/type',
			fix: 'type="button" ergänzen (oder type="submit", wenn genau das gemeint ist).',
			level: 'warn',
			text: 'Ein <button> in einem Formular braucht ein type-Attribut; ohne es sendet er das Formular ab.',
			check: ({ byClass, line, ancestor }) =>
				byClass('z-button')
					// Nur im Formular wird ein Button ohne type zum Absende-Knopf.
					.filter(
						(el) =>
							el.tagName.toLowerCase() === 'button' &&
							!el.hasAttribute('type') &&
							ancestor(el, (n) => n.tagName.toLowerCase() === 'form')
					)
					.map((el) => ({
						rule: 'button/type',
						level: 'warn',
						line: line(el),
						message:
							'<button class="z-button"> ohne type: in einem Formular ist das ein Absende-Knopf.',
						suggestion: 'type="button" ergänzen (oder type="submit", wenn genau das gemeint ist).'
					}))
		},
		{
			id: 'button/link-disabled',
			fix: 'Den Link aus dem Markup nehmen oder ohne href ausliefern.',
			level: 'error',
			text: 'Ein Link im Button-Look lässt sich nicht mit disabled sperren.',
			check: ({ byClass, line }) =>
				byClass('z-button')
					.filter((el) => el.tagName.toLowerCase() === 'a' && el.hasAttribute('disabled'))
					.map((el) => ({
						rule: 'button/link-disabled',
						level: 'error',
						line: line(el),
						message: ':disabled greift auf einem <a> nicht — der Link bleibt klickbar.',
						suggestion: 'Den Link aus dem Markup nehmen oder ohne href ausliefern.'
					}))
		},
		{
			id: 'button/one-primary',
			fix: 'Eine Aktion bleibt Primary, die übrigen werden Default.',
			level: 'warn',
			text: 'Pro Aktionsgruppe nur eine Primary-Aktion.',
			check: ({ byClass, line, ancestor }) => {
				const parents = new Map();
				// Im Formular gilt die strengere Regel form/one-primary (grammar.js); nicht doppelt melden.
				const inForm = (/** @type {any} */ el) =>
					ancestor(el, (n) => n.tagName.toLowerCase() === 'form');
				for (const el of byClass('z-button--primary').filter((el) => !inForm(el))) {
					const p = el.parentNode;
					parents.set(p, [...(parents.get(p) ?? []), el]);
				}
				return [...parents.values()]
					.filter((group) => group.length > 1)
					.map((group) => ({
						rule: 'button/one-primary',
						level: 'warn',
						line: line(group[1]),
						message: `${group.length} Primary-Buttons in derselben Gruppe.`,
						suggestion: 'Eine Aktion bleibt Primary, die übrigen werden Default.'
					}));
			}
		},
		{
			id: 'button/action-last',
			fix: 'Den Primary-Button (oder die action-row) ans Ende des Formulars setzen, nach dem letzten Feld.',
			level: 'warn',
			text: 'In einem Formular steht die Hauptaktion (Button Primary) nach den Feldern: dort, wo man fertig ist, nicht darüber.',
			check: ({ root, line }) =>
				root
					.querySelectorAll('form')
					.filter((form) => !form.classList.contains('z-search-form'))
					.flatMap((form) => {
						const primaries = form.querySelectorAll('.z-button--primary');
						const fields = form.querySelectorAll(
							'input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]), select, textarea'
						);
						if (!primaries.length || !fields.length) return [];
						const at = (/** @type {any} */ el) => el.range?.[0] ?? 0;
						const lastAction = primaries[primaries.length - 1];
						const after = fields.filter((f) => at(f) > at(lastAction));
						return after.length
							? [
									{
										rule: 'button/action-last',
										level: /** @type {const} */ ('warn'),
										line: line(lastAction),
										message: `Hauptaktion vor ${after.length === 1 ? 'einem Feld' : `${after.length} Feldern`} des Formulars: Sie gehört ans Ende.`,
										suggestion:
											'Den Primary-Button (block action-row) nach dem letzten Feld setzen.'
									}
								]
							: [];
					})
		}
	],
	related: ['accordion'],
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=298-106',
		stateProp: 'State',
		// Für „Nach Figma ablegen“: Schlüssel der Komponente (Set „Standard“).
		key: 'cbffabf7642a5841f5c73c70fbc5ef8a15ae1f3e'
	},
	anatomy: {
		parts: [
			{
				selector: '.z-button',
				label: 'Fläche',
				text: 'Farbe je Variante; Radius und Innenabstand für alle gleich.',
				properties: ['background-color', 'border-radius', 'padding']
			},
			{
				selector: '.z-button',
				target: 'text',
				label: 'Beschriftung',
				text: 'Einzeilig — ein langes Label verbreitert den Button, statt umzubrechen.',
				properties: ['color', 'font-size', 'font-weight', 'line-height', 'white-space']
			}
		]
	},
	provenance: { source: 'zeit.de-Stylesheet (base.css), wörtlich übernommen am 2026-10-02' }
};
