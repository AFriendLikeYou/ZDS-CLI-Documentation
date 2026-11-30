// @ts-check
// Partner-Kästen der Startseite von zeit.de: Stellenmarkt (.joblisting, mit academics) und
// Studiengänge (.studylisting, HeyStudium). Die Links stammen aus der gespeicherten Startseite
// (28.11.2026), wo ein Skript sie aus JSON baut; das CSS lag nicht vor. Aussehen, Farben und Logos
// nach Figma (❖ ZDS, Widgets: „ZEIT ONLINE Stellenmarkt“ 5837:55770, „HeyStudium“ 4170:731).
// Die Logos stehen als Symbole im Sprite (src/foundations/logo-*.svg).
import { headingLevel } from '../heading-level.js';

/** search ist ein Linien-Icon (z-icon-stroke), arrow-right eins mit Fläche. */
const icon = (/** @type {string} */ name, /** @type {string} */ cls) =>
	`<svg class="svg-symbol z-icon${name === 'search' ? ' z-icon-stroke' : ''} ${cls}" aria-hidden="true"><use href="#svg-${name}"></use></svg>`;

const logo = (/** @type {string} */ id, /** @type {string} */ label, /** @type {string} */ cls) =>
	`<svg class="${cls}" role="img" aria-label="${label}"><use href="#svg-${id}"></use></svg>`;

const JOBS = /** @type {[string, string][]} */ ([
	[
		'Geisteswissenschaften',
		'https://jobs.zeit.de/stellenanzeigen/branche-kultur+branche-kunst-design-gestaltung+branche-musik+branche-film-theater-schauspiel-regie+branche-soziologie+branche-religion-theologie+branche-philosophie+branche-geschichte-kunstgeschichte-archaeologie+branche-sprachen-literatur/Q0VGRz4_QURJ'
	],
	[
		'Gesellschaft, Pädagogik &amp; Soziales',
		'https://jobs.zeit.de/stellenanzeigen/branche-gesundheit-pflege-sport+branche-erziehung-paedagogik-weiterbildung+branche-sozialpaedagogik-soziale-arbeit+branche-politik/PTs8QA=='
	],
	[
		'Ingenieure, IT &amp; Technik',
		'https://jobs.zeit.de/stellenanzeigen/branche-medizintechnik+branche-materialien-werkstoffe+branche-lebensmitteltechnologie+branche-neurowissenschaften+branche-physik+branche-bioinformatik+branche-mathematik+branche-umwelt+branche-wirtschaftsingenieurwesen+branche-elektrotechnik-elektronik/KCkqLDE0NTo4HR4fICEiIyQlJicrLzAyM4EU'
	],
	[
		'Medien &amp; Kommunikation',
		'https://jobs.zeit.de/stellenanzeigen/branche-wissenschaftsmanagement+branche-medien-kommunikation-informationsmanagement+branche-medien-public_relations/SkiBFQ=='
	],
	[
		'Medizin, Gesundheit &amp; Psychologie',
		'https://jobs.zeit.de/stellenanzeigen/branche-ernaehrung+branche-medizintechnik+branche-neurowissenschaften+branche-humanmedizin+branche-veterinaermedizin+branche-zahnmedizin+branche-psychologie-psychotherapie+branche-gesundheit-pflege-sport/GygsFRYXGT0='
	],
	[
		'Naturwissenschaften &amp; Life Sciences',
		'https://jobs.zeit.de/stellenanzeigen/branche-chemie+branche-biochemie+branche-biologie+branche-molekularbiologie+branche-biotechnologie+branche-mikrobiologie+branche-pharma+branche-biomedizin+branche-biophysik+branche-geowissenschaften/AQIDBAUGBwgJEBIbKCkqLDE0NTo='
	],
	[
		'Öffentliche Verwaltung &amp; öffentlicher Dienst',
		'https://jobs.zeit.de/stellenanzeigen/branche-oeffentlicher-dienst/gRY='
	],
	[
		'Wirtschaft, Management &amp; Recht',
		'https://jobs.zeit.de/stellenanzeigen/branche-umwelt+branche-wirtschaft-management-verwaltung+branche-wirtschaftsingenieurwesen+branche-recht+branche-wissenschaftsmanagement/Ojc4OUo='
	]
]);
const STUDIES = /** @type {[string, string][]} */ ([
	['Ingenieurwesen studieren', 'https://studiengaenge.zeit.de/studium/ingenieurwissenschaften'],
	[
		'Sprachen und Kulturen studieren',
		'https://studiengaenge.zeit.de/studium/sprachen-und-kulturen'
	],
	[
		'Mathe und Informatik studieren',
		'https://studiengaenge.zeit.de/studium/mathematik-und-informatik'
	],
	[
		'Duales Studium bei der Polizei NRW',
		'https://studiengaenge.zeit.de/ratgeber/so-sieht-der-studi-alltag-im-dualen-polizeistudium-aus'
	],
	[
		'Zweitwohnsitz als Student',
		'https://studiengaenge.zeit.de/ratgeber/zweitwohnsitz-als-student-wichtige-informationen-und-tipps'
	],
	[
		'Uni wechseln im gleichen Studiengang',
		'https://studiengaenge.zeit.de/ratgeber/uni-wechseln-im-gleichen-studiengang-so-funktionierts'
	],
	[
		'So funktioniert Erasmus',
		'https://studiengaenge.zeit.de/ratgeber/das-erasmus-programm-so-funktioniert-das-auslandssemester-im-studium'
	],
	[
		'10 Studiengänge mit Zukunft!',
		'https://studiengaenge.zeit.de/ratgeber/studiengange-mit-zukunft-die-top-10'
	]
]);

