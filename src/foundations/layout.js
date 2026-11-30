// @ts-check
// Layout-Grundwerte als Daten für Doku und Agenten. Alle Werte aus den CSS-Dateien von zeit.de
// (lokale Kopie vom 27./28.11.2026); `source` nennt die Stelle. Die CSS-Seite dazu ist layout.css.

/** Breakpoints mit den Namen, die zeit.de in base.css setzt (body::before { content: "…" }). */
export const BREAKPOINTS = [
	{
		name: 'mobile',
		min: 0,
		query: null,
		rules: null,
		changes: 'Seitenrand 16 px, Bildformate „mobile“'
	},
	{
		name: 'phablet',
		min: 520,
		query: '(min-width: 32.5em)',
		rules: 21,
		changes: 'Einbettungen, WM-Ticker, Wochenende-Poster, Navigation, Volume Navbar'
	},
	{
		name: 'tablet',
		min: 768,
		query: '(min-width: 48em)',
		rules: 141,
		changes:
			'Seitenrand 32 px, Abstände xxs, xxl und teaser größer, Bildformate „desktop“, Artikelspalte 660 px'
	},
	{
		name: 'desktop',
		min: 980,
		query: '(min-width: 61.25em)',
		rules: 44,
		changes: 'Navigation, Artikel, Infografik, Shorts-Karussell, Sticky Header, Karussell'
	}
];

/** Breiten ineinander, von außen nach innen. */
export const WIDTHS = [
	{
		name: 'Seite',
		figma: 'Site Max Width',
		token: '--z-ds-page-width',
		value: '62.5rem',
		px: 1000,
		source: 'base.css: .page__content { max-width: 62.5rem }'
	},
	{
		name: 'Inhalt',
		figma: 'Teaser Width',
		token: '--z-ds-content-width',
		value: '55.75rem',
		px: 892,
		source: 'custom-properties.css: --z-ds-content-width'
	},
	{
		name: 'Teasertext',
		figma: 'Text Max Width',
		token: '--z-ds-text-width',
		value: '46.25rem',
		px: 740,
		source:
			'centerpage.css: .zon-teaser__container, newslettersignup.css (8 Regeln, kein Token auf zeit.de)'
	},
	{
		name: 'Artikelspalte',
		figma: 'Article Text Width',
		token: '--z-ds-article-width',
		value: '41.25rem',
		px: 660,
		from: 768,
		source:
			'content.css ab 48em: .article__item, .x-content-column, .figure__caption (18 Regeln, kein Token auf zeit.de)'
	}
];

/** Seitenrand links und rechts. */
export const GAP = {
	token: '--z-gap',
	mobile: 16,
	tablet: 32,
	source: 'custom-properties.css: --z-gap 1rem, ab 48em 2rem'
};

/** Bildformate aus base.css (src/foundations/variants.css). */
export const FORMATS = [
	['panorama', 7, 2],
	['cinema', 5, 2],
	['wide', 16, 9],
	['super', 3, 2],
	['standard', 4, 3],
	['square', 1, 1],
	['tile', 4, 5],
	['portrait', 3, 4],
	['narrow', 2, 3]
].map(([name, w, h]) => ({
	name,
	ratio: `${w}/${h}`,
	mobile: `z-variant--mobile-${name}`,
	desktop: `z-variant--desktop-${name}`
}));
