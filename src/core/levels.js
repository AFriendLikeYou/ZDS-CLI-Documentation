// @ts-check
// Ebenen nach Atomic Design (Entscheidung 29.11.2026). Jede Komponente nennt ihre Ebene in
// `level`; hier stehen Name und Regel je Ebene für Doku, Site und Agenten.

/** @typedef {'atom'|'molecule'|'organism'|'layout'|'tool'} Level */

/** @type {{ level: Level, name: string, rule: string }[]} */
export const LEVELS = [
	{
		level: 'atom',
		name: 'Atome',
		rule: 'Kleinste Teile. Ein Atom enthält keine andere Komponente außer einem Icon; ein Test prüft das an jeder Variante.'
	},
	{
		level: 'molecule',
		name: 'Moleküle',
		rule: 'Aus Atomen zusammengesetzt und für genau eine Aufgabe da, etwa ein Suchformular aus Feld und Knopf.'
	},
	{
		level: 'organism',
		name: 'Organismen',
		rule: 'Enthalten Moleküle oder andere Organismen, oder sind ein eigener Seitenbereich wie Kopf, Fuß oder Artikelkopf.'
	},
	{
		level: 'layout',
		name: 'Layout',
		rule: 'Seitengerüst ohne eigene Bedeutung: ordnet an, zeigt selbst nichts. Steht unter Grundlagen › Layout.'
	},
	{
		level: 'tool',
		name: 'Werkzeug',
		rule: 'Hilfsmittel für die Arbeit am System, kein Teil fertiger Seiten.'
	}
];

/**
 * Atome, die es in Figma als eigene Komponente gibt, im Paket aber nur als Teil größerer
 * Komponenten (Entscheidung 29.11.2026, Weg B): Die Klassen bleiben wie auf zeit.de, je
 * Komponente eigene. Hier steht, wo sie vorkommen, damit Doku und Agenten sie als Atom finden.
 * `classes` leer: auf zeit.de vorhanden, im Paket noch nicht umgesetzt.
 * @type {{ id: string, name: string, figma: string, purpose: string, classes: { slug: string, class: string }[], zeitde: string[] }[]}
 */
export const EMBEDDED_ATOMS = [
	{
		id: 'kicker',
		name: 'Spitzmarke',
		figma: 'Spitzmarke (Standard, Z+, Z+ Spiele, Liveblog, Livestream, Verlagsangebot)',
		purpose: 'Thema über dem Titel, kurz und ohne Punkt.',
		classes: [
			{ slug: 'teaser', class: 'z-teaser__kicker' },
			{ slug: 'article-header', class: 'z-article-header__kicker' },
			{ slug: 'image-header', class: 'z-image-header__kicker' },
			{ slug: 'news-teaser', class: 'z-news-teaser__kicker' }
		],
		zeitde: [
			'zon-teaser__kicker',
			'article-heading__kicker',
			'header-image__kicker',
			'headed-meta__kicker'
		]
	},
	{
		id: 'timestamp',
		name: 'Zeitangabe',
		figma: 'Meta / Timestamp (Posted, Last Change)',
		purpose: 'Wann ein Text erschienen oder zuletzt geändert ist, als <time datetime>.',
		classes: [
			{ slug: 'teaser', class: 'z-teaser__datetime' },
			{ slug: 'article-header', class: 'z-article-header__date' }
		],
		zeitde: ['zon-teaser__datetime']
	},
	{
		id: 'avatar',
		name: 'Autorenbild',
		figma: 'Author Avatar, Meta / Author',
		purpose: 'Rundes Bild der Autorin oder des Autors neben dem Namen.',
		// Im Paket noch nicht umgesetzt: Teaser und Artikelkopf zeigen den Namen ohne Bild.
		classes: [],
		zeitde: ['zon-teaser__author-image', 'article-header__author-image']
	},
	{
		id: 'icon-button',
		name: 'Icon-Knopf',
		figma: 'Icon Button, Round Icon (Tiny, Small, Default, Huge)',
		purpose: 'Runder Knopf nur mit Icon; braucht immer einen zugänglichen Namen.',
		classes: [{ slug: 'carousel', class: 'z-carousel__direction-button' }],
		zeitde: ['zon-carousel__direction-button']
	},
	{
		id: 'image',
		name: 'Bild',
		figma: '@image (1:1, 3:2, 16:9, 3:4, 2:3, 9:16, 5:2), Fallback Image',
		purpose: 'Bild in einem festen Format; Formate siehe Grundlagen › Layout (z-variant--…).',
		classes: [
			{ slug: 'teaser', class: 'z-teaser__media' },
			{ slug: 'article-image', class: 'z-article-image__container' },
			{ slug: 'image-header', class: 'z-image-header__media-container' }
		],
		zeitde: ['zon-teaser__media', 'scaled-image', 'variant--mobile-…', 'variant--desktop-…']
	},
	{
		id: 'progress-bar',
		name: 'Fortschrittsbalken',
		figma: 'Base / Progress Bar',
		purpose: 'Wie weit eine Folge gehört ist.',
		classes: [{ slug: 'audio-player', class: 'z-audio-player__progress' }],
		zeitde: ['audio-player__progress']
	}
];
