// @ts-check
// Markup nach der gespeicherten Übersichtsseite einer Podcast-Serie von zeit.de (28.11.2026).
// Abweichungen des Pakets: Platzhalterbild, ohne versteckten Merken-Knopf.

import { instantiate } from '../../core/instantiate.js';
import followButton from '../follow-button/follow-button.def.js';
import { IMAGE_SRC_DESCRIPTION, imageSrc } from '../image-src.js';
import { headingLevel } from '../heading-level.js';

const placeholder = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384" viewBox="0 0 384 384"><rect width="100%" height="100%" fill="#d8d8d8"/></svg>'
)}`;

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'podcast-header',
	name: 'Podcast Header',
	category: 'Inhalt',
	level: 'organism',
	root: 'z-podcast-header',
	extraClasses: [
		'z-podcast-header__image',
		'z-podcast-header__heading',
		'z-podcast-header__kicker',
		'z-podcast-header__title',
		'z-podcast-header__summary',
		'z-podcast-header__frequency',
		'z-podcast-header__actions'
	],
	files: { css: 'podcast-header.css' },
	preview: 'fill',
	template: [
		'<div class="z-podcast-header{classes}" style="--z-podcast-header-color: {color};">',
		`\t<img class="z-podcast-header__image" src="{mediaSrc}" alt="" width="192" height="192">`,
		'\t<div class="z-podcast-header__heading">',
		'\t\t<span class="z-podcast-header__kicker">{kicker}</span>',
		'\t\t<{headingLevel} class="z-podcast-header__title">{title}</{headingLevel}>',
		'\t</div>',
		'\t<p class="z-podcast-header__summary">{summary}</p>',
		'\t<p class="z-podcast-header__frequency">{frequency}</p>',
		'\t<div class="z-podcast-header__actions">',
		'{follow}',
		'\t</div>',
		'</div>'
	].join('\n'),
	// Eigenes Bild statt des Platzhalters; nur sichere Adressen (image-src.js).
	derive: (values) => ({ mediaSrc: imageSrc(values.imageSrc, placeholder, placeholder) }),
	props: {
		following: {
			type: 'boolean',
			default: false,
			description:
				'Schon gefolgt: Der Knopf sagt „Gefolgt“ und trägt aria-pressed="true". Auf zeit.de setzt das Skript den Zustand.',
			vars: {
				follow: [
					`\t\t${instantiate(followButton)}`,
					`\t\t${instantiate(followButton, { following: true })}`
				]
			}
		},
		color: {
			type: 'text',
			example: true,
			default: '#ffd025',
			description:
				'Farbe des Podcasts; die Fläche zeigt sie zu 30 % (color-mix). Auf zeit.de je Podcast eigen, „Alles gesagt?“ ist #ffd025.'
		},
		kicker: {
			type: 'text',
			example: true,
			default: 'Der unendliche Interviewpodcast',
			description: 'Zeile über dem Namen: was für ein Podcast.'
		},
		title: {
			type: 'text',
			example: true,
			default: 'Alles gesagt?',
			description:
				'Name des Podcasts, etwa „Alles gesagt?“; Überschrift des Kopfs, Ebene in headingLevel.'
		},
		headingLevel: headingLevel(
			'h2',
			'Ebene des Podcast-Titels: h2 direkt unter der Seitenüberschrift, h3 unter einem weiteren Bereichstitel.'
		),
		summary: {
			type: 'text',
			example: true,
			default:
				'Christoph Amend und Jochen Wegner befragen in ihrem Interviewpodcast außergewöhnliche Menschen – so lange, bis sie selbst erklären, dass »alles gesagt« sei.',
			description: 'Ein, zwei Sätze zum Podcast: worum es geht und wer spricht. Reiner Text.'
		},
		frequency: {
			type: 'text',
			default: 'Alle zwei bis drei Wochen',
			description:
				'Wann neue Folgen erscheinen, als kurze Angabe ohne Satzzeichen, etwa „Jeden Freitag“ oder „Alle zwei bis drei Wochen“.'
		},
		imageSrc: {
			type: 'text',
			default: '',
			description: `${IMAGE_SRC_DESCRIPTION} Hier das Cover der Serie; es schmückt nur (alt=""), den Namen trägt der Titel.`
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		following: { label: 'Gefolgt', implemented: true, values: { following: true } }
	},
	rules: [
		{
			id: 'podcast-header/follow-pressed',
			fix: 'Den Folgen-Knopf mit aria-pressed versehen: "false" vor dem Folgen, "true" danach.',
			level: 'error',
			text: 'Der Folgen-Knopf ist ein Umschalter: aria-pressed sagt, ob man dem Podcast schon folgt.',
			check: ({ byClass, line }) =>
				byClass('z-podcast-header__actions')
					.flatMap((a) => a.querySelectorAll('button.z-button'))
					.filter((b) => !['true', 'false'].includes(b.getAttribute('aria-pressed') ?? ''))
					.map((b) => ({
						rule: 'podcast-header/follow-pressed',
						level: /** @type {const} */ ('error'),
						line: line(b),
						message: 'Folgen-Knopf ohne aria-pressed.',
						suggestion:
							'Den Folgen-Knopf mit aria-pressed versehen: "false" vor dem Folgen, "true" danach.'
					}))
		}
	],
	related: ['audio-player', 'image-header', 'follow-button'],
	anatomy: {
		parts: [
			{
				selector: '.z-podcast-header',
				label: 'Fläche',
				text: 'Farbe des Podcasts zu 30 %; ab 768 px gerundet, mit 32 px Innenabstand.',
				properties: ['background-color', 'padding', 'border-radius']
			},
			{
				selector: '.z-podcast-header__image',
				label: 'Cover',
				text: 'Quadratisch, 72 px, ab 768 px 192 px, rechts neben dem Text.',
				properties: ['height', 'border-radius']
			},
			{
				selector: '.z-podcast-header__title',
				label: 'Name',
				text: '32 px, ab 768 px 42 px.',
				properties: ['font-size', 'line-height']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (podcastheader.css) und gespeicherte Übersichtsseite einer Podcast-Serie, beides vom 2026-11-28'
	}
};
