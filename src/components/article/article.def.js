// @ts-check
// Artikel nach zeit.de (content.css: .article--padded, .article__item, .paragraph, .list,
// .article__subheading): Textspalte 41,25rem ab 48em, breitere Elemente in Inhaltsbreite oder
// Seitenrahmen, Fließtext in der Serifenschrift. Klassen umbenannt in .z-article.

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'article',
	name: 'Article',
	category: 'Layout',
	level: 'layout',
	root: 'z-article',
	extraClasses: [
		'z-article__body',
		'z-article__item--wide',
		'z-article__item--large',
		'z-article__item--rimless'
	],
	files: { css: 'article.css' },
	preview: 'fill',
	template: [
		'<article class="z-article">',
		'\t<!-- Kopf: Artikelkopf mit Kicker, Titel, Einleitung, Autor und Datum -->',
		'\t<div class="z-article__body">',
		'\t\t<!-- Inhalt: Absätze (p), Zwischenüberschriften (h2) und Listen (ul, ol) direkt hier hinein, dazu Bausteine aus zds render; breiter mit der Klasse z-article__item--wide, --large oder --rimless -->',
		'\t</div>',
		'</article>'
	].join('\n'),
	props: {},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'article/wrapped-text',
			level: 'warn',
			text: 'Absätze, Zwischenüberschriften und Listen stehen direkt im Artikeltext, nicht in einem Stack oder einer eigenen Hülle: Nur dort bekommen sie Schrift, Spalte und Abstände.',
			fix: 'Die Hülle weglassen und p, h2, ul und ol direkt in .z-article__body setzen.',
			check: ({ byClass, line }) =>
				byClass('z-article__body').flatMap((body) =>
					body
						.querySelectorAll('p, h2, ul, ol')
						.filter(
							(el) => el.parentNode !== body && !el.closest('[class*="z-"]:not(.z-article__body)')
						)
						.slice(0, 1)
						.map((el) => ({
							rule: 'article/wrapped-text',
							level: /** @type {const} */ ('warn'),
							line: line(el),
							message: `<${el.tagName.toLowerCase()}> steckt in einer eigenen Hülle im Artikeltext und bekommt keine Textstile.`,
							suggestion: 'Direkt in .z-article__body setzen, ohne div oder Stack drumherum.'
						}))
				)
		}
	],
	related: ['page', 'section'],
	provenance: {
		source:
			'zeit.de-Stylesheet content.css (.article--padded, .article__item mit --wide/--large/--rimless, .paragraph, .list, .article__subheading), lokale Kopie vom 2026-11-28 nach der gespeicherten Seite artikel.html; Klassen umbenannt in .z-article'
	}
};
