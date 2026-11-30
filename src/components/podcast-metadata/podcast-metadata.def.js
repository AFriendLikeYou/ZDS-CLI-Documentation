// @ts-check
// Markup nach der gespeicherten Übersichtsseite einer Podcast-Serie von zeit.de (28.11.2026).
// Abweichungen des Pakets: Plattform-Icons aus dem Sprite, Abschnittstitel als h3 statt h4
// (unter der h2 des Podcast-Kopfs folgt sonst eine Lücke in der Überschriftenfolge).
import { headingLevel } from '../heading-level.js';
import {
	PLATFORM_EXAMPLE_HREFS,
	platformEntries,
	platformLinksProp
} from '../podcast-platforms.js';

/** Je Plattform ein Knopf; RSS-Feed mit eigenem Icon und ohne title, wie auf zeit.de. */
const buttons = (/** @type {unknown} */ list) =>
	platformEntries(list)
		.map(({ name, href, icon, rss }) => {
			const label = rss ? 'Podcast als RSS-Feed' : name;
			const symbol = rss ? 'podcast-subscribe' : (icon ?? 'link');
			const stroke = !rss && !icon ? ' z-icon-stroke' : '';
			return `\t\t\t<a class="z-text-button z-podcast-metadata__subscribe-button" href="${href}"${rss ? '' : ` title="Podcast bei ${name}"`}><svg class="svg-symbol z-icon${stroke}" aria-hidden="true"><use href="#svg-${symbol}"></use></svg>${label}</a>`;
		})
		.join('\n');

const section = (/** @type {string} */ title, /** @type {string} */ content) =>
	[
		'\t<div class="z-podcast-metadata__section">',
		`\t\t<{headingLevel} class="z-podcast-metadata__section-title">${title}</{headingLevel}>`,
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
			`\t\t<div class="z-podcast-metadata__section-content z-podcast-metadata__section-content--button-list">\n{platformButtons}\n\t\t</div>`
		),
		section(
			'Erscheinungsrhythmus',
			'\t\t<p class="z-podcast-metadata__section-content">{frequency}</p>'
		),
		section('Kontakt', '\t\t<p class="z-podcast-metadata__section-content">{contact}</p>'),
		'</div>'
	].join('\n'),
	derive: (values) => ({ platformButtons: buttons(values.platformLinks) }),
	// Die Plattform-Adressen der Vorgabe gehören zu „Alles gesagt?“: check meldet sie auf fertigen Seiten.
	exampleTexts: PLATFORM_EXAMPLE_HREFS,
	props: {
		headingLevel: headingLevel(
			'h3',
			'Ebene der vier Abschnittstitel (Info, Podcast abonnieren, Erscheinungsrhythmus, Kontakt): h3 unter dem Podcast-Kopf (h2), h2 direkt unter der Seitenüberschrift.'
		),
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
			description:
				'Wann neue Folgen erscheinen, als kurze Angabe, etwa „Jeden Freitag“; die Überschrift „Erscheinungsrhythmus“ setzt der Baustein.'
		},
		platformLinks: platformLinksProp(),
		contact: {
			type: 'text',
			default: 'allesgesagt@zeit.de',
			description:
				'Kontaktadresse der Redaktion als Text, meist eine E-Mail-Adresse; sie wird nicht verlinkt. Die Überschrift „Kontakt“ setzt der Baustein.'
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
