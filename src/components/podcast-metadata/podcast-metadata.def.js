// @ts-check
// Markup nach der gespeicherten Übersichtsseite einer Podcast-Serie von zeit.de (28.11.2026).
// Abweichungen des Pakets: Plattform-Icons aus dem Sprite, Abschnittstitel als h3 statt h4
// (unter der h2 des Podcast-Kopfs folgt sonst eine Lücke in der Überschriftenfolge).

// Adressen von „Alles gesagt?“ wie auf allen drei gespeicherten Podcast-Seiten (wie popover und podcast-player).
const PLATFORMS = [
	['Spotify', 'podcast-spotify', 'https://open.spotify.com/show/6YMJMAh8zJcCwHwe5kSmjT'],
	['Apple Podcasts', 'podcast-itunes', 'https://podcasts.apple.com/podcast/id1374777021'],
	['Deezer', 'podcast-deezer', 'https://www.deezer.com/us/show/56975'],
	[
		'Podcast als RSS-Feed',
		'podcast-subscribe',
		'https://www.zeit.de/podcasts/alles-gesagt/rss-podcatcher'
	]
];

const buttons = PLATFORMS.map(
	([name, icon, href]) =>
		`\t\t\t<a class="z-text-button z-podcast-metadata__subscribe-button" href="${href}"${name.startsWith('Podcast') ? '' : ` title="Podcast bei ${name}"`}><svg class="svg-symbol z-icon" aria-hidden="true"><use href="#svg-${icon}"></use></svg>${name}</a>`
).join('\n');

const section = (/** @type {string} */ title, /** @type {string} */ content) =>
	[
		'\t<div class="z-podcast-metadata__section">',
		`\t\t<h3 class="z-podcast-metadata__section-title">${title}</h3>`,
		content,
		'\t</div>'
	].join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'podcast-metadata',
	name: 'Podcast Metadata',
	category: 'Inhalt',
	level: 'molecule',
	root: 'z-podcast-metadata',
	extraClasses: [
		'z-podcast-metadata__section',
		'z-podcast-metadata__section-title',
		'z-podcast-metadata__section-content',
		'z-podcast-metadata__section-content--button-list',
		'z-podcast-metadata__subscribe-button'
	],
	files: { css: 'podcast-metadata.css' },
	preview: 'fill',
	template: [
		'<div class="z-podcast-metadata{classes}">',
		section('Info', '\t\t<p class="z-podcast-metadata__section-content">{info}</p>'),
		section(
			'Podcast abonnieren',
			`\t\t<div class="z-podcast-metadata__section-content z-podcast-metadata__section-content--button-list">\n${buttons}\n\t\t</div>`
		),
		section(
			'Erscheinungsrhythmus',
			'\t\t<p class="z-podcast-metadata__section-content">{frequency}</p>'
		),
		section('Kontakt', '\t\t<p class="z-podcast-metadata__section-content">{contact}</p>'),
		'</div>'
	].join('\n'),
	props: {
		info: {
			type: 'text',
			example: true,
			default:
				'Die Interviewer Christoph Amend und Jochen Wegner sind auf alles vorbereitet – und haben Hunderte Fragen und meistens auch ein paar Spiele für ihren Gast dabei.',
			description: 'Beschreibung des Podcasts mit Mitwirkenden.'
		},
		frequency: {
			type: 'text',
			default: 'Alle zwei bis drei Wochen',
			description: 'Wann neue Folgen erscheinen.'
		},
		contact: {
			type: 'text',
			default: 'allesgesagt@zeit.de',
			description: 'Kontaktadresse der Redaktion.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-podcast-metadata__subscribe-button',
			note: 'Plattform-Knöpfe: Fläche background-20.'
		}
	},
	rules: [
		{
			id: 'podcast-metadata/section-title',
			fix: 'Jeden Abschnitt mit einer Überschrift (.z-podcast-metadata__section-title, h3 unter dem Podcast-Kopf) beginnen.',
			level: 'warn',
			text: 'Jeder Abschnitt beginnt mit einer Überschrift (Info, Podcast abonnieren, Erscheinungsrhythmus, Kontakt).',
			check: ({ byClass, line }) =>
				byClass('z-podcast-metadata__section')
					.filter((s) => !s.querySelector('h2, h3, h4, h5'))
					.map((s) => ({
						rule: 'podcast-metadata/section-title',
						level: /** @type {const} */ ('warn'),
						line: line(s),
						message: 'Abschnitt ohne Überschrift.',
						suggestion:
							'Jeden Abschnitt mit einer Überschrift (.z-podcast-metadata__section-title, h3 unter dem Podcast-Kopf) beginnen.'
					}))
		}
	],
	related: ['podcast-header', 'text-button'],
	anatomy: {
		parts: [
			{
				selector: '.z-podcast-metadata__section-title',
				label: 'Abschnittstitel',
				text: '14 px, gedämpft.',
				properties: ['color', 'font-size']
			},
			{
				selector: '.z-podcast-metadata__subscribe-button',
				label: 'Plattform',
				text: 'Text Button mit Logo auf grauer Fläche.',
				properties: ['background-color']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (podcastmetadata.css) und gespeicherte Übersichtsseite einer Podcast-Serie, beides vom 2026-11-28'
	}
};
