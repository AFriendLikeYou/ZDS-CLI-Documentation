// @ts-check
// Markup nach gespeicherten Seiten von zeit.de (Startseite, Politik, Suche, 27.11.2026). Abweichungen
// des Pakets: Platzhalterbilder statt Fotos, Icons aus dem Sprite. Der Audioplayer in den Aktionen ist
// die Komponente Audio Player (Schalter audio).
import { instantiate } from '../../core/instantiate.js';
import audioPlayer from '../audio-player/audio-player.def.js';
import followButton from '../follow-button/follow-button.def.js';
import { IMAGE_SRC_DESCRIPTION, imageSrc } from '../image-src.js';

/** Platzhalterbild als SVG — das Paket bringt keine Fotos mit. */
const placeholder = (
	/** @type {number} */ w,
	/** @type {number} */ h,
	/** @type {string} */ text
) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><rect width="100%" height="100%" fill="#d8d8d8"/><text x="50%" y="50%" fill="#69696c" font-family="sans-serif" font-size="${Math.round(h / 10)}" text-anchor="middle" dominant-baseline="middle">${text}</text></svg>`
	)}`;

/** Platzhalter je Stelle; derive setzt dort imageSrc ein, solange er leer ist, bleiben sie. */
const PLACEHOLDERS = {
	superSrc: placeholder(660, 440, 'Bild 3:2'),
	wideSrc: placeholder(1280, 720, 'Bild 16:9'),
	posterSrc: placeholder(1200, 1200, 'Bild'),
	smallSrc: placeholder(165, 110, 'Bild'),
	cellSrc: placeholder(84, 84, 'Bild'),
	followSrc: placeholder(64, 64, 'Bild')
};
const COVER_PLACEHOLDER = placeholder(88, 88, 'Cover');

/** Großes Bild im Format 3:2 („super“), vor dem Container. */
const SUPER = `\t<figure class="z-teaser__media z-teaser__media--desktop-super z-teaser__media--mobile-super">\n\t\t<img class="z-teaser__media-item" src="{superSrc}" width="660" height="440" alt="{imageAlt}">\n\t</figure>\n`;
/** Breites Bild über dem Text („wide“): Desktop 16:9, Handy quadratisch. */
const WIDE = `\t<figure class="z-teaser__media z-teaser__media--desktop-wide z-teaser__media--mobile-square">\n\t\t<img class="z-teaser__media-item" src="{wideSrc}" width="1280" height="720" alt="{imageAlt}">\n{videoOnImage}\t</figure>\n`;
/** Poster: Bild füllt die Fläche, der Text liegt darauf (Desktop und Handy quadratisch). */
const POSTER = `\t<figure class="z-teaser__media z-teaser__media--with-gradient z-teaser__media--desktop-square z-teaser__media--mobile-square">\n\t\t<img class="z-teaser__media-item" src="{posterSrc}" width="1200" height="1200" alt="{imageAlt}">\n\t</figure>\n`;
/** Podcast-Cover auf dem Poster (zeit.de --podcastcover --in-container): im Container über dem Titel. */
const POSTER_COVER = `\t\t<img class="z-teaser__media-addition z-teaser__media-addition--podcastcover z-teaser__media-addition--in-container" src="{podcastCoverSrc}" width="88" height="88" alt="">\n`;
/** Kleines Bild in der Liste: im Container, vor dem Link, ohne eigene Klasse am <img>. */
const SMALL = `\t\t<figure class="z-teaser__media">\n\t\t\t<img src="{smallSrc}" width="165" height="110" alt="{imageAlt}">\n\t\t</figure>\n`;

/** Cell: kleines Bild links neben dem Text (Podcast-Cover oder Autorenbild). */
const CELL_IMAGE = `\t<figure class="z-teaser__media">\n\t\t<img src="{cellSrc}" width="84" height="84" alt="">\n\t</figure>\n`;

/** Folgen-Zeile (zeit.de --cell-follow): Bild 64 × 64 vor dem Container, wie auf „Folgen verwalten“. */
const FOLLOW_IMAGE = `\t<figure class="z-teaser__media">\n\t\t<img src="{followSrc}" width="64" height="64" alt="{imageAlt}">\n\t</figure>\n`;
/** Folgen-Zeile: nur der Name, auf zeit.de immer in der Titelgröße extrasmall. */
const FOLLOW_TITLE = [
	'\t\t<a class="z-teaser__link" href="{href}">',
	'\t\t\t<h3 class="z-teaser__heading">',
	'\t\t\t\t<span class="z-teaser__title z-teaser__title--extrasmall">{title}</span>',
	'\t\t\t</h3>',
	'\t\t</a>',
	''
].join('\n');
/** Folgen-Zeile: der Follow Button rechts im Container, Text aus followLabel. */
const FOLLOW_BUTTON = `\t\t${instantiate(followButton, { label: '{followLabel}', followingLabel: 'Gefolgt' })}\n`;
/** Dieselbe Zeile, wenn man schon folgt: Knopf gedrückt (aria-pressed), Text „Gefolgt“. */
const FOLLOWING_BUTTON = `\t\t${instantiate(followButton, { label: '{followLabel}', followingLabel: 'Gefolgt', following: true })}\n`;

/** Vorlesen in den Aktionen (zeit.de: .audio-player--condensed am Listen-Teaser der Suche). */
const READ_ALOUD = `${instantiate(audioPlayer, {
	size: 'condensed',
	type: 'tts',
	duration: '{readAloudDuration}',
	label: 'Artikel vorlesen',
	src: 'https://media-delivery.zeit.de/beispiel-artikel.mp3'
})
	.split('\n')
	.map((l) => `\t\t\t${l}`)
	.join('\n')}\n`;

