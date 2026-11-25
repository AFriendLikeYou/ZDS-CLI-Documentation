// @ts-check
// Angelegt mit `npm run new -- hinweis-box`. Alles, was hier steht, erscheint automatisch auf der
// Doku-Seite, in der CLI, im MCP-Server und im Manifest.

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'hinweis-box',
	name: 'Hinweis-Box',
	category: 'Rückmeldung',
	root: 'z-hinweis-box',
	extraClasses: ['z-hinweis-box__text'],
	files: { css: 'hinweis-box.css' },
	// Das Markup. {classes} setzt die Klassen der Varianten ein, {text} den Text.
	template: '<div class="z-hinweis-box{classes}"><p class="z-hinweis-box__text">{text}</p></div>',
	props: {
		variante: {
			type: 'enum',
			default: 'standard',
			description: 'Wie auffällig die Komponente ist.',
			options: {
				standard: { label: 'Standard' },
				betont: { label: 'Betont', class: 'z-hinweis-box--emphasized' }
			}
		},
		text: {
			type: 'text',
			default: 'Beispieltext',
			description: 'Der sichtbare Text.'
		}
	},
	states: {
		ruhe: { label: 'Ruhe', implemented: true }
	},
	rules: [],
	related: [],
	provenance: { source: 'Neu im Paket (2026-10-13)' }
};
