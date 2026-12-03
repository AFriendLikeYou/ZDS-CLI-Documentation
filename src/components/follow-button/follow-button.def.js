// @ts-check
// Markup nach der gespeicherten Startseite von zeit.de (Bereich „Der Mörder meiner Mutter“, 28.11.2026):
// <button class="z-button follow-button" aria-pressed="false">Podcast folgen</button> neben der
// Bereichsüberschrift. Abweichungen des Pakets: Klasse z-follow-button, Zustand gefolgt als Klasse
// --followed (zeit.de: .followed, vom Skript gesetzt); ohne Glocke und Menü, deren Markup nicht vorlag.

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'follow-button',
	name: 'Follow Button',
	category: 'Aktionen',
	level: 'atom',
	root: 'z-follow-button',
	extraClasses: [
		'z-button',
		'z-follow-button--followed',
		'z-follow-button--heading',
		'z-follow-button-wrapper'
	],
	files: { css: 'follow-button.css', js: 'follow-button.js' },
	template:
		'{wrapStart}<button type="button" class="z-button z-follow-button{classes}" aria-pressed="{pressed}">{text}</button>{wrapEnd}',
	derive: (values) => ({
		text: values.following === true || values.following === 'true' ? '{followingLabel}' : '{label}'
	}),
	props: {
		placement: {
			type: 'enum',
			default: 'standalone',
			description:
				'Wo der Knopf steht. Allein (standalone): überall sichtbar, etwa im Podcast Header. Überschrift (heading): in der Stelle „Aktion“ einer Section, nur ab 48em sichtbar (zeit.de .headed-meta .follow-button). Darunter (below): eigene Zeile unter dem Bereich, nur auf dem Handy (zeit.de .headed-follow-button-wrapper). Für Bereiche beide setzen: einen in die Überschrift, einen darunter.',
			options: {
				standalone: { label: 'Allein', vars: { wrapStart: '', wrapEnd: '' } },
				heading: {
					label: 'Überschrift',
					class: 'z-follow-button--heading',
					vars: { wrapStart: '', wrapEnd: '' }
				},
				below: {
					label: 'Darunter',
					vars: { wrapStart: '<div class="z-follow-button-wrapper">', wrapEnd: '</div>' }
				}
			}
		},
		following: {
			type: 'boolean',
			default: false,
			description:
				'Schon gefolgt: Rahmen statt Fläche, aria-pressed="true" und der Text aus followingLabel. Auf zeit.de setzt das Skript den Zustand.',
			class: 'z-follow-button--followed',
			vars: { pressed: ['false', 'true'] }
		},
		label: {
			type: 'text',
			default: 'Podcast folgen',
			description:
				'Text vor dem Folgen, sagt wem: „Podcast folgen“, „Serie folgen“, „Thema folgen“, „Autorin folgen“.'
		},
		followingLabel: {
			type: 'text',
			onlyWith: 'following',
			default: 'Gefolgt',
			description: 'Text des Knopfs, solange man folgt (following=true), etwa „Gefolgt“.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		hover: { label: 'Hover', implemented: true, force: [':hover'] },
		following: { label: 'Gefolgt', implemented: true, values: { following: true } }
	},
	rules: [
		{
			id: 'follow-button/pressed',
			fix: 'aria-pressed setzen: "false" vor dem Folgen, "true" danach.',
			level: 'error',
			text: 'Der Folgen-Knopf ist ein Umschalter: aria-pressed sagt, ob man schon folgt.',
			check: ({ byClass, line }) =>
				byClass('z-follow-button')
					.filter((b) => !['true', 'false'].includes(b.getAttribute('aria-pressed') ?? ''))
					.map((b) => ({
						rule: 'follow-button/pressed',
						level: /** @type {const} */ ('error'),
						line: line(b),
						message: 'Folgen-Knopf ohne aria-pressed.',
						suggestion: 'aria-pressed setzen: "false" vor dem Folgen, "true" danach.'
					}))
		}
	],
	behavior: {
		entries: [
			{
				trigger:
					'Klick auf .z-follow-button (auch in teaser cellFollow, author-header, centerpage-header)',
				effect:
					'aria-pressed und Klasse z-follow-button--followed schalten um, Text „Gefolgt“; beim Entfolgen zurück auf die ursprüngliche Beschriftung',
				source: 'beides'
			},
			{
				trigger: 'Klick auf .z-follow-button',
				effect:
					'Ereignis z-follow-change (detail.following) am Knopf; die Anbindung an den Server übernimmt die Seite, setFollowing(button, following) setzt den Zustand ohne Ereignis',
				source: 'paket'
			},
			{
				trigger: 'Klick, angemeldet',
				effect:
					'erst nach Antwort des Servers schaltet der Zustand um; der Knopf verliert den Fokus (blur)',
				source: 'zeit.de'
			},
			{
				trigger: 'Klick, nicht angemeldet',
				effect: 'Hinweis zum Anmelden erscheint, der Zustand bleibt',
				source: 'zeit.de'
			},
			{
				trigger: 'Folgen gelungen',
				effect: 'Toast „In Ihren gefolgten Inhalten“ mit Link „Ansehen“',
				source: 'zeit.de'
			}
		],
		notHandled: [
			'Das Paket schaltet sofort um und fragt keinen Server; scheitert die Anfrage der Seite, setzt sie den Zustand mit setFollowing zurück',
			'keine Ladeanzeige und keine Fehlermeldung, wenn die Anfrage scheitert (auch auf zeit.de nicht)'
		]
	},
	related: ['button', 'section', 'podcast-header'],
	anatomy: {
		parts: [
			{
				selector: '.z-follow-button',
				label: 'Knopf',
				text: 'Button mit Fläche; gefolgt nur ein Rahmen in border-100, Übergang 0,3 s.',
				properties: ['background-color', 'outline-color']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (base.css, .follow-button) und gespeicherte Startseite, alles vom 2026-11-28'
	},
	// Figma: Komponenten-Set „Folgen-Button / Web“ in der ZDS-Library
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=22662-1522'
	}
};
