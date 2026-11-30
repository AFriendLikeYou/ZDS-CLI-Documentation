// @ts-check
// Markup nach dem gespeicherten Podcast-Artikel von zeit.de („Alles gesagt?“, 28.11.2026). Abspielen
// ist die Komponente Audio Player (size=large), „Abonnieren“ die Komponente Popover. Abweichungen des
// Pakets: Platzhalterbild, Farbe als Hex statt RGB-Tripel, Icons aus dem Sprite.
import { instantiate } from '../../core/instantiate.js';
import audioPlayer from '../audio-player/audio-player.def.js';
import popover from '../popover/popover.def.js';
import { IMAGE_SRC_DESCRIPTION, imageSrc } from '../image-src.js';
import { PLATFORM_EXAMPLE_HREFS, platformLinksProp } from '../podcast-platforms.js';

const placeholder = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="100%" height="100%" fill="#d8d8d8"/></svg>'
)}`;

const indent = (/** @type {string} */ html, /** @type {string} */ tabs) =>
	html
		.split('\n')
		.map((l) => tabs + l)
		.join('\n');

const AUDIO = indent(
	instantiate(audioPlayer, {
		size: 'large',
		type: 'podcast',
		duration: '{duration}',
		label: 'Folge abspielen',
		src: 'https://media-delivery.zeit.de/beispiel-folge.mp3'
	}),
	'\t\t\t\t'
);

/** „Abonnieren“: das Popover mit den Plattform-Links dieses Podcasts. @param {unknown} links */
export const subscribe = (links) =>
	indent(instantiate(popover, { platformLinks: /** @type {any} */ (links) }), '\t\t\t');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'podcast-player',
	name: 'Podcast Player',
	category: 'Medien',
	level: 'organism',
	root: 'z-podcast-player',
	extraClasses: [
		'z-podcast-player--article-header',
		'z-podcast-player__content',
		'z-podcast-player__cover',
		'z-podcast-player__image',
		'z-podcast-player__info',
		'z-podcast-player__headline',
		'z-podcast-player__kicker',
		'z-podcast-player__kicker-text',
		'z-podcast-player__title',
		'z-podcast-player__audio',
		'z-podcast-player__footer',
		'z-podcast-player__links',
		'z-text-button',
		'visually-hidden'
	],
	files: { css: 'podcast-player.css' },
	preview: 'fill',
	template: [
		'<div class="z-podcast-player{classes}" style="--z-podcast-player-color: {color};">',
		'\t<div class="z-podcast-player__content">',
		'\t\t<div class="z-podcast-player__cover">',
		`\t\t\t<img class="z-podcast-player__image" src="{mediaSrc}" width="200" height="200" alt="">`,
		'\t\t</div>',
		'\t\t<div class="z-podcast-player__info">',
		'\t\t\t<{headingTag} class="z-podcast-player__headline">',
		'\t\t\t\t<span class="z-podcast-player__kicker"><span class="z-podcast-player__kicker-text">{kicker}</span></span><span class="visually-hidden">: </span>',
		'\t\t\t\t<span class="z-podcast-player__title">{title}</span>',
		'\t\t\t</{headingTag}>',
		'\t\t\t<div class="z-podcast-player__audio">',
		AUDIO,
		'\t\t\t</div>',
		'\t\t</div>',
		'\t</div>',
		'\t<div class="z-podcast-player__footer">',
		'\t\t<div class="z-podcast-player__links">',
		'{subscribe}',
		'\t\t\t<a class="z-text-button" href="{seriesHref}">Alle Folgen<svg class="svg-symbol z-icon" aria-hidden="true"><use href="#svg-chevron-right"></use></svg></a>',
		'\t\t</div>',
		'\t</div>',
		'</div>'
	].join('\n'),
	// Eigenes Bild statt des Platzhalters; nur sichere Adressen (image-src.js).
	derive: (values) => ({
		mediaSrc: imageSrc(values.imageSrc, placeholder, placeholder),
		subscribe: subscribe(values.platformLinks)
	}),
	// Die Plattform-Adressen der Vorgabe gehören zu „Alles gesagt?“: check meldet sie auf fertigen Seiten.
	exampleTexts: PLATFORM_EXAMPLE_HREFS,
	props: {
		articleHeader: {
			type: 'boolean',
			default: true,
			description:
				'Im Kopf des Podcast-Artikels (zeit.de .article-header--podcast): höchstens 55,75 rem breit und mittig, größeres Cover (260 px, ab 768 px 192 px), Titel 34 px, ab 980 px 42 px, mehr Innenabstand. Auf zeit.de steht der Player nur dort.',
			class: 'z-podcast-player--article-header'
		},
		headingLevel: {
			type: 'enum',
			default: 'h1',
			description:
				'Überschriftenebene. Im Podcast-Artikel ist der Player der Kopf der Seite und trägt die h1 (wie auf zeit.de); steht er weiter unten, h2.',
			options: {
				h1: { label: 'H1', vars: { headingTag: 'h1' } },
				h2: { label: 'H2', vars: { headingTag: 'h2' } }
			}
		},
		color: {
			type: 'text',
			example: true,
			default: '#ffd025',
			description:
				'Farbe des Podcasts: die Fläche zu 40 % (im dunklen Modus 30 %), die Fläche hinter dem Cover voll. Auf zeit.de je Podcast eigen, „Alles gesagt?“ ist #ffd025.'
		},
		kicker: {
			type: 'text',
			example: true,
			default: 'Alles gesagt? / Podcast »Alles gesagt?«',
			description: 'Zeile über dem Titel: Name der Serie.'
		},
		title: {
			type: 'text',
			example: true,
			default: 'Olli Dittrich, was hätte Dittsche gesagt?',
			description:
				'Titel der Folge, ein Satz oder eine Frage; steht in der Überschrift hinter der Spitzmarke kicker.'
		},
		duration: {
			type: 'text',
			default: '4 Std. 16 Min.',
			description: 'Länge der Folge auf dem Abspielknopf, gerundet wie auf zeit.de.'
		},
		platformLinks: platformLinksProp(),
		seriesHref: {
			type: 'text',
			example: true,
			default: 'https://www.zeit.de/serie/alles-gesagt',
			description: 'Adresse der Serienseite für „Alle Folgen“.'
		},
		imageSrc: {
			type: 'text',
			default: '',
			description: `${IMAGE_SRC_DESCRIPTION} Hier das Cover der Serie; es schmückt nur (alt=""), den Namen trägt der Kicker.`
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'podcast-player/one-heading',
			fix: 'Kicker und Titel in eine Überschrift setzen (z-podcast-player__headline), nicht in zwei.',
			level: 'warn',
			text: 'Kicker und Titel bilden eine Überschrift; der Doppelpunkt dazwischen ist nur für Screenreader.',
			check: ({ byClass, line }) =>
				byClass('z-podcast-player')
					.filter((p) => p.querySelectorAll('.z-podcast-player__headline').length !== 1)
					.map((p) => ({
						rule: 'podcast-player/one-heading',
						level: /** @type {const} */ ('warn'),
						line: line(p),
						message: 'Podcast Player ohne oder mit mehreren Überschriften.',
						suggestion:
							'Kicker und Titel in eine Überschrift setzen (z-podcast-player__headline), nicht in zwei.'
					}))
		}
	],
	behavior: {
		entries: [
			{
				trigger: 'Klick auf den Abspielknopf',
				effect:
					'Skript des Audio Players: Bedienung erscheint, Wiedergabe startet (alles unter audio-player)',
				source: 'beides'
			},
			{
				trigger: 'Klick auf „Abonnieren“',
				effect: 'Skript des Popovers: Liste der Plattformen öffnet (alles unter popover)',
				source: 'beides'
			}
		]
	},
	related: ['audio-player', 'popover', 'podcast-header', 'article-header'],
	anatomy: {
		parts: [
			{
				selector: '.z-podcast-player',
				label: 'Fläche',
				text: 'Farbe des Podcasts zu 40 %, gerundet; 24 px Innenabstand oben und unten, seitlich 16, ab 768 px 24.',
				properties: ['background-color', 'padding', 'border-radius']
			},
			{
				selector: '.z-podcast-player__cover',
				label: 'Cover',
				text: '180 px über dem Text, ab 768 px 160 px rechts daneben.',
				properties: ['width', 'height']
			},
			{
				selector: '.z-podcast-player__title',
				label: 'Titel',
				text: '30 px, ab 980 px 32 px, fett.',
				properties: ['font-size', 'line-height']
			},
			{
				selector: '.z-podcast-player__footer',
				label: 'Fuß',
				text: 'Linie, darunter Abonnieren und „Alle Folgen“.',
				properties: ['margin-top', 'color']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (podcast-player.css) und gespeicherter Podcast-Artikel, beides vom 2026-11-28'
	}
};
