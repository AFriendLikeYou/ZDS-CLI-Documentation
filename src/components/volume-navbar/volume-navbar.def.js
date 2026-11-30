// @ts-check
// Markup nach der gespeicherten Seite einer Ausgabe von zeit.de (DIE ZEIT 51/2026, 28.11.2026):
// .volume-navbar, klebende Leiste mit zwei Popovern — links die Ausgabenwahl, rechts das
// Inhaltsverzeichnis nach Ressorts. Abweichungen des Pakets: Klassen auf z-, Platzhalter statt
// Titelseiten, schlichte Listen statt role="menu" (ohne Pfeiltasten-Bedienung wäre das Menü-Muster
// falsch), Lage der Popover per volume-navbar.js, eine Auswahl der Ausgaben und Ressorts.

const cover = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" width="67" height="48" viewBox="0 0 67 48"><rect width="100%" height="100%" fill="#d8d8d8"/></svg>'
)}`;

const icon = (/** @type {string} */ name, /** @type {string} */ cls = '') =>
	`<svg class="svg-symbol z-icon${name === 'chevron-right' ? '' : ' z-icon-stroke'}${cls ? ` ${cls}` : ''}" aria-hidden="true"><use href="#svg-${name}"></use></svg>`;

/** Weitere Ausgaben im Auswahlmenü (die aktuelle steht davor). */
const VOLUMES = /** @type {[string, string][]} */ ([
	['DIE ZEIT 50/2026', 'https://www.zeit.de/2026/50/index'],
	['DIE ZEIT 49/2026', 'https://www.zeit.de/2026/49/index'],
	['DIE ZEIT 48/2026', 'https://www.zeit.de/2026/48/index']
]);

/** Inhaltsverzeichnis: Ressort, Sprungziel auf der Seite und Artikel (Kicker, Titel, Adresse). */
const TOC = [
	{
		title: 'Seite 1',
		href: 'https://www.zeit.de/2026/51/index#Seite%201',
		teasers: [
			[
				'Jensen Huang',
				'Achill in Sneakern',
				'https://www.zeit.de/2026/51/jensen-huang-nvidia-chef-rueckkehr-aktie'
			],
			[
				'Jamal Musiala',
				'Das Bayern-Patriarchat verliert die Kontrolle',
				'https://www.zeit.de/2026/51/fc-bayern-muenchen-jamal-musiala-krankheit-vertrag'
			]
		]
	},
	{
		title: 'Politik',
		href: 'https://www.zeit.de/2026/51/index#Politik',
		teasers: [
			[
				'Friedrich Merz',
				'Der Kanzlersturz als Dauerzustand',
				'https://www.zeit.de/2026/51/friedrich-merz-cdu-kanzler-krise-markus-soeder-bundeshaushalt'
			],
			[
				'Fall in Soest',
				'Er sagt: »Mal sehen, ob du die Nacht überlebst«',
				'https://www.zeit.de/2026/51/soest-fall-krankenpfleger-gefangenschaft'
			],
			[
				'Mark Carney',
				'Der Mittelmächtige',
				'https://www.zeit.de/2026/51/mark-carney-kanada-trump-usa-europa-mittelmaechte'
			]
		]
	},
	{
		title: 'Dossier',
		href: 'https://www.zeit.de/2026/51/index#Dossier',
		teasers: [
			[
				'Christian Angermayer',
				'Das neue Spielzeug der Superreichen? Ein T-Rex im Wohnzimmer',
				'https://www.zeit.de/2026/51/christian-angermayer-dinosaurier-fossilien-nanotyrannus-auktionen'
			]
		]
	}
];

const volumeItems = [
	`\t\t\t<li><a class="z-volume-navbar__volume" href="{currentHref}" aria-current="page"><img class="z-volume-navbar__cover" src="${cover}" alt="" width="67" height="48"><span class="z-volume-navbar__volume-label z-volume-navbar__volume-label--current">DIE ZEIT {issue}</span>${icon('checkmark', 'z-volume-navbar__checkmark')}</a></li>`,
	...VOLUMES.map(
		([label, href]) =>
			`\t\t\t<li><a class="z-volume-navbar__volume" href="${href}"><img class="z-volume-navbar__cover" src="${cover}" alt="" width="67" height="48" loading="lazy"><span class="z-volume-navbar__volume-label">${label}</span></a></li>`
	),
	`\t\t\t<li><a class="z-volume-navbar__archive-link z-text-button z-text-button--bold z-text-button--unpadded" href="https://www.zeit.de/archiv/index">Zum Archiv ${icon('chevron-right')}</a></li>`
].join('\n');

const tocItems = TOC.map((r) =>
	[
		`\t\t\t<li><a class="z-volume-navbar__ressort-title" href="${r.href}">${r.title}</a>`,
		'\t\t\t\t<ul class="z-volume-navbar__teaser-list">',
		...r.teasers.map(
			([info, title, href]) =>
				`\t\t\t\t\t<li><a class="z-volume-navbar__teaser" href="${href}"><span class="z-volume-navbar__teaser-info">${info}</span><span class="z-volume-navbar__teaser-title">${title}</span></a></li>`
		),
		'\t\t\t\t</ul>',
		'\t\t\t</li>'
	].join('\n')
).join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'volume-navbar',
	name: 'Volume Navbar',
	category: 'Navigation',
	level: 'organism',
	root: 'z-volume-navbar',
	// Fest im Markup, ohne Eigenschaft: weitere Ausgaben und Artikel aus ZEIT 51/2026. check meldet sie auf fertigen Seiten.
	exampleTexts: [
		...VOLUMES.map(([label]) => label),
		...TOC.flatMap((r) => r.teasers.flatMap(([info, title]) => [info, title]))
	],
	extraClasses: [
		'z-volume-navbar--sticky',
		'z-volume-navbar__content',
		'z-volume-navbar__button',
		'z-volume-navbar__button--left',
		'z-volume-navbar__button--right',
		'z-volume-navbar__button-label',
		'z-volume-navbar__button-icon',
		'z-volume-navbar__button-icon--open',
		'z-volume-navbar__button-icon--close',
		'z-volume-navbar__button-icon--large',
		'z-volume-navbar__dropdown',
		'z-volume-navbar__dropdown--left',
		'z-volume-navbar__dropdown--right',
		'z-volume-navbar__volumes',
		'z-volume-navbar__volume',
		'z-volume-navbar__cover',
		'z-volume-navbar__volume-label',
		'z-volume-navbar__volume-label--current',
		'z-volume-navbar__checkmark',
		'z-volume-navbar__archive-link',
		'z-volume-navbar__ressort-title',
		'z-volume-navbar__teaser-list',
		'z-volume-navbar__teaser',
		'z-volume-navbar__teaser-info',
		'z-volume-navbar__teaser-title',
		'z-text-button',
		'z-text-button--bold',
		'z-text-button--unpadded'
	],
	files: { css: 'volume-navbar.css', js: 'volume-navbar.js' },
	preview: 'frame',
	template: [
		'<nav class="z-volume-navbar{classes}" aria-label="Ausgabennavigation">',
		'\t<div class="z-volume-navbar__content">',
		`\t\t<button type="button" class="z-volume-navbar__button z-volume-navbar__button--left z-volume-navbar__volume z-text-button" popovertarget="{id}-volumes" aria-expanded="false"><img class="z-volume-navbar__cover" src="${cover}" alt="" width="67" height="48"><span class="z-volume-navbar__volume-label z-volume-navbar__volume-label--current">DIE ZEIT {issue}${icon('chevron-down', 'z-volume-navbar__button-icon z-volume-navbar__button-icon--open')}${icon('chevron-up', 'z-volume-navbar__button-icon z-volume-navbar__button-icon--close')}</span><span class="visually-hidden"> – Ausgabe wählen</span></button>`,
		'\t\t<ul class="z-volume-navbar__dropdown z-volume-navbar__dropdown--left z-volume-navbar__volumes" id="{id}-volumes" popover aria-label="Ausgaben">',
		volumeItems,
		'\t\t</ul>',
		`\t\t<button type="button" class="z-volume-navbar__button z-volume-navbar__button--right z-text-button" popovertarget="{id}-toc" aria-expanded="false" aria-label="Inhalt"><span class="z-volume-navbar__button-label">Inhalt ${icon('chevron-down', 'z-volume-navbar__button-icon z-volume-navbar__button-icon--open')}${icon('chevron-up', 'z-volume-navbar__button-icon z-volume-navbar__button-icon--close')}</span>${icon('menu', 'z-volume-navbar__button-icon z-volume-navbar__button-icon--open z-volume-navbar__button-icon--large')}${icon('close', 'z-volume-navbar__button-icon z-volume-navbar__button-icon--close z-volume-navbar__button-icon--large')}</button>`,
		'\t\t<ul class="z-volume-navbar__dropdown z-volume-navbar__dropdown--right" id="{id}-toc" popover aria-label="Inhaltsverzeichnis">',
		tocItems,
		'\t\t</ul>',
		'\t</div>',
		'</nav>'
	].join('\n'),
	props: {
		sticky: {
			type: 'boolean',
			default: true,
			description:
				'Klebt beim Scrollen oben (zeit.de --sticky), auf der Seite einer Ausgabe unter dem Kopf.',
			class: 'z-volume-navbar--sticky'
		},
		issue: {
			type: 'text',
			example: true,
			default: '51/2026',
			description:
				'Aktuelle Ausgabe im Format „51/2026“ (Nummer/Jahr); der Baustein setzt „DIE ZEIT“ davor.'
		},
		currentHref: {
			type: 'text',
			example: true,
			default: 'https://www.zeit.de/2026/51/index',
			description:
				'Adresse der Seite der aktuellen Ausgabe (https://… oder Pfad), etwa https://www.zeit.de/2026/51/index.'
		},
		id: {
			type: 'text',
			default: 'volume',
			description: 'Präfix für die ids der beiden Popover; je Leiste auf der Seite eindeutig.',
			internal: true
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [],
	behavior: {
		entries: [
			{
				trigger: 'Klick auf „Ausgabe“ oder „Inhalt“',
				effect:
					'Popover öffnet (popovertarget, Browser) direkt unter der Leiste; aria-expanded am Knopf folgt',
				source: 'paket'
			},
			{
				trigger: 'Klick auf einen Link im offenen Menü',
				effect: 'Menü schließt (etwa beim Sprung zu einem Ressort)',
				source: 'paket'
			},
			{
				trigger: 'Taste Escape oder Klick daneben',
				effect: 'Menü schließt (Browser, popover="auto")',
				source: 'paket',
				keys: ['Escape']
			}
		],
		notHandled: [
			'Das Skript von zeit.de lag nicht vor; Ausgaben und Inhaltsverzeichnis stehen fest im Markup'
		]
	},
	related: ['volume-header', 'volume-overview', 'popover'],
	anatomy: {
		parts: [
			{
				selector: '.z-volume-navbar__content',
				label: 'Leiste',
				text: 'Links die Ausgabe mit kleiner Titelseite, rechts „Inhalt“ (auf dem Handy nur ein Symbol); 6 px, ab 48em 10 px Innenabstand, höchstens 55,75 rem.',
				properties: ['padding-block', 'max-width']
			},
			{
				selector: '.z-volume-navbar__dropdown',
				label: 'Klappmenü',
				text: 'Popover unter der Leiste: auf dem Handy volle Breite, ab 48em 360 px mit Rahmen und Schatten; Ressorts in Tiemann 30 px versal, darunter Kicker und Titel der Artikel.',
				properties: ['width', 'box-shadow', 'padding']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (volume-navbar.css) und gespeicherte Seite der Ausgabe 51/2026, alles vom 2026-11-28'
	}
};
