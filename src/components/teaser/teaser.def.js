// @ts-check
// Markup nach gespeicherten Seiten von zeit.de (Startseite, Politik, Suche, 27.11.2026). Abweichungen
// des Pakets: Platzhalterbilder statt Fotos, Icons aus dem Sprite. Der Audioplayer in den Aktionen ist
// die Komponente Audio Player (Schalter audio).
import { instantiate } from '../../core/instantiate.js';
import audioPlayer from '../audio-player/audio-player.def.js';

/** Platzhalterbild als SVG — das Paket bringt keine Fotos mit. */
const placeholder = (
	/** @type {number} */ w,
	/** @type {number} */ h,
	/** @type {string} */ text
) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><rect width="100%" height="100%" fill="#d8d8d8"/><text x="50%" y="50%" fill="#69696c" font-family="sans-serif" font-size="${Math.round(h / 10)}" text-anchor="middle" dominant-baseline="middle">${text}</text></svg>`
	)}`;

/** Großes Bild im Format 3:2 („super“), vor dem Container. */
const SUPER = `\t<figure class="z-teaser__media z-teaser__media--desktop-super z-teaser__media--mobile-super">\n\t\t<img class="z-teaser__media-item" src="${placeholder(660, 440, 'Bild 3:2')}" width="660" height="440" alt="{imageAlt}">\n\t</figure>\n`;
/** Breites Bild über dem Text („wide“): Desktop 16:9, Handy quadratisch. */
const WIDE = `\t<figure class="z-teaser__media z-teaser__media--desktop-wide z-teaser__media--mobile-square">\n\t\t<img class="z-teaser__media-item" src="${placeholder(1280, 720, 'Bild 16:9')}" width="1280" height="720" alt="{imageAlt}">\n{videoOnImage}\t</figure>\n`;
/** Poster: Bild füllt die Fläche, der Text liegt darauf (Desktop und Handy quadratisch). */
const POSTER = `\t<figure class="z-teaser__media z-teaser__media--with-gradient z-teaser__media--desktop-square z-teaser__media--mobile-square">\n\t\t<img class="z-teaser__media-item" src="${placeholder(1200, 1200, 'Bild')}" width="1200" height="1200" alt="{imageAlt}">\n\t</figure>\n`;
/** Podcast-Cover auf dem Poster (zeit.de --podcastcover --in-container): im Container über dem Titel. */
const POSTER_COVER = `\t\t<img class="z-teaser__media-addition z-teaser__media-addition--podcastcover z-teaser__media-addition--in-container" src="${placeholder(88, 88, 'Cover')}" width="88" height="88" alt="">\n`;
/** Kleines Bild in der Liste: im Container, vor dem Link, ohne eigene Klasse am <img>. */
const SMALL = `\t\t<figure class="z-teaser__media">\n\t\t\t<img src="${placeholder(165, 110, 'Bild')}" width="165" height="110" alt="{imageAlt}">\n\t\t</figure>\n`;

/** Cell: kleines Bild links neben dem Text (Podcast-Cover oder Autorenbild). */
const CELL_IMAGE = `\t<figure class="z-teaser__media">\n\t\t<img src="${placeholder(84, 84, 'Bild')}" width="84" height="84" alt="">\n\t</figure>\n`;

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

const BYLINE =
	'\t\t<div class="z-teaser__byline">\n{dateLine}\t\t\t<span class="z-teaser__author">Von {author}</span>\n{issueLine}\t\t</div>\n';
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
	// Ausgabe und Seite nur, wenn gesetzt: sonst keine leere Zeile in der Autorenzeile.
	derive: (values) => ({
		issueLine: values.issue ? '\t\t\t<span class="z-teaser__issue">{issue}</span>\n' : ''
	}),
	props: {
		layout: {
			type: 'enum',
			default: 'default',
			description:
				'Standard: großes Bild (3:2) neben dem Text, auf schmalen Bildschirmen darüber. Liste: Text mit kleinem Bild rechts, für Reihen untereinander. Wide: Bild über die volle Inhaltsbreite (16:9, auf dem Handy quadratisch), darunter der Text; der Aufmacher, auf zeit.de immer mit titleSize=large. Rang: Platz in einer Rangliste („Meistgelesen“) mit großer Zahl aus rank vor dem Text. Poster: Bild über die ganze Fläche, Kicker und Titel weiß darauf über einem dunklen Verlauf; hochkant, ab 520 px Breite quadratisch, ab 768 px 16:9. Poster klein: kleines Poster im Karussell der Podcast-Übersicht, mit Audio Player (audio). Cell: kleines Bild links, Text daneben, ohne Aktionen; für Podcast-Serien und Autoren (subject). Tile: Listen-Teaser als Kachel mit Innenabstand für Raster. Schlagzeile: nur Kicker, Titel, Zeit und Quelle, ohne Bild, für die Schlagzeilen-Seite; mit titleSize=small. Printbox: „Diese Woche in der ZEIT“ auf getönter Fläche, mit Button statt Titellink.',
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
				'Wofür der Teaser steht. Artikel: wie gewohnt. Podcast-Serie (zeit.de --is-podcast-series): in der Cell mit Cover und Erscheinungsrhythmus (frequency) statt Anriss. Autor (--is-author): nur der Name als Titel, ohne Kicker, in jedem Layout; in der Cell mit rundem Bild und der Funktion als Anriss.',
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
			default: 'Jugendarbeitslosigkeit in Großbritannien',
			description:
				'Spitzmarke über dem Titel, in Rot: Thema, wenige Wörter. In der Printbox „Diese Woche in der ZEIT“.'
		},
		title: {
			type: 'text',
			example: true,
			default: 'Leben in einer »Welt der Verzweiflung«',
			description: 'Überschrift. Bei Standard und Liste ist sie der Link auf den Artikel.'
		},
		summary: {
			type: 'text',
			example: true,
			default:
				'Über die Nöte der Gen Z spricht ganz Europa. In Großbritannien ist es besonders extrem: Dort haben fast eine Million junge Menschen keinen Job.',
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
			description: 'Name in der Autorenzeile. Die Printbox hat keine.'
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
				dateLine: [
					'',
					'\t\t\t<time class="z-teaser__datetime" datetime="{datetime}">{date}</time>\n'
				]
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
			id: 'teaser/one-layout',
			fix: 'Genau eine Layout-Klasse, am besten per zds render teaser --set layout=…: --standard, --list, --wide, --ranked, --news, --poster (klein zusätzlich --poster-tiny) oder --cell; Kachel und Printbox sind Zusätze ("--tile --list", "--printbox --standard").',
			level: 'error',
			text: 'Ein Teaser hat genau ein Layout (standard, list, wide, ranked, news, poster, cell); die Kachel (tile) gehört zu list, die Printbox zu standard, das kleine Poster zu poster.',
			check: ({ byClass, line }) =>
				byClass('z-teaser')
					.filter((el) => {
						const layouts = ['standard', 'list', 'wide', 'ranked', 'poster', 'news', 'cell'].filter(
							(l) => el.classList.contains(`z-teaser--${l}`)
						);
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
	related: ['bookmark', 'button', 'text-button'],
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
