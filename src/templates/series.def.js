// @ts-check
// Nach der gespeicherten Serienseite von zeit.de (30.11.2026): Kopf mit Titel und Folgen-Knopf, darunter
// die Beiträge als Standard-Teaser ohne Zwischenüberschriften.
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'series',
	title: 'Serienseite',
	kind: 'page',
	category: 'Übersicht',
	status: 'draft',
	// „Serie“ allein meint oft eine Podcast-Serie (Vorlage podcast-series).
	keywords: ['serienseite', 'artikelserie', 'kolumne', 'kolumnenseite'],
	description:
		'Serienseite wie auf zeit.de: Centerpage Header mit dem Namen der Serie als h1 und dem Knopf „Serie folgen“, darunter die Beiträge der Serie als Standard-Teaser direkt untereinander, ohne Zwischenüberschriften, neueste zuerst. Ab einer zweiten Seite kommt Blättern ans Ende.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'button-group',
		'centerpage-header',
		'follow-button',
		'section',
		'teaser',
		'bookmark',
		'text-button',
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
				author: '[Autorin]'
			});
		const page = nest(render('page', { withFooter: true }), [
			render('centerpage-header', { title: 'Serie: [Name der Serie]' }),
			nest(render('section', { headed: false }), [1, 2, 3, 4, 5].map(article))
		]);
		return nest(
			// Die h1 ist der Titel im Kopf, deshalb das Logo ohne Überschrift; ohne Themenleiste.
			nest(
				page,
				[render('skip-link'), render('header', { logoHeading: false, topics: false })],
				'Kopf'
			),
			[render('breadcrumbs', { levels: 'two', current: '[Name der Serie]' }), render('footer')],
			'Fuß'
		);
	}
};
