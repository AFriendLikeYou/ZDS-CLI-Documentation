// @ts-check
// Nach der gespeicherten Autorenseite von zeit.de (30.11.2026): Autorenkopf direkt im Inhalt, dann die
// Bereiche „Meine wichtigsten Artikel“ und „Weitere Artikel“ mit Standard-Teasern, unten Blättern.
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'author',
	title: 'Autorenseite',
	kind: 'page',
	category: 'Übersicht',
	status: 'draft',
	// Eng gehalten: „Autorin“ allein meint meist die Autorenzeile eines Artikels.
	keywords: ['autorenseite', 'autorinnenseite', 'autorenprofil', 'autorinnenprofil', 'autorenkopf'],
	description:
		'Autorenseite wie auf zeit.de: Autorenkopf mit Name (h1), Funktion, Porträt, Schwerpunkten, Biografie, Folgen-Knopf und der Zeile „Kontakt und Plattformen“, dann „Meine wichtigsten Artikel“ und „Weitere Artikel“ als Standard-Teaser untereinander, unten Blättern. Gibt es keine wichtigsten Artikel, entfällt der erste Bereich.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'button-group',
		'author-header',
		'follow-button',
		'topic',
		'section',
		'teaser',
		'bookmark',
		'text-button',
		'pager',
		'icon',
		'button',
		'breadcrumbs'
	],
	build: ({ render, nest }) => {
		const article = (/** @type {number} */ n) =>
			render('teaser', {
				kicker: `[Kicker ${n}]`,
				title: `[Titel ${n}]`,
				summary: `[Anriss ${n}]`,
				author: '[Name]'
			});
		const page = nest(render('page', { withFooter: true }), [
			render('author-header', {
				name: '[Name]',
				role: '[Funktion]',
				bio: '[Biografie]',
				topics: '[Schwerpunkt 1]|/thema/schwerpunkt-1; [Schwerpunkt 2]|/thema/schwerpunkt-2',
				contacts: '[Plattform]|/kontakt'
			}),
			nest(render('section', { title: 'Meine wichtigsten Artikel', headingId: 'wichtigste' }), [
				article(1)
			]),
			nest(
				render('section', { title: 'Weitere Artikel', headingId: 'weitere' }),
				[2, 3, 4].map(article)
			),
			nest(render('section', { headed: false }), [render('pager')])
		]);
		return nest(
			// Die h1 ist der Name im Autorenkopf, deshalb das Logo ohne Überschrift; ohne Themenleiste.
			nest(
				page,
				[render('skip-link'), render('header', { logoHeading: false, topics: false })],
				'Kopf'
			),
			[render('breadcrumbs', { levels: 'two', current: '[Name]' }), render('footer')],
			'Fuß'
		);
	}
};
