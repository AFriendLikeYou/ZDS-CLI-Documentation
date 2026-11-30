// @ts-check
// Markup nach gespeicherten Seiten von zeit.de (27.11.2026): .bookmark sitzt auf einem Text Button.
// zeit.de rendert den Knopf mit hidden und zeigt ihn erst per Skript; das Paket lässt hidden weg.

/** Umriss aus dem Icon-Sprite; die Füllung zeichnet ::before darüber. */
const ICON =
	'<svg class="svg-symbol z-bookmark__icon z-icon z-icon-stroke" aria-hidden="true"><use href="#svg-bookmark"></use></svg>';

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'bookmark',
	name: 'Bookmark',
	category: 'Aktionen',
	level: 'atom',
	root: 'z-bookmark',
	files: { css: 'bookmark.css' },
	extraClasses: ['z-bookmark__icon'],
	template: `<button type="button" class="z-bookmark z-text-button{classes}" aria-label="{label}" title="{label}" aria-pressed="{pressed}"{attrs}>${ICON}</button>`,
	props: {
		bookmarked: {
			type: 'boolean',
			default: false,
			description:
				'Ist der Artikel gemerkt? Füllt das Lesezeichen von oben und setzt aria-pressed gemeinsam.',
			class: 'z-bookmark--active',
			vars: { pressed: ['false', 'true'] }
		},
		noAnimation: {
			type: 'boolean',
			default: false,
			description:
				'Schaltet die Füll-Animation ab — für den ersten Zustand beim Laden der Seite, damit gemerkte Artikel nicht alle gleichzeitig aufleuchten.',
			attr: 'data-prevent-animation'
		},
		onImage: {
			type: 'boolean',
			default: false,
			description: 'Hell auf dunklem Bild, etwa im Kopf einer Ausgabe (Text Button --on-image).',
			class: 'z-text-button--on-image'
		},
		label: {
			type: 'text',
			default: 'Artikel merken',
			description:
				'Name für Screenreader und Tooltip (title): „Artikel merken“ oder „Ausgabe merken“. Bleibt gleich; ob gemerkt ist, sagt aria-pressed.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		bookmarked: { label: 'Gemerkt', implemented: true, values: { bookmarked: true } },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-text-button',
			note: 'Hover und Fokus kommen vom Text Button.'
		},
		focus: {
			label: 'Focus',
			implemented: true,
			force: [':focus', ':focus-visible'],
			target: 'z-text-button'
		}
	},
	rules: [
		{
			id: 'bookmark/pressed-sync',
			fix: 'Beides gemeinsam umschalten.',
			level: 'error',
			text: 'z-bookmark--active und aria-pressed="true" gehören zusammen — sonst sehen Sehende „gemerkt“ und Screenreader sagen „nicht gemerkt“.',
			check: ({ byClass, line }) =>
				byClass('z-bookmark').flatMap((el) => {
					const active = el.classList.contains('z-bookmark--active');
					const pressed = el.getAttribute('aria-pressed') === 'true';
					return active === pressed
						? []
						: [
								{
									rule: 'bookmark/pressed-sync',
									level: /** @type {const} */ ('error'),
									line: line(el),
									message: `z-bookmark--active ist ${active ? 'gesetzt' : 'nicht gesetzt'}, aria-pressed sagt "${el.getAttribute('aria-pressed')}".`,
									suggestion: 'Beides gemeinsam umschalten.'
								}
							];
				})
		},
		{
			id: 'bookmark/text-button',
			fix: '<button type="button" class="z-bookmark z-text-button" aria-label="Artikel merken" title="Artikel merken" aria-pressed="false">…</button>',
			level: 'error',
			text: 'z-bookmark sitzt auf einem <button class="z-text-button">; erst der Text Button bringt Größe, Hover und Fokus.',
			check: ({ byClass, line }) =>
				byClass('z-bookmark')
					.filter(
						(el) => el.tagName.toLowerCase() !== 'button' || !el.classList.contains('z-text-button')
					)
					.map((el) => ({
						rule: 'bookmark/text-button',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: '.z-bookmark ohne <button class="z-text-button">.',
						suggestion:
							'<button type="button" class="z-bookmark z-text-button" aria-label="Artikel merken" title="Artikel merken" aria-pressed="false">…</button>'
					}))
		}
	],
	behavior: {
		entries: [],
		notHandled: [
			'Kein Skript im Paket: aria-pressed beim Klick umschalten (und speichern) muss die Seite selbst'
		]
	},
	related: ['text-button', 'icon'],
	anatomy: {
		values: { bookmarked: true },
		parts: [
			{
				selector: '.z-bookmark__icon',
				css: '.z-bookmark',
				label: 'Umriss',
				text: 'Linien-Icon „bookmark“ aus dem Sprite, in der Textfarbe.',
				properties: ['position']
			},
			{
				selector: '.z-bookmark',
				target: 'before',
				label: 'Füllung',
				text: 'Dieselbe Form als Maske, die sich in 300 ms von oben mit der Textfarbe füllt.',
				properties: ['mask-position', 'transition']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (base.css, Klasse .bookmark und @property --bookmark-icon-fill) und gespeicherte Seiten, beides vom 2026-11-27'
	}
};
