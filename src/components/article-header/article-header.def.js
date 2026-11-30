// @ts-check
// Markup nach der gespeicherten Artikelseite von zeit.de (28.11.2026). Abweichungen des Pakets:
// Platzhalterbilder, Icons aus dem Sprite, ohne Z+-Logo im Kicker; „Vorlesen“ als Text Button statt
// ohne Verschenken-Menü und KI-Zusammenfassung (Skripte und Abo-Logik fehlen). Vorlesen ist der
// Audio Player des Pakets.

import { instantiate } from '../../core/instantiate.js';
import audioPlayer from '../audio-player/audio-player.def.js';
import podcastPlayer, {
	subscribe as playerSubscribe
} from '../podcast-player/podcast-player.def.js';
import { PLATFORM_EXAMPLE_HREFS, platformLinksProp } from '../podcast-platforms.js';
import { IMAGE_SRC_DESCRIPTION, imageSrc } from '../image-src.js';

const placeholder = (/** @type {number} */ w, /** @type {number} */ h) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><rect width="100%" height="100%" fill="#d8d8d8"/></svg>`
	)}`;

const icon = (/** @type {string} */ name) =>
	`<svg class="svg-symbol z-icon z-icon-stroke" aria-hidden="true"><use href="#svg-${name}"></use></svg>`;

const HEADING = [
	'<h1 class="z-article-header__heading">',
	'\t<span class="z-article-header__kicker">{kicker}</span><span class="visually-hidden">: </span><span class="z-article-header__title">{title}</span>',
	'</h1>'
];
const indent = (/** @type {string[]} */ lines, /** @type {number} */ tabs) =>
	lines.map((l) => '\t'.repeat(tabs) + l).join('\n');

const CAPTION = [
	'<div class="z-article-header__caption">',
	'\t<span class="z-article-header__caption-text">{caption}</span>',
	'\t<span class="z-article-header__copyright">© {copyright}</span>',
	'</div>'
];

const FULLWIDTH = [
	'\t<div class="z-article-header__fullwidth">',
	'\t\t<div class="z-article-header__hero">',
	`\t\t\t<picture class="z-article-header__hero-media"><img class="z-article-header__hero-image" src="{heroSrc}" width="1500" height="1000" alt="{imageAlt}"></picture>`,
	'\t\t</div>',
	'\t\t<div class="z-article-header__hero-caption">',
	indent(CAPTION, 3),
	'\t\t</div>',
	'\t\t<div class="z-article-header__item">',
	indent(HEADING, 3),
	'\t\t</div>',
	''
].join('\n');

const META = [
	'\t<div class="z-article-header__item">',
	'{plainHeading}\t\t<div class="z-article-header__summary">{summary}</div>',
	'\t\t<div class="z-article-header__byline">Von <a href="{authorHref}" rel="author">{author}</a></div>',
	'\t\t<div class="z-article-header__metadata">',
	'{seriesLine}\t\t\t<time class="z-article-header__date" datetime="2026-11-28T13:30:26+01:00">{datePrefix}{date}</time>{dateInfo}',
	'\t\t</div>',
	'{datePanel}\t</div>'
].join('\n');

const COMMENTS = `\t\t<a class="z-text-button" href="{commentsHref}" title="Kommentare anzeigen">${icon('comment')}{commentCount} <span class="visually-hidden">Kommentare</span></a>`;
const SUMMARIZE = `\t\t<button type="button" class="z-text-button z-article-header__summary-button" id="{id}-summary-control" aria-controls="{id}-summary" aria-expanded="false"><span>Zusammenfassen</span></button>`;
const BOOKMARK = `\t\t<button type="button" class="z-bookmark z-text-button" aria-label="Artikel merken" title="Artikel merken" aria-pressed="false"><svg class="svg-symbol z-bookmark__icon z-icon z-icon-stroke" aria-hidden="true"><use href="#svg-bookmark"></use></svg></button>`;

/** Aufklappbarer Kasten (zeit.de .js-showable mit .z-box); article-header.js klappt ihn auf. */
const panel = (/** @type {string} */ id, /** @type {string} */ inner) =>
	[
		`\t<div class="z-article-header__showable z-article-header__item" id="${id}" role="region" aria-labelledby="${id}-control" aria-hidden="true">`,
		'\t\t<div class="z-article-header__showable-content">',
		'\t\t\t<div class="z-box">',
		`\t\t\t\t<button type="button" class="z-box__close-button z-article-header__close" aria-controls="${id}" aria-label="Schließen">${icon('close')}</button>`,
		inner,
		'\t\t\t</div>',
		'\t\t</div>',
		'\t</div>'
	].join('\n');

