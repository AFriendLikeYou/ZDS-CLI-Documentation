// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'article',
	title: 'Artikelseite',
	kind: 'page',
	category: 'Artikel',
	status: 'draft',
	keywords: [
		'artikel',
		'artikelseite',
		'text',
		'beitrag',
		'reportage',
		'nachricht',
		'lesetext',
		'story',
		'kommentar',
		'analyse',
		'essay',
		'bericht'
	],
	description:
		'Artikelseite wie auf zeit.de, nach der gespeicherten Seite artikel.html: durchsichtiger Seitenkopf ohne Überschrift über dem Bildkopf, Bildkopf über die ganze Breite mit Kicker, Titel (h1), Einleitung, Autor, Datum und Aktionen; darunter der Text in einer Spalte mit Zwischenüberschriften, mittendrin eine Newsletter-Anmeldung und „Mehr zum Thema“; am Ende Schlagwörter, im Seitenfuß die Brotkrumen.',
	uses: [
		'box',
		'popover',
		'skip-link',
		'footer',
		'article-footer',
		'page',
		'header',
		'button-group',
		'article',
		'article-header',
		'audio-player',
		'bookmark',
		'text-button',
		'icon',
		'newsletter-signup',
		'button',
		'topicbox',
		'article-tags',
		'topic',
		'breadcrumbs'
	],
	build: ({ render, nest }) => {
		const p = (/** @type {number} */ n) => `<p>[Absatz ${n}]</p>`;
		const h2 = (/** @type {number} */ n) => `<h2>[Zwischenüberschrift ${n}]</h2>`;
		const article = nest(
			nest(
				render('article'),
				[
					// Auf Artikelseiten trägt der Titel die h1, nicht das Logo im Seitenkopf.
					render('article-header', {
						layout: 'fullwidth',
						kicker: '[Kicker]',
						title: '[Titel]',
						summary: '[Einleitung]',
						author: '[Autorin]',
						date: '28. November 2026, 13:30 Uhr'
					})
				],
				'Kopf'
			),
			[
				p(1),
				p(2),
				p(3),
				h2(1),
				p(4),
				render('newsletter-signup', { context: 'article' }),
				p(5),
				p(6),
				h2(2),
				p(7),
				render('topicbox', { topic: '[Thema]' }),
				p(8),
				h2(3),
				p(9),
				p(10),
				// Schlagwörter als deutsche Platzhalter; ohne Wert stünde „[tagLinks 1]“ sichtbar auf der Seite.
				render('article-footer', {
					tagLinks: [1, 2, 3, 4, 5]
						.map((n) => `[Schlagwort ${n}]|/thema/schlagwort-${n}`)
						.join('; ')
				})
			]
		);
		const page = nest(render('page', { withFooter: true }), [article]);
		return nest(
			nest(
				page,
				[render('skip-link'), render('header', { logoHeading: false, transparent: true })],
				'Kopf'
			),
			[render('breadcrumbs', { section: '[Ressort]', current: '[Titel]' }), render('footer')],
			'Fuß'
		);
	}
};