/** Audio Player in den Aktionen (Podcast-Folge); die Dauer kommt aus audioDuration. */
const AUDIO = `${instantiate(audioPlayer, {
	type: 'podcast',
	duration: '{audioDuration}',
	label: 'Folge abspielen',
	src: 'https://media-delivery.zeit.de/beispiel-folge.mp3'
})
	.split('\n')
	.map((l) => `\t\t\t${l}`)
	.join('\n')}\n`;

const HEADING = [
	'\t\t\t<h3 class="z-teaser__heading">',
	'\t\t\t\t<span class="z-teaser__kicker{kickerTone}">{kicker}</span><span class="visually-hidden">: </span>',
	'\t\t\t\t<span class="z-teaser__title{titleClass}{titleTone}">{title}</span>',
	'\t\t\t</h3>'
];
const LINKED_HEADING = [
	'\t\t<a class="z-teaser__link" href="{href}">',
	...HEADING,
	'\t\t</a>',
	''
].join('\n');
/** Ohne Kicker (Autor in einer Cell): nur der Name als Titel. */
const LINKED_TITLE = [
	'\t\t<a class="z-teaser__link" href="{href}">',
	'\t\t\t<h3 class="z-teaser__heading">',
	'\t\t\t\t<span class="z-teaser__title{titleClass}">{title}</span>',
	'\t\t\t</h3>',
	'\t\t</a>',
	''
].join('\n');
/** Printbox: Die Überschrift ist kein Link; geklickt wird der Button oder die ganze Fläche. */
const PLAIN_HEADING = `${HEADING.map((l) => l.slice(1)).join('\n')}\n`;

/** Autorenzeile; derive lässt Teile ohne Inhalt weg, ohne Datum, Autor und Ausgabe die ganze Zeile. */
const BYLINE = '{bylineStart}{dateLine}{authorLine}{issueLine}{bylineEnd}';
const DATE_LINE = '\t\t\t<time class="z-teaser__datetime" datetime="{datetime}">{date}</time>\n';
/** Schlagzeilen: Zeit und Quelle statt Autor. */
const NEWS_BYLINE =
	'\t\t<div class="z-teaser__byline">\n\t\t\t<time datetime="2026-11-28T14:38:56+01:00">vor 1 Minute</time>\n\t\t\t<span>{source}</span>\n\t\t</div>\n';
const ARTICLE_ACTIONS = [
	'\t\t<div class="z-teaser__actions{actionsTone}">',
	'{audioPlayer}{readAloudPlayer}{commentLink}{bookmarkButton}\t\t</div>',
	''
].join('\n');
const ISSUE_ACTIONS =
	'\t\t<div class="z-teaser__actions">\n\t\t\t<a class="z-button z-button--primary" href="{href}">Mehr erfahren</a>\n\t\t</div>\n';