const cards = (/** @type {[string, string][]} */ list, /** @type {'jobs' | 'studies'} */ kind) =>
	list
		.map(([title, href]) =>
			kind === 'jobs'
				? `\t\t<li><a class="z-partner-listing__card" href="${href}"><span class="z-partner-listing__badge">${icon('search', 'z-partner-listing__badge-icon')}</span><span class="z-partner-listing__label">${title}</span></a></li>`
				: `\t\t<li><a class="z-partner-listing__card" href="${href}"><span class="z-partner-listing__label">${title}</span><span class="z-partner-listing__badge">${icon('arrow-right', 'z-partner-listing__badge-icon')}</span></a></li>`
		)
		.join('\n');

const JOBS_FOOT = [
	'\t<div class="z-partner-listing__brand">',
	`\t\t<a class="z-partner-listing__brand-link" href="https://jobs.zeit.de">${logo('logo-zeit-online-stellenmarkt', 'ZEIT ONLINE Stellenmarkt', 'z-partner-listing__logo z-partner-listing__logo--stellenmarkt')}</a>`,
	`\t\t<span class="z-partner-listing__partner">In Kooperation mit ${logo('logo-academics', 'academics', 'z-partner-listing__logo z-partner-listing__logo--academics')}</span>`,
	'\t</div>'
].join('\n');

