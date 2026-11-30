// @ts-check
// Proof of Concept: eine Web Component, die auf bestehenden Bausteinen aufsetzt.
// Aussehen kommt von Button und Inline-Hinweis (z-notification-inline); das Tag
// <zon-copy-link> bringt nur das Verhalten mit (copy-link.js). Neu im Paket, kein
// Gegenstück auf zeit.de oder in Figma.

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'copy-link',
	name: 'Copy Link',
	category: 'Aktionen',
	level: 'molecule',
	root: 'z-copy-link',
	extraClasses: ['z-copy-link__hint', 'z-copy-link--copied'],
	files: { css: 'copy-link.css', js: 'copy-link.js' },
	template: [
		'<zon-copy-link class="z-copy-link" url="{url}">',
		'\t<button type="button" class="z-button{classes}">{label}</button>',
		'\t<span class="z-notification-inline z-copy-link__hint" role="status">{hintText}</span>',
		'</zon-copy-link>'
	].join('\n'),
	props: {
		variant: {
			type: 'enum',
			default: 'default',
			description:
				'Wie beim Button: Standard (default) für nachrangige Aktionen, Primary (primary) für die Hauptaktion.',
			figma: 'Variante',
			options: {
				default: { label: 'Standard' },
				primary: { label: 'Primary', class: 'z-button--primary' }
			}
		},
		label: {
			type: 'text',
			default: 'Link kopieren',
			description:
				'Beschriftung des Knopfs, ein Verb wie „Link kopieren“; was kopiert wird, steht in url.',
			figma: 'Beschriftung'
		},
		hintText: {
			type: 'text',
			aliases: ['hint'],
			default: 'Link kopiert',
			description: 'Kurzer Hinweis nach dem Klick; wird auch vorgelesen.',
			figma: 'Hinweis'
		},
		url: {
			type: 'text',
			default: 'https://www.zeit.de/',
			description: 'Adresse, die kopiert wird. Fehlt sie, kopiert der Knopf die Adresse der Seite.'
		}
	},
	// Die Schlüssel hover und focus sind dieselben wie beim Button: So greifen dessen
	// erzwungene Zustände (.z-button.zds-force-hover) auch hier.
	states: {
		default: { label: 'Ruhe', implemented: true, figma: 'Ruhe' },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-button',
			figma: 'Hover'
		},
		focus: { label: 'Focus', implemented: true, force: [':focus-visible'], target: 'z-button' },
		copied: {
			label: 'Kopiert',
			implemented: true,
			class: 'z-copy-link--copied',
			figma: 'Kopiert'
		}
	},
	rules: [
		{
			id: 'copy-link/button',
			fix: '<button type="button" class="z-button">Link kopieren</button> hineinsetzen.',
			level: 'error',
			text: 'Im Tag steht ein echtes <button>: Es ist ohne Maus bedienbar und wird als Knopf vorgelesen.',
			check: ({ byClass, line }) =>
				byClass('z-copy-link')
					.filter((el) => !el.querySelector('button'))
					.map((el) => ({
						rule: 'copy-link/button',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: '<zon-copy-link> ohne <button>.',
						suggestion:
							'<button type="button" class="z-button">Link kopieren</button> hineinsetzen.'
					}))
		},
		{
			id: 'copy-link/hint-status',
			fix: 'role="status" ergänzen.',
			level: 'warn',
			text: 'Der Hinweis trägt role="status", damit „Link kopiert“ auch vorgelesen wird.',
			check: ({ byClass, line }) =>
				byClass('z-copy-link__hint')
					.filter((el) => el.getAttribute('role') !== 'status')
					.map((el) => ({
						rule: 'copy-link/hint-status',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: 'Hinweis ohne role="status": Screenreader erfahren nicht, dass kopiert wurde.',
						suggestion: 'role="status" ergänzen.'
					}))
		}
	],
	anatomy: {
		values: {},
		parts: [
			{
				selector: '.z-button',
				label: 'Knopf',
				text: 'Der bekannte Button aus dem Designsystem, unverändert.',
				properties: []
			},
			{
				selector: '.z-copy-link__hint',
				label: 'Hinweis',
				text: 'Der Inline-Hinweis von zeit.de; erscheint über dem Knopf und verschwindet nach 2 Sekunden.',
				properties: ['bottom', 'transition']
			}
		]
	},
	behavior: {
		entries: [
			{
				trigger: 'Klick auf den Knopf in <zon-copy-link>',
				effect:
					'Adresse aus dem Attribut url (sonst die der Seite) in die Zwischenablage, Hinweis 2 s sichtbar und per role="status" angesagt, Ereignis zon-copy',
				source: 'paket'
			}
		],
		notHandled: [
			'Ohne Zwischenablage-Recht (etwa eingebettet) passiert nichts, auch kein Fehlerhinweis'
		]
	},
	related: ['button', 'toast-message'],
	provenance: { source: 'Proof of Concept, neu im Paket (2026-10-13)' }
};
