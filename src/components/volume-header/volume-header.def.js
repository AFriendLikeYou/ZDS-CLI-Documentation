// @ts-check
// Markup nach der gespeicherten Seite einer Ausgabe von zeit.de (DIE ZEIT 51/2026, 28.11.2026):
// .volume-hero (Titelseite, ZEITmagazin, Titelthema, Datum, Aktionen) und .magazin-bar darunter.
// Abweichungen des Pakets: Klassen auf z-, Platzhalter statt Titelseiten, eine Hülle .z-volume-header
// um beide Teile, Merken sichtbar (zeit.de blendet es per hidden aus, bis das Skript es zeigt).
import { imageSrc } from '../image-src.js';

const cover = (/** @type {number} */ w, /** @type {number} */ h, /** @type {string} */ fill) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${fill}"/></svg>`
	)}`;

const chevron =
	'<svg class="svg-symbol z-icon" aria-hidden="true"><use href="#svg-chevron-right"></use></svg>';

const MAGAZIN = [
	'\t<div class="z-volume-header__magazin">',
	`\t\t<img class="z-volume-header__magazin-cover" src="{magazineCover}" alt="" width="67" height="90">`,
	'\t\t<div class="z-volume-header__magazin-text">',
	'\t\t\t<span class="z-volume-header__magazin-title">{magazineTitle}</span>',
	`\t\t\t<a class="z-text-button z-text-button--unpadded" href="{magazineHref}">Zum ZEITmagazin ${chevron}</a>`,
	'\t\t</div>',
	'\t</div>',
	''
].join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'volume-header',
	name: 'Volume Header',
	category: 'Inhalt',
	level: 'organism',
	root: 'z-volume-header',
	extraClasses: [
		'z-volume-header__hero',
		'z-volume-header__content',
		'z-volume-header__faux-link',
		'z-volume-header__covers',
		'z-volume-header__covers--solo',
		'z-volume-header__zeit-cover',
		'z-volume-header__magazin-cover-large',
		'z-volume-header__title',
		'z-volume-header__extract',
		'z-volume-header__metadata',
		'z-volume-header__actions',
		'z-volume-header__magazin',
		'z-volume-header__magazin-cover',
		'z-volume-header__magazin-text',
		'z-volume-header__magazin-title',
		'z-text-button',
		'z-text-button--on-image',
		'z-text-button--bold',
		'z-text-button--unpadded',
		'z-bookmark',
		'z-bookmark__icon'
	],
	files: { css: 'volume-header.css' },
	preview: 'fill',
	template: [
		'<div class="z-volume-header{classes}">',
		'\t<div class="z-volume-header__hero" style="--z-volume-header-color: {color}">',
		'\t\t<div class="z-volume-header__content">',
		'\t\t\t<a class="z-volume-header__faux-link" href="{href}" tabindex="-1" aria-hidden="true">{title}</a>',
		'\t\t\t<div class="z-volume-header__covers{coversClass}">',
		`\t\t\t\t<img class="z-volume-header__zeit-cover" src="{zeitCover}" alt="Titelseite DIE ZEIT {issue}" width="285" height="203">`,
		'{magazinCover}\t\t\t</div>',
		'\t\t\t<h1 class="z-volume-header__title">{title}</h1>',
		'\t\t\t<div class="z-volume-header__extract">{extract}</div>',
		'\t\t\t<div class="z-volume-header__metadata">DIE ZEIT {issue} vom <time datetime="{datetime}">{date}</time></div>',
		'\t\t\t<div class="z-volume-header__actions">',
		'\t\t\t\t<button type="button" class="z-bookmark z-text-button z-text-button--on-image" aria-label="Ausgabe merken" title="Ausgabe merken" aria-pressed="false"><svg class="svg-symbol z-bookmark__icon z-icon z-icon-stroke" aria-hidden="true"><use href="#svg-bookmark"></use></svg></button>',
		`\t\t\t\t<a class="z-text-button z-text-button--on-image z-text-button--bold" href="{epaperHref}">E-Paper ${chevron}</a>`,
		`\t\t\t\t<a class="z-text-button z-text-button--on-image z-text-button--bold" href="https://www.zeit.de/archiv/index">Archiv ${chevron}</a>`,
		'\t\t\t</div>',
		'\t\t</div>',
		'\t</div>',
		'{magazinBar}</div>'
	].join('\n'),
	// Eigene Titelbilder; leer oder unsicher bleibt der graue Platzhalter.
	derive: (values) => ({
		zeitCover: imageSrc(values.imageSrc, cover(285, 203, '#ececec'), ''),
		magazineCover: imageSrc(values.magazineImageSrc, cover(130, 175, '#d8d8d8'), '')
	}),
	props: {
		imageSrc: {
			type: 'text',
			default: '',
			description:
				'Adresse der Titelseite der ZEIT (https://…, Pfad oder data:image/…), Querformat 285 : 203. Leer oder unsicher: grauer Platzhalter.'
		},
		magazineImageSrc: {
			type: 'text',
			onlyWith: 'magazine',
			default: '',
			description:
				'Adresse des Titels des ZEITmagazins, Hochformat 130 : 175; erscheint neben der Titelseite und klein in der Leiste darunter. Nur mit magazine=true. Leer oder unsicher: grauer Platzhalter.'
		},
		magazine: {
			aliases: ['magazin'],
			type: 'boolean',
			default: true,
			description:
				'Mit ZEITmagazin: Cover schräg neben der Titelseite und eine Leiste darunter mit Titel und „Zum ZEITmagazin“. Aus für Ausgaben ohne Magazin; dann steht die Titelseite allein.',
			vars: {
				magazinCover: [
					'',
					`\t\t\t\t<img class="z-volume-header__magazin-cover-large" src="{magazineCover}" alt="Titelseite ZEITmagazin" width="130" height="175">\n`
				],
				magazinBar: ['', MAGAZIN],
				coversClass: [' z-volume-header__covers--solo', '']
			}
		},
		color: {
			type: 'text',
			example: true,
			default: '#d7afff',
			description:
				'Farbe der Ausgabe (zeit.de --volume-bg-color, je Ausgabe aus der Titelseite); darüber liegt ein Verlauf nach Schwarz. Weiße Schrift: dunkel genug wählen oder auf den Verlauf vertrauen.'
		},
		issue: {
			type: 'text',
			example: true,
			default: '51/2026',
			description:
				'Nummer und Jahr der Ausgabe im Format „51/2026“ (Nummer/Jahr, ohne „Nr.“). Der Baustein setzt „DIE ZEIT … vom“ davor und nutzt sie im Alternativtext der Titelseite.'
		},
		title: {
			type: 'text',
			example: true,
			default: 'Frauen unterm Hakenkreuz',
			description: 'Titelthema der Ausgabe, als h1 der Seite.'
		},
		extract: {
			type: 'text',
			example: true,
			default:
				'Sie waren nicht nur Mitläuferinnen: Millionen Frauen unterstützten das NS-Regime. Warum ihre Rolle so lange verdrängt wurde.',
			description: 'Anriss zum Titelthema, zwei, drei Sätze.'
		},
		href: {
			type: 'text',
			example: true,
			default:
				'https://www.zeit.de/2026/51/frauen-nationalsozialismus-frauenschaft-deutsches-frauenwerk',
			description: 'Artikel zum Titelthema; die ganze Fläche verlinkt darauf.'
		},
		date: {
			type: 'text',
			example: true,
			default: '25. November 2026',
			description:
				'Erscheinungstag in Worten im Format „25. November 2026“ (Tag. Monat Jahr); dieselbe Angabe maschinenlesbar in datetime.'
		},
		datetime: {
			type: 'text',
			example: true,
			default: '2026-11-25',
			description: 'Erscheinungstag maschinenlesbar (ISO 8601).'
		},
		epaperHref: {
			type: 'text',
			example: true,
			default: 'https://premium.zeit.de/abo/diezeit/2026/51',
			description:
				'Adresse des E-Papers dieser Ausgabe (https://…), Ziel des Links „E-Paper“; den Linktext setzt der Baustein.'
		},
		magazineTitle: {
			aliases: ['magazinTitle'],
			type: 'text',
			onlyWith: 'magazine',
			example: true,
			default: '»Ihr könnt euch ruhig in mich verlieben«',
			description: 'Nur mit magazine: Titelthema des ZEITmagazins.'
		},
		magazineHref: {
			aliases: ['magazinHref'],
			type: 'text',
			example: true,
			onlyWith: 'magazine',
			default: 'https://www.zeit.de/2026/51/index#ZEITmagazin',
			description: 'Nur mit magazine: Sprungziel zum ZEITmagazin, meist der Bereich weiter unten.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [],
	behavior: {
		entries: [],
		notHandled: [
			'Merken (Bookmark) ohne Skript: aria-pressed beim Klick umschalten (und speichern) muss die Seite selbst'
		]
	},
	related: ['volume-overview', 'date-picker', 'image-header'],
	anatomy: {
		parts: [
			{
				selector: '.z-volume-header__hero',
				label: 'Fläche',
				text: 'Farbe der Ausgabe mit Verlauf nach Schwarz, weiße Schrift, mittig; oben Titelseite und ZEITmagazin übereinander versetzt.',
				properties: ['background-color', 'padding']
			},
			{
				selector: '.z-volume-header__title',
				label: 'Titel',
				text: 'Tiemann Schmal, 54 px, Zeilenhöhe 1, ausgewogen umbrochen.',
				properties: ['font-family', 'font-size', 'line-height']
			},
			{
				selector: '.z-volume-header__magazin',
				label: 'ZEITmagazin',
				text: 'Leiste unter der Fläche: kleines Cover, Titel in Tiemann 26 px, „Zum ZEITmagazin“.',
				properties: ['gap', 'padding']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (volume-header.css) und gespeicherte Seite der Ausgabe 51/2026, alles vom 2026-11-28'
	}
};