/** KI-Zusammenfassung (zeit.de summy): öffnet der Knopf „Zusammenfassen“. */
const SUMMARY_PANEL = panel(
	'{id}-summary',
	[
		'\t\t\t\t<h3 class="z-box__title">Artikelzusammenfassung</h3>',
		'\t\t\t\t<p>{summaryText}</p>',
		'\t\t\t\t<span class="z-article-header__ai-notice">Diese Zusammenfassung wurde mithilfe von Künstlicher Intelligenz erstellt. Vereinzelt kann es dabei zu Fehlern kommen.</span>'
	].join('\n')
);

/** Info zum Datum (zeit.de metadata__info-button): nur bei aktualisierten Artikeln. */
const DATE_INFO = `<button type="button" class="z-article-header__info-button" id="{id}-date-control" aria-controls="{id}-date" aria-expanded="false" aria-label="Veröffentlichungsdatum">${icon('info').replace('z-icon z-icon-stroke', 'z-icon z-icon-stroke z-article-header__info-icon')}</button>`;
const DATE_PANEL = `${panel(
	'{id}-date',
	'\t\t\t\t<h3 class="z-box__title visually-hidden">Veröffentlichungsdatum</h3>\n\t\t\t\tVeröffentlicht am {published}'
)}\n`;

const ACTIONS = [
	'\t<div class="z-article-header__actions z-article-header__item">',
	instantiate(audioPlayer, {
		type: 'tts',
		duration: '10 Min.',
		label: 'Artikel vorlesen',
		src: 'https://media-delivery.zeit.de/beispiel-artikel.mp3'
	})
		.split('\n')
		.map((l) => `\t\t${l}`)
		.join('\n'),
	// Der Kommentar-Link hängt am Schalter comments ({commentsLink} bringt seinen Zeilenumbruch mit).
	`{commentsLink}\t\t<button type="button" class="z-text-button z-article-header__gift-button" aria-label="Verschenken">${icon('gift')}<span>Verschenken</span></button>`,
	SUMMARIZE,
	BOOKMARK,
	'\t</div>',
	SUMMARY_PANEL
].join('\n');

/** Podcast-Folge (zeit.de .article-header--podcast): ohne Vorlesen und Verschenken. */
const PODCAST_ACTIONS = [
	'\t<div class="z-article-header__actions z-article-header__item">',
	`{commentsLink}${SUMMARIZE}`,
	BOOKMARK,
	'\t</div>',
	SUMMARY_PANEL
].join('\n');

/** Der Podcast Player trägt Kicker und Titel des Kopfs (als h1); randlos wie zeit.de .u-rimless. */
const PODCAST = [
	'\t<div class="z-article-header__rimless">',
	// Die Plattform-Links des Players kommen aus platformLinks des Kopfs (derive), nicht aus dessen Vorgabe.
	instantiate(podcastPlayer, { kicker: '{kicker}', title: '{title}', seriesHref: '{seriesHref}' })
		.replace(
			playerSubscribe(/** @type {any} */ (podcastPlayer.props.platformLinks).default),
			'{podcastSubscribe}'
		)
		.split('\n')
		.map((l) => `\t\t${l}`)
		.join('\n'),
	'\t</div>',
	''
].join('\n');

/** Serie in der Datumszeile (zeit.de .metadata__series), nur bei Podcast-Folgen. */
const SERIES =
	'\t\t\t<span class="z-article-header__series">Aus der Serie<span class="visually-hidden">: </span> <a class="z-article-header__series-title" href="{seriesHref}">{series}</a></span>\n';

