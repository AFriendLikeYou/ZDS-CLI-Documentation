// @ts-check
// Nach der gespeicherten Autorenseite von zeit.de (30.11.2026): Autorenkopf direkt im Inhalt, dann die
// Bereiche „Meine wichtigsten Artikel“ und „Weitere Artikel“ mit Standard-Teasern, unten Blättern. Wie live
// ohne Brotkrumen. Der Fragebogen steht auf zeit.de im Profil des Autorenkopfs unter der Biografie; der
// Author Header hat dafür keine Stelle, deshalb folgt er hier direkt auf den Kopf.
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
		'Autorenseite wie auf zeit.de: Autorenkopf mit Name (h1), Funktion, Porträt, Schwerpunkten, Biografie, Folgen-Knopf und den Links zu ihren Plattformen, darunter der Fragebogen (sechs feste Fragen als h3 mit kurzer Antwort, nur beantwortete), dann „Meine wichtigsten Artikel“ und „Weitere Artikel“ als Standard-Teaser untereinander, unten Blättern. Gibt es keine wichtigsten Artikel, entfällt der erste Bereich.',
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
			render('author-header', {
				name: '[Name]',
				role: '[Funktion]',
				bio: '[Biografie]',
				topics: '[Schwerpunkt 1]|/thema/schwerpunkt-1; [Schwerpunkt 2]|/thema/schwerpunkt-2',
				contacts: '[Plattform]|/kontakt'
			}),
			render('author-questions', {
				questions: QUESTIONS.map((q, i) => `${q}|[Antwort ${i + 1}]`).join('; ')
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
			[render('footer')],
			'Fuß'
		);
	}
};
