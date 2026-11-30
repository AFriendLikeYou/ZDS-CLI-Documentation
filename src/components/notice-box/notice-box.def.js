// @ts-check
// Angelegt mit `npm run new -- notice-box`. Alles, was hier steht, erscheint automatisch auf der
// Doku-Seite, in der CLI, im MCP-Server und im Manifest.

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'notice-box',
	name: 'Notice Box',
	category: 'Rückmeldung',
	level: 'molecule',
	root: 'z-notice-box',
	extraClasses: ['z-notice-box__text'],
	files: { css: 'notice-box.css' },
	// Das Markup. {classes} setzt die Klassen der Varianten ein, {text} den Text.
	template: '<div class="z-notice-box{classes}"><p class="z-notice-box__text">{text}</p></div>',
	props: {
		variant: {
			type: 'enum',
			default: 'default',
			description:
				'Wie auffällig der Hinweis ist: default hellgraue Fläche, emphasized betont mit Fläche in Textfarbe und Schrift in Hintergrundfarbe.',
			options: {
				default: { label: 'Standard' },
				emphasized: { label: 'Betont', class: 'z-notice-box--emphasized' }
			}
		},
		text: {
			type: 'text',
			example: true,
			default: 'Beispieltext',
			description:
				'Der sichtbare Hinweis als reiner Text, ein oder zwei Sätze; der Baustein setzt ihn in einen Absatz (p).'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'notice-box/no-prefix',
			fix: 'Den Vorspann weglassen und gleich mit der Sache beginnen: „Ihr Abo endet am 1. März.“',
			level: 'warn',
			text: 'Der Text beginnt nicht mit „Hinweis:“, „Achtung:“, „Info:“ oder „Wichtig:“: Dass es ein Hinweis ist, zeigt die Box schon.',
			check: ({ byClass, line }) =>
				byClass('z-notice-box')
					.filter((el) =>
						/^(?:hinweis|achtung|info|information|wichtig|warnung|tipp|bitte beachten)\s*:/i.test(
							el.textContent.trim()
						)
					)
					.map((el) => ({
						rule: 'notice-box/no-prefix',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: `Notice Box beginnt mit „${el.textContent.trim().split(':')[0]}:“.`,
						suggestion:
							'Den Vorspann weglassen und gleich mit der Sache beginnen; für mehr Gewicht variant=emphasized.'
					}))
		}
	],
	related: [],
	provenance: { source: 'Neu im Paket (2026-10-13)' }
};
