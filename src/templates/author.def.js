// @ts-check
// Nach der gespeicherten Autorenseite von zeit.de (30.11.2026): Autorenkopf direkt im Inhalt, dann die
// Bereiche „Meine wichtigsten Artikel“ und „Weitere Artikel“ mit Standard-Teasern, unten Blättern. Wie live
// ohne Brotkrumen. Der Fragebogen steht wie auf zeit.de im Profil des Autorenkopfs unter der Biografie
// (Stelle „Fragebogen“). Die Bereichstitel sind live h4.author__subheadline: immer 20 px (titleSize small).
// Die festen Fragen des Fragebogens auf zeit.de, in dieser Reihenfolge.
const QUESTIONS = [
	'Das treibt mich an',
	'Da komme ich her',
	'Dieses Ereignis hat mich journalistisch geprägt',
	'Diesem Thema widme ich die meiste Zeit',
	'Das mache ich jenseits von meiner Arbeit',
	'Mit diesem Menschen hatte ich als Journalist einen unvergesslichen Moment'
];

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
		'Autorenseite wie auf zeit.de: Autorenkopf mit Name (h1), Funktion, Porträt, Schwerpunkten, Biografie mit dem Fragebogen darunter (sechs feste Fragen als h3 mit kurzer Antwort, nur beantwortete), Folgen-Knopf und den Links zu ihren Plattformen, dann „Meine wichtigsten Artikel“ und „Weitere Artikel“ (Titel 20 px) als Standard-Teaser untereinander, unten Blättern. Gibt es keine wichtigsten Artikel, entfällt der erste Bereich.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'button-group',
		'author-header',
		'author-questions',
		'follow-button',
		'topic',
		'section',
		'teaser',
		'bookmark',
		'text-button',
		'pager',
		'icon',
		'button'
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
			nest(
				render('author-header', {
					name: '[Name]',
					role: '[Funktion]',
					bio: '[Biografie]',
					topics: '[Schwerpunkt 1]|/thema/schwerpunkt-1; [Schwerpunkt 2]|/thema/schwerpunkt-2',
					contacts: '[Plattform]|/kontakt',
					withQuestions: true
				}),
				[
					render('author-questions', {
						questions: QUESTIONS.map((q, i) => `${q}|[Antwort ${i + 1}]`).join('; ')
					})
				],
				'Fragebogen'
			),
			nest(
				render('section', {
					title: 'Meine wichtigsten Artikel',
					headingId: 'wichtigste',
					titleSize: 'small'
				}),
				[article(1)]
			),
			nest(
				render('section', { title: 'Weitere Artikel', headingId: 'weitere', titleSize: 'small' }),
				[2, 3, 4].map(article)
			),
			nest(render('section', { headed: false }), [render('pager')])
		]);
		return nest(
			// Die h1 ist der Name im Autorenkopf, deshalb das Logo ohne Überschrift; ohne Themenleiste.
			nest(
				page,
				[render('skip-link'), render('header', { logoHeading: false, withTopics: false })],
				'Kopf'
			),
			[render('footer')],
			'Fuß'
		);
	}
};
