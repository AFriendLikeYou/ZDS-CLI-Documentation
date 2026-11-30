// @ts-check
// Meldungen zu einem Thema nach zeit.de: Stylesheet centerpage.css (.cp-area-newsticker-wrapper)
// und gespeicherte Themenseite (30.11.2026): <section class="cp-area cp-area--newsticker"> mit
// einem Raster aus .zon-newsteaser. Abweichung des Pakets: Klassen auf .z-news-list*; die
// Meldungen selbst sind News Teaser.

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'news-list',
	name: 'News List',
	category: 'Inhalt',
	level: 'organism',
	root: 'z-news-list',
	extraClasses: ['z-news-list__wrapper'],
	files: { css: 'news-list.css' },
	preview: 'fill',
	template: [
		'<section class="z-news-list{classes}">',
		'\t<div class="z-news-list__wrapper">',
		'\t\t<!-- Inhalt: je Meldung ein News Teaser aus zds render news-teaser, auf zeit.de acht -->',
		'\t</div>',
		'</section>'
	].join('\n'),
	props: {},
	states: { default: { label: 'Ruhe', implemented: true } },
	rules: [
		{
			id: 'news-list/news-teaser',
			fix: 'Je Meldung zds render news-teaser in die Stelle Inhalt setzen.',
			level: 'warn',
			text: 'In der News List stehen nur News Teaser (Spitzmarke, Titel, Zeit), keine Teaser mit Bild.',
			check: ({ byClass, line }) =>
				byClass('z-news-list__wrapper').flatMap((box) =>
					box.childNodes
						.filter(
							(/** @type {any} */ n) => n.nodeType === 1 && !n.classList.contains('z-news-teaser')
						)
						.map((/** @type {any} */ el) => ({
							rule: 'news-list/news-teaser',
							level: /** @type {const} */ ('warn'),
							line: line(el),
							message: `<${el.tagName.toLowerCase()}> in der News List, erwartet ist ein News Teaser.`,
							suggestion: 'Je Meldung zds render news-teaser in die Stelle Inhalt setzen.'
						}))
				)
		}
	],
	related: ['news-teaser', 'grid', 'section'],
	anatomy: {
		parts: [
			{
				selector: '.z-news-list__wrapper',
				label: 'Raster',
				text: 'Handy und Tablet eine Spalte, ab 61,25em zwei; Zeilen 16, Spalten 32 px, unten 24 px; Inhaltsbreite 55,75 rem mit Seitenrand.',
				properties: ['display', 'gap', 'max-width', 'padding', 'margin']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet centerpage.css (.cp-area-newsticker-wrapper) und gespeicherte Themenseite, beides vom 2026-11-30'
	}
};
