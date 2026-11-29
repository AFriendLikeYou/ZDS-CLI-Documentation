// @ts-check
// Angelegt mit `npm run new -- notice-box`. Alles, was hier steht, erscheint automatisch auf der
// Doku-Seite, in der CLI, im MCP-Server und im Manifest.

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'notice-box',
	name: 'Notice Box',
	category: 'Rückmeldung',
	root: 'z-notice-box',
	extraClasses: ['z-notice-box__text'],
	files: { css: 'notice-box.css' },
	// Das Markup. {classes} setzt die Klassen der Varianten ein, {text} den Text.
	template: '<div class="z-notice-box{classes}"><p class="z-notice-box__text">{text}</p></div>',
	props: {
		variant: {
			type: 'enum',
			default: 'default',
			description: 'Wie auffällig die Komponente ist.',
			options: {
				default: { label: 'Standard' },
				emphasized: { label: 'Betont', class: 'z-notice-box--emphasized' }
			}
		},
		text: {
			type: 'text',
			example: true,
			default: 'Beispieltext',
			description: 'Der sichtbare Text.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [],
	related: [],
	provenance: { source: 'Neu im Paket (2026-10-13)' }
};