/** Was die meisten Layouts gleich haben; Poster setzt Hülle und hellen Ton. */
const PLAIN = {
	fauxLink:
		'\t<a class="z-teaser__faux-link" href="{href}" tabindex="-1" aria-hidden="true">{fauxText}</a>\n',
	wrapperStart: '',
	videoInContainer: '',
	wrapperEnd: '',
	containerClass: '',
	kickerTone: '',
	titleTone: '',
	actionsTone: '',
	summaryBlock: '\t\t<p class="z-teaser__summary">{summary}</p>\n'
};

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'teaser',
	name: 'Teaser',
	category: 'Inhalt',
	level: 'organism',
	root: 'z-teaser',
	extraClasses: [
		'z-teaser__faux-link',
		'z-teaser__container',
		'z-teaser__link',
		'z-teaser__heading',
		'z-teaser__kicker',
		'z-teaser__title',
		'z-teaser__title--extrasmall',
		'z-teaser__title--small',
		'z-teaser--poster-tiny',
		'z-teaser--list-audio',
		'z-teaser__media-addition--podcastcover',
		'z-teaser__media-addition--in-container',
		'z-teaser--cell',
		'z-teaser--cell-follow',
		'z-teaser--is-podcast-series',
		'z-teaser--is-author',
		'z-teaser__title--smaller',
		'z-teaser__title--large',
		'z-teaser__title--extralarge',
		'z-teaser__summary',
		'z-teaser__byline',
		'z-teaser__issue',
		'z-teaser__datetime',
		'z-teaser__author',
		'z-teaser__media',
		'z-teaser__media--mobile-super',
		'z-teaser__media--desktop-super',
		'z-teaser__media--desktop-wide',
		'z-teaser__media--mobile-square',
		'z-teaser__media-item',
		'z-teaser__actions',
		'z-teaser__commentcount',
		'z-teaser--is-lead',
		'z-teaser--is-centered',
		'z-teaser__media-addition',
		'z-teaser__media-addition--video',
		'z-teaser__media-addition--on-image',
		'z-teaser__media-addition--has-text',
		'z-teaser__media-addition-icon',
		'z-teaser-wrapper',
		'z-teaser__container--on-image',
		'z-teaser__kicker--light',
		'z-teaser__title--light',
		'z-teaser__actions--light',
		'z-teaser__media--with-gradient',
		'z-teaser__media--desktop-square'
	],
	files: { css: 'teaser.css' },
	preview: 'fill',
	template: [
		'{wrapperStart}<article class="z-teaser{classes}">',
		'{fauxLink}{mediaBefore}\t<div class="z-teaser__container{containerClass}"{containerAttrs}>',
		'{videoInContainer}{mediaInside}{heading}{summaryBlock}{byline}{actions}\t</div>',
		'</article>{wrapperEnd}'
	].join('\n'),
	// Datum, Autor, Ausgabe nur, wenn gesetzt: sonst kein „Von“ ohne Namen und keine leere Zeile.
	derive: (values) => {
		const filled = (/** @type {unknown} */ x) => String(x ?? '').trim() !== '';
		const date = (values.showDate === true || values.showDate === 'true') && filled(values.date);
		const byline = date || filled(values.author) || filled(values.issue);
		const following =
			values.layout === 'cellFollow' && (values.following === true || values.following === 'true');
		return {
			...(following ? { actions: FOLLOWING_BUTTON } : {}),
			bylineStart: byline ? '\t\t<div class="z-teaser__byline">\n' : '',
			bylineEnd: byline ? '\t\t</div>\n' : '',
			dateLine: date ? DATE_LINE : '',
			authorLine: filled(values.author)
				? '\t\t\t<span class="z-teaser__author">Von {author}</span>\n'
				: '',
			issueLine: filled(values.issue) ? '\t\t\t<span class="z-teaser__issue">{issue}</span>\n' : '',
			...Object.fromEntries(
				Object.entries(PLACEHOLDERS).map(([key, fallback]) => [
					key,
					imageSrc(values.imageSrc, fallback, PLACEHOLDERS.superSrc)
				])
			),
			podcastCoverSrc: imageSrc(values.podcastCoverSrc, COVER_PLACEHOLDER, COVER_PLACEHOLDER)
		};
	},
	props: {
		layout: {
			type: 'enum',
			default: 'default',
			description:
				'Standard: großes Bild (3:2) neben dem Text, auf schmalen Bildschirmen darüber. Liste: Text mit kleinem Bild rechts, für Reihen untereinander. Wide: Bild über die volle Inhaltsbreite (16:9, auf dem Handy quadratisch), darunter der Text; der Aufmacher, auf zeit.de immer mit titleSize=large. Rang: Platz in einer Rangliste („Meistgelesen“) mit großer Zahl aus rank vor dem Text. Poster: Bild über die ganze Fläche, Kicker und Titel weiß darauf über einem dunklen Verlauf; hochkant, ab 520 px Breite quadratisch, ab 768 px 16:9. Poster klein: kleines Poster im Karussell der Podcast-Übersicht, mit Audio Player (audio). Cell: kleines Bild links, Text daneben, ohne Aktionen; für Podcast-Serien und Autoren (subject). Cell Folgen: eine Zeile mit kleinem Bild (48 px, ab 48em 64 px), dem Namen als Link und dem Follow Button rechts (Text aus followLabel), Linie zwischen mehreren; für Listen wie „Ihre Lieblingsautoren“ auf „Folgen verwalten“. Bild rund mit subject=author, mit kleinem Radius bei subject=podcastSeries, sonst eckig (Serien und Kolumnen). Tile: Listen-Teaser als Kachel mit Innenabstand für Raster. Schlagzeile: nur Kicker, Titel, Zeit und Quelle, ohne Bild, für die Schlagzeilen-Seite; mit titleSize=small. Printbox: „Diese Woche in der ZEIT“ auf getönter Fläche, mit Button statt Titellink.',
			options: {
				default: {
					label: 'Standard',
					class: 'z-teaser--standard',
					vars: {
						...PLAIN,
						mediaBefore: '{superImage}',
						mediaInside: '',
						heading: '{subjectHeading}',
						actions: ARTICLE_ACTIONS,
						byline: BYLINE,
						containerAttrs: ''
					}
				},
				list: {
					label: 'Liste',
					class: 'z-teaser--list',
					vars: {
						...PLAIN,
						mediaBefore: '',
						mediaInside: '{smallImage}',
						heading: '{subjectHeading}',
						actions: ARTICLE_ACTIONS,
						byline: BYLINE,
						containerAttrs: ''
					}
				},
				wide: {
					label: 'Wide',
					class: 'z-teaser--wide',
					vars: {
						...PLAIN,
						mediaBefore: '{wideImage}',
						mediaInside: '',
						heading: '{subjectHeading}',
						actions: ARTICLE_ACTIONS,
						byline: BYLINE,
						containerAttrs: ''
					}
				},
				ranked: {
					label: 'Rang',
					class: 'z-teaser--ranked',
					vars: {
						...PLAIN,
						mediaBefore: '{superImage}',
						mediaInside: '',
						heading: '{subjectHeading}',
						actions: ARTICLE_ACTIONS,
						byline: BYLINE,
						containerAttrs: ' data-rank="{rank}"'
					}
				},
				news: {
					label: 'Schlagzeile',
					class: 'z-teaser--news',
					vars: {
						...PLAIN,
						mediaBefore: '',
						mediaInside: '',
						heading: '{subjectHeading}',
						actions: '',
						byline: NEWS_BYLINE,
						containerAttrs: '',
						summaryBlock: '',
						fauxLink: ''
					}
				},
				poster: {
					label: 'Poster',
					class: 'z-teaser--poster',
					vars: {
						...PLAIN,
						mediaBefore: '{posterImage}',
						mediaInside: '',
						heading: '{subjectHeading}',
						actions: ARTICLE_ACTIONS,
						byline: '',
						containerAttrs: '',
						videoInContainer: '{posterVideo}{posterCover}',
						wrapperStart: '<div class="z-teaser-wrapper">',
						wrapperEnd: '</div>',
						containerClass: ' z-teaser__container--on-image',
						kickerTone: ' z-teaser__kicker--light',
						titleTone: ' z-teaser__title--light',
						actionsTone: ' z-teaser__actions--light',
						summaryBlock: ''
					}
				},
				posterTiny: {
					label: 'Poster klein',
					class: 'z-teaser--poster z-teaser--poster-tiny',
					vars: {
						...PLAIN,
						mediaBefore: '{posterImage}',
						mediaInside: '',
						heading: '{subjectHeading}',
						actions:
							'\t\t<div class="z-teaser__actions z-teaser__actions--light">\n{audioPlayer}\t\t</div>\n',
						byline: '',
						containerAttrs: '',
						videoInContainer: '{posterVideo}{posterCover}',
						wrapperStart: '<div class="z-teaser-wrapper">',
						wrapperEnd: '</div>',
						containerClass: ' z-teaser__container--on-image',
						kickerTone: ' z-teaser__kicker--light',
						titleTone: ' z-teaser__title--light',
						actionsTone: ' z-teaser__actions--light',
						summaryBlock: ''
					}
				},
				cell: {
					label: 'Cell',
					class: 'z-teaser--cell',
					vars: {
						...PLAIN,
						mediaBefore: '{cellImage}',
						mediaInside: '',
						heading: '{subjectHeading}',
						actions: '',
						byline: '{cellByline}',
						containerAttrs: '',
						summaryBlock: '{cellSummary}'
					}
				},
				cellFollow: {
					label: 'Cell Folgen',
					class: 'z-teaser--cell-follow',
					vars: {
						...PLAIN,
						fauxLink:
							'\t<a class="z-teaser__faux-link" href="{href}" tabindex="-1" aria-hidden="true">{title}</a>\n',
						mediaBefore: '{followImage}',
						mediaInside: '',
						heading: FOLLOW_TITLE,
						actions: FOLLOW_BUTTON,
						byline: '',
						containerAttrs: '',
						summaryBlock: ''
					}
				},
				tile: {
					label: 'Tile',
					class: 'z-teaser--tile z-teaser--list',
					vars: {
						...PLAIN,
						mediaBefore: '',
						mediaInside: '{smallImage}',
						heading: '{subjectHeading}',
						actions: ARTICLE_ACTIONS,
						byline: BYLINE,
						containerAttrs: ''
					}
				},
				printbox: {
					label: 'Printbox',
					class: 'z-teaser--printbox z-teaser--standard',
					vars: {
						...PLAIN,
						mediaBefore: '{superImage}',
						mediaInside: '',
						heading: PLAIN_HEADING,
						actions: ISSUE_ACTIONS,
						byline: '',
						containerAttrs: ''
					}
				}
			}
		},
		subject: {
			type: 'enum',
			default: 'article',
			description:
				'Wofür der Teaser steht. Artikel: wie gewohnt. Podcast-Serie (zeit.de --is-podcast-series): in der Cell mit Cover und Erscheinungsrhythmus (frequency) statt Anriss. Autor (--is-author): nur der Name als Titel, ohne Kicker, in jedem Layout; in der Cell mit rundem Bild und der Funktion als Anriss. In Cell Folgen bestimmt subject nur die Form des Bildes; Serien und Kolumnen bleiben dort Artikel (eckig).',
			options: {
				article: {
					label: 'Artikel',
					vars: {
						fauxText: '{kicker}: {title}',
						subjectHeading: LINKED_HEADING,
						cellSummary: '\t\t<p class="z-teaser__summary">{summary}</p>\n',
						cellByline: ''
					}
				},
				podcastSeries: {
					label: 'Podcast-Serie',
					class: 'z-teaser--is-podcast-series',
					vars: {
						fauxText: '{kicker}: {title}',
						subjectHeading: LINKED_HEADING,
						cellSummary: '',
						cellByline:
							'\t\t<div class="z-teaser__byline">\n\t\t\t<span class="z-teaser__author">{frequency}</span>\n\t\t</div>\n'
					}
				},
				author: {
					label: 'Autor',
					class: 'z-teaser--is-author',
					vars: {
						fauxText: '{title}',
						subjectHeading: LINKED_TITLE,
						cellSummary: '\t\t<p class="z-teaser__summary">{summary}</p>\n',
						cellByline: ''
					}
				}
			}
		},
		audio: {
			type: 'boolean',
			default: false,
			description:
				'Audio Player vorn in den Aktionen (Podcast-Folge, Dauer aus audioDuration). Die Liste mit Player heißt auf zeit.de --list-audio; im kleinen Poster ist der Player die einzige Aktion.',
			class: 'z-teaser--list-audio',
			vars: { audioPlayer: ['', AUDIO] }
		},
		readAloud: {
			type: 'boolean',
			default: false,
			description:
				'Artikel mit Vorlesefassung: kompakter Audio Player (Kopfhörer) vorn in den Aktionen, Bild und Layout bleiben. Auf zeit.de bei den meisten Treffern der Suche. Nicht mit audio, das ist die Podcast-Folge mit quadratischem Cover.',
			vars: { readAloudPlayer: ['', READ_ALOUD] }
		},
		readAloudDuration: {
			type: 'text',
			default: '9 Min.',
			description: 'Länge der Vorlesefassung, nur mit readAloud; steckt im Namen des Knopfs.'
		},
		audioDuration: {
			type: 'text',
			default: '45 Min.',
			description: 'Dauer auf dem Abspielknopf (nur mit audio).'
		},
		image: {
			type: 'boolean',
			default: true,
			description:
				'Mit Bild. Ohne Bild etwa die Plätze 2 und 3 einer Rangliste oder ein Listen-Teaser ohne Foto. Printbox und Poster brauchen ihr Bild.',
			vars: {
				superImage: ['', SUPER],
				cellImage: ['', CELL_IMAGE],
				followImage: ['', FOLLOW_IMAGE],
				posterImage: ['', POSTER],
				wideImage: ['', WIDE],
				smallImage: ['', SMALL]
			}
		},
		rank: {
			type: 'text',
			default: '1',
			description:
				'Platz in der Rangliste, nur beim Layout Rang: die Zahl ohne Punkt („1“). Den Punkt setzt das CSS.'
		},
		video: {
			type: 'boolean',
			default: false,
			description:
				'Video-Plakette: auf dem Poster über dem Titel (Icon und „Video“), auf dem Wide-Teaser unten links im Bild mit der Dauer (videoDuration). Andere Layouts zeigen sie nicht.',
			vars: {
				posterVideo: [
					'',
					'\t\t<span class="z-teaser__media-addition z-teaser__media-addition--video z-teaser__media-addition--has-text"><svg class="svg-symbol z-icon z-icon-stroke z-teaser__media-addition-icon" aria-hidden="true"><use href="#svg-video"></use></svg>Video</span>\n'
				],
				videoOnImage: [
					'',
					'\t\t<span class="z-teaser__media-addition z-teaser__media-addition--video z-teaser__media-addition--on-image z-teaser__media-addition--has-text">{videoDuration}</span>\n'
				]
			}
		},
		podcastCover: {
			type: 'boolean',
			default: false,
			description:
				'Nur Poster und Poster klein: das Cover der Podcast-Serie (quadratisch, 72 bis 88 px) über Kicker und Titel. Der Text rückt dann ins Bild, statt darunter Platz zu nehmen. Das Cover schmückt nur (alt=""), den Namen der Serie trägt der Kicker.',
			vars: { posterCover: ['', POSTER_COVER] }
		},
		videoDuration: {
			type: 'text',
			default: '23 Min.',
			description: 'Dauer des Videos auf der Plakette im Bild des Wide-Teasers.'
		},
		lead: {
			type: 'boolean',
			default: false,
			description:
				'Aufmacher der Seite (zeit.de --is-lead): Beim Wide-Teaser wird das Bild bis 62,5 rem breit statt 55,75 rem, beim Poster das ganze Poster.',
			class: 'z-teaser--is-lead'
		},
		centered: {
			type: 'boolean',
			default: false,
			description:
				'Text mittig (zeit.de --is-centered): Kicker, Titel, Anriss und Aktionen zentriert, höchstens 46,25 rem breit. Mit lead der Aufmacher der Video-Seite.',
			class: 'z-teaser--is-centered'
		},
		titleSize: {
			type: 'enum',
			default: 'default',
			description:
				'Normal: 20 px, ab 768 px Breite 22 px. Klein: immer 20 px (Schlagzeilen). Kleiner (18/20 px) für Listen in schmalen Spalten. Groß (24/26 px) für den Aufmacher. Sehr groß (26/34 px) für den Aufmacher der Video-Seite.',
			options: {
				default: { label: 'Normal', vars: { titleClass: '' } },
				small: { label: 'Klein', vars: { titleClass: ' z-teaser__title--small' } },
				smaller: { label: 'Kleiner', vars: { titleClass: ' z-teaser__title--smaller' } },
				large: { label: 'Groß', vars: { titleClass: ' z-teaser__title--large' } },
				extrasmall: { label: 'Sehr klein', vars: { titleClass: ' z-teaser__title--extrasmall' } },
				extralarge: { label: 'Sehr groß', vars: { titleClass: ' z-teaser__title--extralarge' } }
			}
		},
		kicker: {
			type: 'text',
			example: true,
			length: { typical: 18, max: 40 },
			default: 'Jugendarbeitslosigkeit in Großbritannien',
			description:
				'Spitzmarke über dem Titel, in Rot: Thema, wenige Wörter. In der Printbox „Diese Woche in der ZEIT“.'
		},
		title: {
			type: 'text',
			example: true,
			default: 'Leben in einer »Welt der Verzweiflung«',
			length: { typical: 42, max: 70 },
			description:
				'Überschrift. Bei Standard und Liste ist sie der Link auf den Artikel. Im Layout news bis 82 Zeichen.'
		},
		summary: {
			type: 'text',
			example: true,
			default:
				'Über die Nöte der Gen Z spricht ganz Europa. In Großbritannien ist es besonders extrem: Dort haben fast eine Million junge Menschen keinen Job.',
			length: { typical: 163, max: 170 },
			description: 'Ein bis zwei Sätze, die neugierig machen, ohne die Überschrift zu wiederholen.'
		},
		source: {
			type: 'text',
			default: 'DIE ZEIT',
			description:
				'Quelle in der Zeile unter einer Schlagzeile (layout=news), etwa „DIE ZEIT“ oder „dpa Sachsen“.'
		},
		author: {
			type: 'text',
			example: true,
			default: 'Anna Beispiel',
			description:
				'Name in der Autorenzeile hinter „Von“. Leer: ohne Autor; fehlt auch das Datum (und issue), entfällt die ganze Zeile. Die Printbox hat keine.'
		},
		frequency: {
			type: 'text',
			default: 'Jeden Donnerstag',
			description:
				'Nur subject=podcastSeries: wann neue Folgen erscheinen („Jeden Donnerstag“, „Alle zwei Wochen“), unter dem Titel der Serien-Kachel. Auf zeit.de in der Klasse der Autorenzeile.'
		},
		issue: {
			type: 'text',
			default: '',
			description:
				'Fundstelle in der gedruckten Ausgabe, etwa „DIE ZEIT 51/2026, S. 12“; steht in der Autorenzeile hinter dem Namen. Für Archiv und Suche im Printarchiv; zeit.de zeigt das an Teasern nicht (Paket-Ergänzung). Leer: nichts.'
		},
		showDate: {
			type: 'boolean',
			default: true,
			description:
				'Datum in der Autorenzeile. Auf Seiten einer Ausgabe im Archiv zeigt zeit.de keins (showDate=false), in Suche und Ressorts schon.',
			vars: {
				dateLine: ['', DATE_LINE]
			}
		},
		date: {
			type: 'text',
			example: true,
			default: 'Vor 2 Stunden',
			description:
				'Datum, wie es zu lesen ist: relativ bis eine Woche („Vor 2 Stunden“, „Vor 1 Tag“), danach „24. November 2026“.'
		},
		datetime: {
			type: 'text',
			default: '2026-11-27T19:01:21+01:00',
			description: 'Dasselbe Datum maschinenlesbar (ISO 8601) für das datetime-Attribut.'
		},
		comments: {
			type: 'boolean',
			default: true,
			description:
				'Link zu den Kommentaren mit Anzahl in den Aktionen. Aus, wenn der Artikel keine Kommentare hat (etwa ältere Archivtexte).',
			vars: {
				commentLink: [
					'',
					'\t\t\t<a class="z-text-button z-teaser__commentcount" href="{href}#comments" title="{commentCount} Kommentare" aria-label="{commentCount} Kommentare"><svg class="svg-symbol z-icon z-icon-stroke" aria-hidden="true"><use href="#svg-comment"></use></svg>{commentCount} <span class="visually-hidden">Kommentare</span></a>\n'
				]
			}
		},
		commentCount: {
			type: 'text',
			example: true,
			format: 'number',
			default: '9',
			description: 'Anzahl der Kommentare, nur mit comments.'
		},
		bookmark: {
			type: 'boolean',
			default: true,
			description: 'Knopf „Artikel merken“ in den Aktionen. Aus, wo Merken nicht möglich ist.',
			vars: {
				bookmarkButton: [
					'',
					'\t\t\t<button type="button" class="z-bookmark z-text-button" aria-label="Artikel merken" title="Artikel merken" aria-pressed="false"><svg class="svg-symbol z-bookmark__icon z-icon z-icon-stroke" aria-hidden="true"><use href="#svg-bookmark"></use></svg></button>\n'
				]
			}
		},
		imageSrc: {
			type: 'text',
			default: '',
			description: `${IMAGE_SRC_DESCRIPTION} Gilt für das Bild jedes Layouts (Standard, Liste, Wide, Poster, Cell, Cell Folgen); jedes hat seinen eigenen Platzhalter.`
		},
		followLabel: {
			type: 'text',
			default: 'Folgen',
			description:
				'Nur layout=cellFollow: Text des Follow Buttons rechts in der Zeile. Auf zeit.de „Folgen“, der Name steht ja daneben.'
		},
		following: {
			type: 'boolean',
			default: false,
			description:
				'Nur layout=cellFollow: Man folgt schon. Der Follow Button ist gedrückt (aria-pressed="true") und heißt „Gefolgt“; so unterscheiden sich gefolgte Zeilen von Vorschlägen.'
		},
		podcastCoverSrc: {
			type: 'text',
			default: '',
			description:
				'Nur mit podcastCover: Adresse des Serien-Covers auf dem Poster, erlaubt wie bei imageSrc (https://…, Pfad, data:image/…). Bis sie gesetzt ist, steht der graue Platzhalter da.'
		},
		imageAlt: {
			type: 'text',
			default: '',
			description:
				'Alternativtext des Bildes. zeit.de setzt im Standard den Titel ein und lässt ihn in der Liste leer.'
		},
		href: {
			type: 'text',
			default: 'https://www.zeit.de/2026/51/jugendarbeitslosigkeit-grossbritannien',
			description: 'Adresse des Artikels (bei der Printbox: der Ausgabe).'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-teaser__title',
			note: 'Der Titel wird grau (text-55); das Bild bleibt unverändert.'
		},
		focus: {
			label: 'Focus',
			implemented: true,
			force: [':focus-visible'],
			target: 'z-teaser__link',
			note: 'Bei der Printbox gibt es keinen Titellink; dort bekommt der Button den Fokus.'
		}
	},
	rules: [
		{
			id: 'teaser/link',
			fix: '<a class="z-teaser__link" href="…"><h3 class="z-teaser__heading">…</h3></a>',
			level: 'error',
			text: 'Ein Teaser führt irgendwohin: Titellink (a.z-teaser__link) oder, bei der Printbox, ein Button-Link in den Aktionen — jeweils mit href.',
			check: ({ byClass, line }) =>
				byClass('z-teaser')
					.filter(
						(el) =>
							!el.querySelector('a.z-teaser__link[href]') &&
							!el.querySelector('.z-teaser__actions a[href]')
					)
					.map((el) => ({
						rule: 'teaser/link',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Teaser ohne Titellink und ohne Link in den Aktionen.',
						suggestion:
							'<a class="z-teaser__link" href="…"><h3 class="z-teaser__heading">…</h3></a>'
					}))
		},
		{
			id: 'teaser/faux-link',
			fix: '<a class="z-teaser__faux-link" href="…" tabindex="-1" aria-hidden="true">…</a>',
			level: 'error',
			text: 'Der Flächenlink (a.z-teaser__faux-link) ist für Screenreader und Tastatur unsichtbar: aria-hidden="true" und tabindex="-1". Sonst gibt es jeden Teaser doppelt.',
			check: ({ byClass, line }) =>
				byClass('z-teaser__faux-link')
					.filter(
						(el) =>
							el.getAttribute('aria-hidden') !== 'true' || el.getAttribute('tabindex') !== '-1'
					)
					.map((el) => ({
						rule: 'teaser/faux-link',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Flächenlink ohne aria-hidden="true" und tabindex="-1".',
						suggestion:
							'<a class="z-teaser__faux-link" href="…" tabindex="-1" aria-hidden="true">…</a>'
					}))
		},
		{
			id: 'teaser/heading',
			fix: 'Eine Überschrift passender Ebene verwenden, meist <h3> unter dem Bereichstitel.',
			level: 'warn',
			text: 'Kicker und Titel stehen zusammen in einer Überschrift (h2–h4), getrennt durch einen versteckten Doppelpunkt — so liest ein Screenreader „Kicker: Titel“.',
			check: ({ byClass, line }) =>
				byClass('z-teaser__heading')
					.filter((el) => !/^h[2-4]$/i.test(el.tagName))
					.map((el) => ({
						rule: 'teaser/heading',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: `.z-teaser__heading auf <${el.tagName.toLowerCase()}>.`,
						suggestion:
							'Eine Überschrift passender Ebene verwenden, meist <h3> unter dem Bereichstitel.'
					}))
		},
		{
			id: 'teaser/img-alt',
			fix: 'alt="" für schmückende Bilder, sonst eine kurze Beschreibung.',
			level: 'error',
			text: 'Jedes Teaserbild hat ein alt-Attribut — leer, wenn es nur schmückt.',
			check: ({ byClass, line }) =>
				byClass('z-teaser__media')
					.flatMap((figure) => figure.querySelectorAll('img'))
					.filter((el) => el.getAttribute('alt') === undefined)
					.map((el) => ({
						rule: 'teaser/img-alt',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Teaserbild ohne alt-Attribut.',
						suggestion: 'alt="" für schmückende Bilder, sonst eine kurze Beschreibung.'
					}))
		},
		{
			id: 'teaser/one-audio',
			fix: 'Nur einen Audio Player je Teaser: readAloud für die Vorlesefassung eines Artikels, audio für eine Podcast-Folge.',
			level: 'warn',
			text: 'Ein Teaser hat höchstens einen Audio Player.',
			check: ({ byClass, line }) =>
				byClass('z-teaser')
					.filter((t) => t.querySelectorAll('.z-audio-player').length > 1)
					.map((t) => ({
						rule: 'teaser/one-audio',
						level: /** @type {const} */ ('warn'),
						line: line(t),
						message: 'Teaser mit mehr als einem Audio Player.',
						suggestion:
							'Nur einen Audio Player je Teaser: readAloud für die Vorlesefassung eines Artikels, audio für eine Podcast-Folge.'
					}))
		},
		{
			id: 'teaser/lead-once',
			fix: 'lead=true nur am ersten Teaser der Seite; alle weiteren breiten Teaser ohne lead (Bild 55,75 rem).',
			level: 'warn',
			text: 'Den Aufmacher (lead, Bild bis 62,5 rem) gibt es einmal je Seite, als ersten Teaser. So ist es auf der Startseite und der Videoseite von zeit.de; Ressort-Bereiche nehmen den breiten Teaser ohne lead.',
			check: ({ byClass, line }) => {
				const all = byClass('z-teaser');
				const leads = all.filter((el) => el.classList.contains('z-teaser--is-lead'));
				return leads
					.filter((el, i) => i > 0 || el !== all[0])
					.map((el) => ({
						rule: 'teaser/lead-once',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message:
							leads.indexOf(el) > 0
								? 'Zweiter Aufmacher (lead) auf der Seite.'
								: 'Der Aufmacher (lead) ist nicht der erste Teaser der Seite.',
						suggestion: 'lead nur am ersten Teaser; weitere breite Teaser ohne lead.'
					}));
			}
		},
		{
			id: 'teaser/wide-placement',
			fix: 'Den Wide-Teaser über die ganze Breite setzen (direkt in die Seite oder eine Section); in einer Grid-Spalte das Layout list nehmen, als Kachel layout=tile.',
			level: 'warn',
			text: 'Der Wide-Teaser braucht die ganze Inhaltsbreite: direkt in der Seite oder in einer Section, nicht in einer Spalte eines Grids.',
			check: ({ byClass, line, ancestor }) =>
				byClass('z-teaser--wide')
					.filter((el) =>
						ancestor(el, (node) =>
							(node.getAttribute?.('class') ?? '').split(/\s+/).includes('z-grid')
						)
					)
					.map((el) => ({
						rule: 'teaser/wide-placement',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: 'Wide-Teaser in einer Grid-Spalte: Er ist für die ganze Inhaltsbreite gebaut.',
						suggestion:
							'Den Wide-Teaser über die ganze Breite setzen (direkt in die Seite oder eine Section); in einer Grid-Spalte das Layout list nehmen, als Kachel layout=tile.'
					}))
		},
		{
			id: 'teaser/lead-first',
			fix: 'Den Wide-Teaser an den Anfang seines Abschnitts setzen, die übrigen Teaser darunter.',
			level: 'warn',
			text: 'Der Wide-Teaser ist der Aufmacher: Er steht als erster Teaser in seinem Abschnitt (section, sonst main), nicht unter anderen Teasern.',
			check: (ctx) => {
				// Teaser je Abschnitt (nächste section, sonst main); Wide-Teaser im grid meldet wide-placement.
				const hasClass = (/** @type {any} */ n, /** @type {string} */ c) =>
					(n.getAttribute?.('class') ?? '').split(/\s+/).includes(c);
				const groups = new Map();
				for (const t of ctx.byClass('z-teaser')) {
					const box =
						ctx.ancestor(
							t,
							(n) => hasClass(n, 'z-section') || n.tagName.toLowerCase() === 'main'
						) ?? ctx.root;
					if (!groups.has(box)) groups.set(box, { teasers: [], wides: [] });
					groups.get(box).teasers.push(t);
					if (hasClass(t, 'z-teaser--wide') && !ctx.ancestor(t, (n) => hasClass(n, 'z-grid')))
						groups.get(box).wides.push(t);
				}
				return [...groups.values()].flatMap(({ teasers, wides }) => {
					const lead = wides[0];
					if (!lead) return [];
					const before = teasers.filter(
						(t) => t !== lead && (t.range?.[0] ?? 0) < (lead.range?.[0] ?? 0)
					);
					return before.length
						? [
								{
									rule: 'teaser/lead-first',
									level: /** @type {const} */ ('warn'),
									line: ctx.line(lead),
									message: `Wide-Teaser nach ${before.length === 1 ? 'einem anderen Teaser' : `${before.length} anderen Teasern`} im selben Abschnitt: Der Aufmacher steht oben.`,
									suggestion:
										'Den Wide-Teaser als ersten Teaser des Abschnitts setzen, oder ihn als standard wie die übrigen.'
								}
							]
						: [];
				});
			}
		},
		{
			id: 'teaser/one-wide',
			fix: 'Den weiteren Wide-Teaser als standard setzen; wer zwei Aufmacher braucht, teilt in zwei Abschnitte (section) mit je eigener Überschrift.',
			level: 'warn',
			text: 'Höchstens ein Wide-Teaser je Abschnitt: In einer Reihe gleichrangiger Beiträge gibt es nur einen Aufmacher. Bereiche (section, ressort-area) dürfen je einen haben.',
			check: (ctx) => {
				const hasClass = (/** @type {any} */ n, /** @type {string} */ c) =>
					(n.getAttribute?.('class') ?? '').split(/\s+/).includes(c);
				// Je Abschnitt wie bei lead-first; Wide-Teaser im grid meldet wide-placement.
				const groups = new Map();
				for (const t of ctx.byClass('z-teaser--wide')) {
					if (ctx.ancestor(t, (n) => hasClass(n, 'z-grid'))) continue;
					const box =
						ctx.ancestor(
							t,
							(n) => hasClass(n, 'z-section') || n.tagName.toLowerCase() === 'main'
						) ?? ctx.root;
					groups.set(box, [...(groups.get(box) ?? []), t]);
				}
				return [...groups.values()]
					.map((wides) => ({ wides }))
					.filter(({ wides }) => wides.length > 1)
					.map(({ wides }) => ({
						rule: 'teaser/one-wide',
						level: /** @type {const} */ ('warn'),
						line: ctx.line(wides[1]),
						message: `${wides.length} Wide-Teaser im selben Abschnitt; der zweite nimmt dem Aufmacher die Wirkung.`,
						suggestion:
							'Die weiteren als teaser standard setzen oder einen eigenen Abschnitt (section mit Überschrift) beginnen.'
					}));
			}
		},
		{
			id: 'teaser/text-length',
			fix: 'Kürzen: Spitzmarke bis 40 Zeichen, Titel bis 70 (Layout news bis 82), Anriss bis 170.',
			level: 'warn',
			text: 'Texte im Teaser bleiben so lang wie auf zeit.de: Spitzmarke bis 40 Zeichen (üblich 18), Titel bis 70 (üblich 42, im Layout news bis 82), Anriss bis 170 (üblich 163). Längere Texte brechen öfter um, als das Layout vorsieht.',
			check: ({ byClass, line }) =>
				byClass('z-teaser').flatMap((teaser) => {
					const news = teaser.classList.contains('z-teaser--news');
					return /** @type {const} */ ([
						['kicker', 'Spitzmarke', 40],
						['title', 'Titel', news ? 82 : 70],
						['summary', 'Anriss', 170]
					]).flatMap(([part, label, max]) => {
						const el = teaser.querySelector(`.z-teaser__${part}`);
						const length = el ? el.text.replace(/\s+/g, ' ').trim().length : 0;
						return el && length > max
							? [
									{
										rule: 'teaser/text-length',
										level: /** @type {const} */ ('warn'),
										line: line(el),
										message: `${label} im Teaser hat ${length} Zeichen, auf zeit.de höchstens ${max}.`,
										suggestion: `Auf höchstens ${max} Zeichen kürzen.`
									}
								]
							: [];
					});
				})
		},
		{
			id: 'teaser/one-layout',
			fix: 'Genau eine Layout-Klasse, am besten per zds render teaser --set layout=…: --standard, --list, --wide, --ranked, --news, --poster (klein zusätzlich --poster-tiny), --cell oder --cell-follow; Kachel und Printbox sind Zusätze ("--tile --list", "--printbox --standard").',
			level: 'error',
			text: 'Ein Teaser hat genau ein Layout (standard, list, wide, ranked, news, poster, cell, cell-follow); die Kachel (tile) gehört zu list, die Printbox zu standard, das kleine Poster zu poster.',
			check: ({ byClass, line }) =>
				byClass('z-teaser')
					.filter((el) => {
						const layouts = [
							'standard',
							'list',
							'wide',
							'ranked',
							'poster',
							'news',
							'cell',
							'cell-follow'
						].filter((l) => el.classList.contains(`z-teaser--${l}`));
						const print = el.classList.contains('z-teaser--printbox');
						const tile = el.classList.contains('z-teaser--tile');
						return (
							layouts.length !== 1 ||
							(print && layouts[0] !== 'standard') ||
							(tile && layouts[0] !== 'list')
						);
					})
					.map((el) => ({
						rule: 'teaser/one-layout',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Teaser ohne oder mit mehreren Layouts.',
						suggestion:
							'Genau eine Layout-Klasse setzen, am besten mit zds render teaser --set layout=…; Kachel als "--tile --list", Printbox als "--printbox --standard".'
					}))
		}
	],
	related: ['bookmark', 'button', 'text-button', 'follow-button'],
	anatomy: {
		parts: [
			{
				selector: '.z-teaser__media',
				label: 'Bild',
				text: 'Im Standard 3 : 2; neben dem Text, sobald zwei Spalten Platz haben.',
				properties: ['aspect-ratio', 'width']
			},
			{
				selector: '.z-teaser__kicker',
				label: 'Kicker',
				text: 'Spitzmarke in Rot (accent-100), 14 px, über dem Titel.',
				properties: ['color', 'font-size', 'margin-bottom']
			},
			{
				selector: '.z-teaser__title',
				label: 'Titel',
				text: '20 px, ab 768 px Breite 22 px; im Hover grau.',
				properties: ['font-size', 'line-height', 'color']
			},
			{
				selector: '.z-teaser__summary',
				label: 'Anriss',
				text: '16 px in text-70.',
				properties: ['color', 'font-size', 'line-height', 'margin']
			},
			{
				selector: '.z-teaser__byline',
				label: 'Autorenzeile',
				text: 'Zeit und Autor, 14 px, gedämpft.',
				properties: ['color', 'font-size', 'gap']
			},
			{
				selector: '.z-teaser__actions',
				label: 'Aktionen',
				text: 'Kommentarzahl und Merken als Text Buttons, unten am Teaser.',
				properties: ['padding-top', 'color']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheets (centerpage.css und zon-teaser-printbox.css, Block .zon-teaser) und gespeicherte Seiten (Startseite, Politik, Suche), alles vom 2026-11-27'
	}
};