const STUDIES_FOOT = [
	'\t<div class="z-partner-listing__brand">',
	`\t\t<a class="z-partner-listing__brand-link" href="https://studiengaenge.zeit.de">${logo('logo-heystudium', 'HeyStudium – Studienorientierung von DIE ZEIT', 'z-partner-listing__logo z-partner-listing__logo--heystudium')}</a>`,
	'\t</div>'
].join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'partner-listing',
	name: 'Partner Listing',
	category: 'Inhalt',
	level: 'organism',
	root: 'z-partner-listing',
	extraClasses: [
		'z-partner-listing--jobs',
		'z-partner-listing--studies',
		'z-partner-listing__title',
		'z-partner-listing__list',
		'z-partner-listing__card',
		'z-partner-listing__badge',
		'z-partner-listing__badge-icon',
		'z-partner-listing__label',
		'z-partner-listing__brand',
		'z-partner-listing__brand-link',
		'z-partner-listing__partner',
		'z-partner-listing__logo',
		'z-partner-listing__logo--stellenmarkt',
		'z-partner-listing__logo--academics',
		'z-partner-listing__logo--heystudium'
	],
	files: { css: 'partner-listing.css' },
	preview: 'fill',
	template: [
		'<aside class="z-partner-listing{classes}" aria-labelledby="{id}">',
		'\t<{headingLevel} class="z-partner-listing__title" id="{id}">{title}</{headingLevel}>',
		'\t<ul class="z-partner-listing__list">',
		'{cards}',
		'\t</ul>',
		'{foot}',
		'</aside>'
	].join('\n'),
	derive: (values) => ({
		title: values.heading
			? '{heading}'
			: values.partner === 'studies'
				? 'Jetzt Studiengang finden'
				: 'Jetzt Jobsuche starten'
	}),
	props: {
		partner: {
			type: 'enum',
			default: 'jobs',
			description:
				'Welcher Partner. Stellenmarkt (jobs): Berufsfelder mit Lupe, Abbinder „ZEIT ONLINE Stellenmarkt – In Kooperation mit academics“, Akzent grün. Studiengänge (studies): Studienfächer und Ratgeber mit Pfeil, Logo HeyStudium, Akzent lila. Auf zeit.de beide auf der Startseite.',
			options: {
				jobs: {
					label: 'Stellenmarkt',
					class: 'z-partner-listing--jobs',
					vars: { cards: cards(JOBS, 'jobs'), foot: JOBS_FOOT }
				},
				studies: {
					label: 'Studiengänge',
					class: 'z-partner-listing--studies',
					vars: { cards: cards(STUDIES, 'studies'), foot: STUDIES_FOOT }
				}
			}
		},
		heading: {
			type: 'text',
			default: '',
			description:
				'Überschrift. Leer: „Jetzt Jobsuche starten“ bzw. „Jetzt Studiengang finden“ wie in Figma.'
		},
		headingLevel: headingLevel(
			'h2',
			'Ebene der Überschrift (heading): h2 als eigener Bereich, h3 unter einem Bereichstitel.'
		),
		id: {
			type: 'text',
			default: 'partner-listing-title',
			description:
				'id der Überschrift; benennt den Kasten (aria-labelledby). Je Kasten auf der Seite eindeutig.',
			internal: true
		}
	},
	states: { default: { label: 'Ruhe', implemented: true } },
	rules: [],
	related: ['shop-teaser', 'kiosk-item', 'section'],
	anatomy: {
		parts: [
			{
				selector: '.z-partner-listing',
				label: 'Kasten',
				text: 'Fläche background-10, 24/16 px Innenabstand, ab 48em 32 px und Ecken 4 px.',
				properties: ['background-color', 'padding', 'border-radius']
			},
			{
				selector: '.z-partner-listing__card',
				label: 'Karte',
				text: 'Weiß mit Rahmen border-70; zwei Spalten, ab 48em vier, 12 bzw. 16 px Abstand. Stellenmarkt: Lupe auf grünem Quadrat über dem Text. Studiengänge: Text, rechts ein runder Pfeil in Lila.',
				properties: ['border', 'border-radius', 'padding']
			},
			{
				selector: '.z-partner-listing__brand',
				label: 'Abbinder',
				text: 'Logos der Partner; Stellenmarkt unten, HeyStudium ab 48em oben rechts neben der Überschrift.',
				properties: ['gap']
			}
		]
	},
	provenance: {
		source:
			'Figma ❖ ZDS (Widgets: ZEIT ONLINE Stellenmarkt, HeyStudium) für Aussehen und Logos; Links aus der gespeicherten Startseite von zeit.de (.joblisting, .studylisting), alles vom 2026-11-28'
	}
};