const FIGURE = [
	'\t<figure class="z-article-header__figure z-article-header__item">',
	`\t\t<img src="{figureSrc}" width="1320" height="880" alt="{imageAlt}">`,
	'\t\t<figcaption>',
	indent(CAPTION, 3),
	'\t\t</figcaption>',
	'\t</figure>',
	''
].join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'article-header',
	name: 'Article Header',
	category: 'Inhalt',
	level: 'organism',
	root: 'z-article-header',
	extraClasses: [
		'z-article-header--fullwidth',
		'z-article-header--podcast',
		'z-article-header__rimless',
		'z-article-header__series',
		'z-article-header__series-title',
		'z-article-header__item',
		'z-article-header__heading',
		'z-article-header__kicker',
		'z-article-header__title',
		'z-article-header__summary',
		'z-article-header__byline',
		'z-article-header__metadata',
		'z-article-header__date',
		'z-article-header__actions',
		'z-article-header__gift-button',
		'z-article-header__summary-button',
		'z-article-header__showable',
		'z-article-header__showable-content',
		'z-article-header__close',
		'z-article-header__ai-notice',
		'z-article-header__info-button',
		'z-article-header__info-icon',
		'z-box',
		'z-box__close-button',
		'z-box__title',
		'z-article-header__caption',
		'z-article-header__caption-text',
		'z-article-header__copyright',
		'z-article-header__figure',
		'z-article-header__fullwidth',
		'z-article-header__hero',
		'z-article-header__hero-media',
		'z-article-header__hero-image',
		'z-article-header__hero-caption'
	],
	files: { css: 'article-header.css', js: 'article-header.js' },
	preview: 'fill',
	template: [
		'<header class="z-article-header{classes}">',
		'{hero}' + META,
		'{actions}',
		'{heroEnd}{figure}</header>'
	].join('\n'),
	// Eigenes Bild statt der Platzhalter (Bild unter dem Kopf, Bildkopf bei fullwidth).
	derive: (values) => ({
		figureSrc: imageSrc(values.imageSrc, placeholder(1320, 880), placeholder(1320, 880)),
		heroSrc: imageSrc(values.imageSrc, placeholder(1500, 1000), placeholder(1320, 880)),
		podcastSubscribe: playerSubscribe(/** @type {any} */ (values.platformLinks))
			.split('\n')
			.map((l, i) => (i ? `\t\t${l}` : l))
			.join('\n')
	}),
	// Die Plattform-Adressen der Vorgabe gehören zu „Alles gesagt?“: check meldet sie auf fertigen Seiten.
	exampleTexts: PLATFORM_EXAMPLE_HREFS,
	props: {
		layout: {
			type: 'enum',
			default: 'default',
			description:
				'Standard (default): Titel, Anriss und Zeilen in der Textspalte, darunter die Aktionen (und optional ein Aufmacherbild). Bildkopf: Bild über die volle Breite, darunter Bildunterschrift und der ganze Kopf zentriert, samt Anriss, Zeilen und Aktionen (zeit.de: .header-fullwidth--alternative). Dazu gehört der durchsichtige Seitenkopf (header transparent=true), der über dem Bild liegt. Podcast-Folge: oben der Podcast Player (randlos, mit Kicker und Titel als h1), darunter Anriss, Autorzeile, Serie und Datum, Aktionen ohne Vorlesen und Verschenken (zeit.de: .article-header--podcast).',
			options: {
				default: {
					label: 'Standard',
					vars: {
						hero: '',
						heroEnd: '',
						plainHeading: `${indent(HEADING, 2)}\n`,
						actions: ACTIONS,
						seriesLine: ''
					}
				},
				fullwidth: {
					label: 'Bildkopf',
					class: 'z-article-header--fullwidth',
					vars: {
						hero: FULLWIDTH,
						heroEnd: '\t</div>\n',
						plainHeading: '',
						figure: '',
						actions: ACTIONS,
						seriesLine: ''
					}
				},
				podcast: {
					label: 'Podcast-Folge',
					class: 'z-article-header--podcast',
					vars: {
						hero: PODCAST,
						heroEnd: '',
						plainHeading: '',
						figure: '',
						actions: PODCAST_ACTIONS,
						seriesLine: SERIES
					}
				}
			}
		},
		image: {
			type: 'boolean',
			default: false,
			description:
				'Nur im Layout Standard: Aufmacherbild mit Bildunterschrift unter den Aktionen. Im Bildkopf steckt das Bild schon oben.',
			vars: { figure: ['', FIGURE] }
		},
		kicker: {
			type: 'text',
			example: true,
			// Wie im Teaser: Auf zeit.de zeigen Teaser Spitzmarke, Titel und Anriss des Artikels unverändert.
			length: { typical: 18, max: 40 },
			default: 'Luxusmarke',
			description:
				'Spitzmarke über dem Titel, in Rot: Thema in wenigen Wörtern, ohne Doppelpunkt; den versteckten Doppelpunkt vor dem Titel setzt der Baustein.'
		},
		title: {
			type: 'text',
			example: true,
			length: { typical: 42, max: 70 },
			default: 'Gucci wagt das Unglaubliche',
			description: 'Titel des Artikels; zusammen mit dem Kicker die h1 der Seite.'
		},
		summary: {
			type: 'text',
			example: true,
			default:
				'Der Luxusmarkt steckt in der Krise. Jetzt geht das Modehaus Gucci einen außergewöhnlichen Schritt: Es senkt die Preise. Das könnte nach hinten losgehen.',
			length: { typical: 163, max: 170 },
			description: 'Anriss unter dem Titel, zwei, drei Sätze.'
		},
		author: {
			type: 'text',
			example: true,
			default: 'Anja Stehle',
			description: 'Name in der Autorenzeile; verlinkt auf die Autorenseite.'
		},
		authorHref: {
			type: 'text',
			example: true,
			default: 'https://www.zeit.de/autoren/S/Anja_Stehle/index',
			description:
				'Adresse der Autorenseite (https://… oder Pfad), auf die der Autorenname in der Zeile „Von …“ verlinkt; „Von“ setzt der Baustein.'
		},
		id: {
			type: 'text',
			default: 'article',
			description:
				'Präfix für die ids der aufklappbaren Kästen ({id}-summary, {id}-date). Je Kopf auf der Seite eindeutig; meist bleibt es bei einem.',
			internal: true
		},
		updated: {
			type: 'boolean',
			default: false,
			description:
				'Aktualisierter Artikel: „Aktualisiert am“ vor dem Datum, dazu ein Info-Knopf, der das erste Erscheinen aufklappt (published).',
			vars: {
				datePrefix: ['', 'Aktualisiert am '],
				dateInfo: ['', DATE_INFO],
				datePanel: ['', DATE_PANEL]
			}
		},
		published: {
			type: 'text',
			onlyWith: 'updated',
			example: true,
			default: '27. November 2026, 6:00 Uhr',
			description: 'Nur mit updated: wann der Artikel zuerst erschien.'
		},
		summaryText: {
			type: 'text',
			example: true,
			default:
				'Gucci senkt als erste große Luxusmarke die Preise. Das Modehaus reagiert damit auf die Krise der Branche, riskiert aber, an Exklusivität zu verlieren.',
			description:
				'KI-Zusammenfassung, die der Knopf „Zusammenfassen“ aufklappt; drei bis fünf Sätze.'
		},
		date: {
			type: 'text',
			example: true,
			default: '28. November 2026, 13:30 Uhr',
			description: 'Datum und Uhrzeit wie im Text gezeigt.'
		},
		series: {
			type: 'text',
			onlyWith: { layout: 'podcast' },
			default: 'Alles gesagt?',
			description:
				'Nur Podcast-Folge: Name der Serie in der Datumszeile („Aus der Serie“), verlinkt.'
		},
		platformLinks: { ...platformLinksProp(), onlyWith: { layout: 'podcast' } },
		comments: {
			type: 'boolean',
			default: true,
			description:
				'Kommentar-Link mit Anzahl in der Leiste unter dem Kopf. false: ohne, etwa wenn der Artikel keine Kommentare hat.',
			vars: { commentsLink: ['', `${COMMENTS}\n`] }
		},
		commentsHref: {
			type: 'text',
			onlyWith: 'comments',
			example: true,
			default: 'https://www.zeit.de/wirtschaft/2026-11/gucci-preise-luxus#comments',
			description:
				'Adresse der Kommentare, meist die Adresse des Artikels mit #comments; Ziel des Kommentar-Links in der Leiste unter dem Kopf.'
		},
		commentCount: {
			type: 'text',
			onlyWith: 'comments',
			example: true,
			format: 'number',
			default: '46',
			description:
				'Zahl der Kommentare als Ziffern, steht neben dem Kommentar-Icon; „Kommentare“ ergänzt der Baustein für Screenreader.'
		},
		seriesHref: {
			type: 'text',
			example: true,
			onlyWith: { layout: 'podcast' },
			default: 'https://www.zeit.de/serie/alles-gesagt',
			description: 'Nur Podcast-Folge: Adresse der Serienseite.'
		},
		caption: {
			type: 'text',
			onlyWith: [{ layout: 'fullwidth' }, { image: true }],
			example: true,
			default: 'Gucci senkt die Preise – und riskiert seine Glaubwürdigkeit.',
			description:
				'Bildunterschrift unter dem Aufmacherbild, ein Satz; nur mit Bild (layout=fullwidth oder image=true).'
		},
		copyright: {
			type: 'text',
			onlyWith: [{ layout: 'fullwidth' }, { image: true }],
			example: true,
			default: 'Raimonda Kulikauskiene/Getty Images',
			description: 'Bildnachweis ohne „©“, das setzt die Komponente.'
		},
		imageSrc: {
			type: 'text',
			onlyWith: [{ layout: 'fullwidth' }, { image: true }],
			default: '',
			description: `${IMAGE_SRC_DESCRIPTION} Gilt für das Aufmacherbild (image=true) und für den Bildkopf (layout=fullwidth).`
		},
		imageAlt: {
			type: 'text',
			example: true,
			onlyWith: [{ layout: 'fullwidth' }, { image: true }],
			default: 'Eine Gucci-Filiale von außen',
			description: 'Alternativtext des Bildes: was zu sehen ist.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-text-button',
			note: 'Hover und Fokus der Aktionen kommen vom Text Button.'
		}
	},
	rules: [
		{
			id: 'article-header/h1',
			fix: 'Kicker und Titel gemeinsam in <h1 class="z-article-header__heading"> schreiben, getrennt durch <span class="visually-hidden">: </span>.',
			level: 'error',
			text: 'Kicker und Titel bilden zusammen die einzige h1 der Seite.',
			check: ({ byClass, line }) =>
				byClass('z-article-header__heading')
					.filter((el) => el.tagName.toLowerCase() !== 'h1')
					.map((el) => ({
						rule: 'article-header/h1',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: `.z-article-header__heading auf <${el.tagName.toLowerCase()}>.`,
						suggestion:
							'Kicker und Titel gemeinsam in <h1 class="z-article-header__heading"> schreiben, getrennt durch <span class="visually-hidden">: </span>.'
					}))
		},
		{
			id: 'article-header/date',
			fix: 'Das Datum als <time class="z-article-header__date" datetime="JJJJ-MM-TTThh:mm"> schreiben.',
			level: 'warn',
			text: 'Das Datum ist ein <time> mit maschinenlesbarem datetime.',
			check: ({ byClass, line }) =>
				byClass('z-article-header__date')
					.filter((el) => el.tagName.toLowerCase() !== 'time' || !el.getAttribute('datetime'))
					.map((el) => ({
						rule: 'article-header/date',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: 'Datum ohne <time datetime>.',
						suggestion:
							'Das Datum als <time class="z-article-header__date" datetime="JJJJ-MM-TTThh:mm"> schreiben.'
					}))
		}
	],
	behavior: {
		entries: [
			{
				trigger: 'Klick auf „Zusammenfassen“ oder den Info-Knopf am Datum',
				effect:
					'Kasten (aria-controls) klappt auf oder zu: aria-hidden am Kasten, aria-expanded am Knopf',
				source: 'paket'
			},
			{
				trigger: 'Klick auf das Kreuz im Kasten',
				effect: 'Kasten schließt, Fokus zurück auf den Knopf',
				source: 'paket'
			}
		],
		notHandled: [
			'Merken (Bookmark) ohne Skript: aria-pressed beim Klick umschalten muss die Seite selbst',
			'Den Text der Zusammenfassung liefert die Seite; das Skript schaltet nur die Sichtbarkeit'
		]
	},
	related: ['text-button', 'bookmark', 'header', 'article-tags'],
	anatomy: {
		parts: [
			{
				selector: '.z-article-header__kicker',
				label: 'Kicker',
				text: 'Rot, 14 px, über dem Titel.',
				properties: ['color', 'font-size', 'margin-bottom']
			},
			{
				selector: '.z-article-header__title',
				label: 'Titel',
				text: '34 px fett, ab 980 px 42 px.',
				properties: ['font-size', 'font-weight', 'line-height']
			},
			{
				selector: '.z-article-header__summary',
				label: 'Anriss',
				text: '18 px, ab 980 px 20 px, in text-70.',
				properties: ['font-size', 'color']
			},
			{
				selector: '.z-article-header__metadata',
				label: 'Datum',
				text: '14 px, gedämpft.',
				properties: ['font-size', 'color']
			},
			{
				selector: '.z-article-header__actions',
				label: 'Aktionen',
				text: 'Vorlesen, Kommentare, Verschenken, Zusammenfassen und Merken als Text Buttons.',
				properties: ['color', 'margin-bottom']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheets (content.css, alternative.css) und gespeicherte Artikelseite, alles vom 2026-11-28'
	}
};
