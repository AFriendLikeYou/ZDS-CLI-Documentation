// @ts-check
// Nach der gespeicherten Themenseite von zeit.de („Spanien“, 30.11.2026); die Schwerpunktseite ist gleich
// gebaut. Kopf mit Bild, Spitzmarke und Titel, darunter die Einleitung als Liste, dann die Beiträge im
// Wechsel: nach je zwei Standard-Teasern ein breiter. Unten Blättern.
// Nicht übernommen: das Aufklappen der Einleitung („Mehr anzeigen“, Baustein fehlt) und der Bereich
// „Meistgelesen / Beliebt bei Abonnenten / Meistkommentiert“ als Akkordeon mit je drei Teasern und die
// Meldungen zum Thema darunter (im Rezept topic-page als wählbare Stelle beschrieben).
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'topic',
	title: 'Themenseite',
	kind: 'page',
	category: 'Übersicht',
	status: 'draft',
	// „Thema“ allein nennt fast jede Idee; die Ressortseite bleibt für „Themenseite mit Aufmacher“ zuständig.
	keywords: ['thema', 'themenseite', 'schwerpunkt', 'schwerpunktseite', 'dossier'],
	description:
		'Themen- oder Schwerpunktseite wie auf zeit.de: Kopf mit Bild im Kinoformat, Spitzmarke und Titel (h1), darunter die Einleitung als kurze Liste von Kernpunkten, dann die Beiträge untereinander im Wechsel: nach je zwei Standard-Teasern ein breiter Teaser. Unten Blättern.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'button-group',
		'image-header',
		'text-block',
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
		const article = (/** @type {number} */ n, wide = false) =>
			render('teaser', {
				...(wide ? { layout: 'wide', titleSize: 'large' } : {}),
				kicker: `[Kicker ${n}]`,
				title: `[Titel ${n}]`,
				summary: `[Anriss ${n}]`,
				author: '[Autorin]'
			});
		const page = nest(render('page', { withFooter: true }), [
			render('image-header', { kicker: '[Thema]', title: '[Titel der Seite]' }),
			nest(render('section', { headed: false }), [
				render('text-block', {
					content: 'list',
					align: 'left',
					text: '',
					items: '[Kernpunkt 1]; [Kernpunkt 2]; [Kernpunkt 3]'
				})
			]),
			// Rhythmus wie auf zeit.de: zwei Standard, ein breiter, zwei Standard, ein breiter …
			nest(render('section', { headed: false }), [
				article(1),
				article(2),
				article(3, true),
				article(4),
				article(5),
				article(6, true),
				article(7),
				article(8)
			]),
			nest(render('section', { headed: false }), [render('pager')])
		]);
		return nest(
			// Die h1 ist der Titel im Kopf mit Bild, deshalb das Logo ohne Überschrift; ohne Themenleiste.
			nest(
				page,
				[render('skip-link'), render('header', { logoHeading: false, topics: false })],
				'Kopf'
			),
			[render('breadcrumbs', { levels: 'two', current: '[Thema]' }), render('footer')],
			'Fuß'
		);
	}
};
