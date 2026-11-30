// @ts-check
// Nach der gespeicherten Themenseite von zeit.de („Spanien“, 30.11.2026); die Schwerpunktseite ist gleich
// gebaut. Kopf mit Bild, Spitzmarke und Titel, darunter die Einleitung als Liste, dann die Beiträge im
// Wechsel: nach je zwei Standard-Teasern ein breiter. Darunter Blättern, die Ranglisten als Akkordeon
// („Meistgelesen“, „Beliebt bei Abonnenten“, „Meistkommentiert“, „Weitere Themen“, je drei Teaser) und
// die Meldungen zum Thema. Die Einleitung ist aufklappbar („Mehr anzeigen“).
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
		'Themen- oder Schwerpunktseite wie auf zeit.de: Kopf mit Bild im Kinoformat, Spitzmarke und Titel (h1), darunter die Einleitung als aufklappbare Liste von Kernpunkten („Mehr anzeigen“), dann die Beiträge untereinander im Wechsel: nach je zwei Standard-Teasern ein breiter Teaser. Darunter Blättern, vier Ranglisten als Akkordeon mit je drei Teasern und acht Agenturmeldungen.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'button-group',
		'image-header',
		'wrappable',
		'text-block',
		'section',
		'teaser',
		'bookmark',
		'text-button',
		'pager',
		'ranking-accordion',
		'accordion',
		'news-list',
		'news-teaser',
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
			// Ohne Section wie live (.markup direkt im Bereich): Der Text Block bringt seinen Seitenrand selbst
			// mit, in einer Section stünde er auf dem Handy doppelt eingerückt (296 statt 328 px bei 360 px).
			// Aufklappbar wie live: Text Block außen, der Wrappable darin um die Textfläche.
			render('text-block', {
				content: 'list',
				align: 'left',
				text: '',
				collapsible: true,
				collapsibleId: 'topic-intro',
				// So lang wie live (zwei bis vier Zeilen je Punkt), sonst zeigt die Vorlage eine schmale Spalte.
				items: [1, 2, 3, 4]
					.map(
						(n) =>
							`[Kernpunkt ${n}: ein bis zwei Sätze mit dem, was man zum Thema wissen muss, das Wichtigste fett]`
					)
					.join('; ')
			}),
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
			nest(render('section', { headed: false }), [render('pager')]),
			// Eigener Bereich ohne Section wie .cp-region--kpi-accordion; der erste Abschnitt ist offen.
			[1, 2, 3, 4].reduce(
				(html, n) =>
					nest(
						html,
						[1, 2, 3].map((rank) =>
							render('teaser', {
								layout: 'ranked',
								rank: String(rank),
								image: rank === 1,
								kicker: `[Kicker ${n}.${rank}]`,
								title: `[Titel auf Platz ${rank}]`,
								summary: `[Anriss ${n}.${rank}]`
							})
						),
						`Rangliste${n}`
					),
				render('ranking-accordion')
			),
			nest(
				render('news-list'),
				[1, 2, 3, 4, 5, 6, 7, 8].map((n) =>
					render('news-teaser', {
						kicker: `[Spitzmarke ${n}]`,
						title: `[Meldung ${n}]`,
						time: '[vor 3 Stunden]'
					})
				)
			)
		]);
		return nest(
			// Die h1 ist der Titel im Kopf mit Bild, deshalb das Logo ohne Überschrift; ohne Themenleiste.
			nest(
				page,
				[render('skip-link'), render('header', { logoHeading: false, withTopics: false })],
				'Kopf'
			),
			[render('breadcrumbs', { levels: 'two', current: '[Thema]' }), render('footer')],
			'Fuß'
		);
	}
};
