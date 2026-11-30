// @ts-check
// Nach der gespeicherten Seite „Meine ZEIT: Gefolgte Inhalte verwalten“ von zeit.de (30.11.2026): erst
// das, dem man folgt, je Art ein Bereich mit Folgen-Zeilen, dann Vorschläge: „Bekannte Autorinnen und
// Autoren“ und „Beliebte Podcasts“ mit verlinkter Überschrift und einem Link zur ganzen Liste, „Beliebte
// Serien und Kolumnen“ ohne beides. Wie live ohne Brotkrumen.
// Abweichung: Auf zeit.de trägt das Logo die h1, hier steht ein sichtbarer Titel im Page Header.
// Nicht übernommen: die Podcast-Kacheln mit Folgenliste („Ihre Lieblingspodcasts“, eigene Kacheln der
// Merkliste-Anwendung) und das Aufklappen langer Listen („Alle anzeigen“).
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'following',
	title: 'Folgen verwalten',
	kind: 'page',
	category: 'Einstellungen',
	status: 'draft',
	keywords: [
		'folgen verwalten',
		'gefolgte inhalte',
		'gefolgte inhalte verwalten',
		'lieblingsautoren',
		'meine zeit'
	],
	description:
		'Übersicht dessen, dem jemand folgt, wie „Meine ZEIT: Gefolgte Inhalte verwalten“ auf zeit.de: je Art ein Bereich („Ihre Lieblingsautoren“, „Ihre Lieblingsserien und -kolumnen“) mit einer Zeile je Eintrag aus Bild, Name und Folgen-Knopf, darunter Vorschläge: „Bekannte Autorinnen und Autoren“ und „Beliebte Podcasts“ mit verlinkter Überschrift und einem Link zur ganzen Liste, „Beliebte Serien und Kolumnen“ als schlichter Bereich.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'button-group',
		'page-header',
		'section',
		'teaser',
		'follow-button',
		'text-button',
		'icon',
		'button'
	],
	build: ({ render, nest }) => {
		// Folgen-Zeilen zeigen nur Bild, Name und Knopf. Kicker, Anriss, Autorin, Datum und Kommentare
		// bleiben leer, damit der Bauplan keine Platzhalter für Unsichtbares trägt.
		const row = (/** @type {string} */ subject, /** @type {string} */ title, following = false) =>
			render('teaser', {
				layout: 'cellFollow',
				subject,
				title,
				following,
				kicker: '',
				summary: '',
				author: '',
				date: '',
				comments: false
			});
		// Wie live (.headed-readmore a): großer, fetter Text Button mit Pfeil unter der Liste.
		const more = (/** @type {string} */ label) =>
			render('text-button', { element: 'link', label, size: 'large', weight: 'bold', arrow: true });
		const page = nest(render('page', { withFooter: true }), [
			// zeit.de zeigt hier keinen sichtbaren Titel (die h1 steckt im Logo). Das Paket verlangt eine
			// sichtbare h1 und einen Kopf vor dem ersten Abschnitt, deshalb der Page Header.
			render('page-header', { title: 'Gefolgte Inhalte verwalten' }),
			nest(render('section', { title: 'Ihre Lieblingsautoren', headingId: 'autoren' }), [
				row('author', '[Name 1]', true),
				row('author', '[Name 2]', true)
			]),
			nest(
				render('section', { title: 'Ihre Lieblingsserien und -kolumnen', headingId: 'serien' }),
				[row('article', '[Serie 1]', true)]
			),
			nest(
				render('section', {
					title: 'Bekannte Autorinnen und Autoren',
					headingId: 'bekannte-autoren',
					linked: true
				}),
				[
					...[3, 4, 5, 6, 7].map((n) => row('author', `[Name ${n}]`)),
					more('Alle Autorinnen und Autoren')
				]
			),
			nest(
				render('section', {
					title: 'Beliebte Podcasts',
					headingId: 'beliebte-podcasts',
					linked: true
				}),
				[...[1, 2, 3, 4].map((n) => row('podcastSeries', `[Podcast ${n}]`)), more('Alle Podcasts')]
			),
			nest(
				render('section', {
					title: 'Beliebte Serien und Kolumnen',
					headingId: 'beliebte-serien'
				}),
				[2, 3, 4, 5, 6].map((n) => row('article', `[Serie ${n}]`))
			)
		]);
		return nest(
			nest(
				page,
				[
					render('skip-link'),
					render('header', {
						logoHeading: false,
						withTopics: false,
						signedIn: true,
						promoText: '[Text zum Abonnement]'
					})
				],
				'Kopf'
			),
			[render('footer')],
			'Fuß'
		);
	}
};
