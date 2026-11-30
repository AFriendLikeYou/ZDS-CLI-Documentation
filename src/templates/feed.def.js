// @ts-check
// Nach der gespeicherten Seite „Meine ZEIT: Gefolgte Inhalte“ von zeit.de (30.11.2026), dem Strom aus dem,
// dem man folgt (nicht „Folgen verwalten“, das ist die Vorlage following). Je Art zwei Bereiche: erst ein
// Karussell mit dem Neuen („Neue Artikel von Autorinnen und Autoren …“), dann, wem man folgt, als Raster
// mit verlinkter Überschrift und „Inhalte verwalten“ darunter. Reihenfolge wie live: Autoren, Podcasts,
// Serien und Kolumnen. Ohne Brotkrumen (wie live); Abweichung: Titel im Page Header statt h1 im Logo.
// Unter jeder Bereichsüberschrift wie live eine Unterzeile („von Autorinnen und Autoren denen Sie folgen“,
// section withSubtitle). Nicht übernommen: das Karussell „Neue Episoden“ (live leer, es entfernt sich per
// Skript selbst).
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'feed',
	title: 'Gefolgte Inhalte',
	kind: 'page',
	category: 'Übersicht',
	status: 'draft',
	// Eng gehalten: „folgen“ und „Meine ZEIT“ meinen meist „Folgen verwalten“ (Vorlage following).
	keywords: ['feed', 'mein feed', 'neues von gefolgten', 'neue artikel gefolgter autoren'],
	description:
		'Seite „Meine ZEIT: Gefolgte Inhalte“ wie auf zeit.de, das Neue aus dem, dem jemand folgt: je Art ein Karussell mit Poster-Teasern („Neue Artikel“ von gefolgten Autorinnen und Autoren, aus gefolgten Serien und Kolumnen) und darunter, wem man folgt, als Raster in zwei Spalten mit verlinkter Überschrift und „Inhalte verwalten“: Autoren als Cells mit rundem Bild und Funktion, Hörformate als Kacheln, Serien als Cells. Titel im Page Header.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'page-header',
		'button-group',
		'section',
		'carousel',
		'teaser',
		'audio-player',
		'bookmark',
		'grid',
		'text-button',
		'icon',
		'button'
	],
	build: ({ render, nest }) => {
		/** Karussell mit dem Neuen: Überschrift in Inhaltsbreite, Poster über die ganze Seite. */
		const news = (
			/** @type {number} */ n,
			/** @type {string} */ title,
			/** @type {string} */ subtitle,
			/** @type {string} */ id
		) =>
			nest(
				render('section', { title, withSubtitle: true, subtitle, headingId: id, width: 'bleed' }),
				[
					nest(
						render('carousel', { label: title, id: `karussell-${id}` }),
						[1, 2, 3, 4, 5].map((s) =>
							render('teaser', {
								layout: 'poster',
								readAloud: true,
								kicker: `[Kicker ${n}.${s}]`,
								// Beim Poster bestimmt der Text die Bildhöhe: so lang wie echte Titel.
								title: `[Titel ${n}.${s} über zwei Zeilen]`
							})
						)
					)
				]
			);
		// Wie live (.headed-readmore a): großer, fetter Text Button mit Pfeil unter dem Raster.
		const manage = () =>
			render('text-button', {
				element: 'link',
				href: '/gefolgte-inhalte/verwalten',
				label: 'Inhalte verwalten',
				size: 'large',
				weight: 'bold',
				arrow: true
			});
		/** Wem man folgt: verlinkte Überschrift, Raster in zwei Spalten, „Inhalte verwalten“. */
		const followed = (
			/** @type {string} */ title,
			/** @type {string} */ subtitle,
			/** @type {string} */ id,
			/** @type {string[]} */ items
		) =>
			nest(
				render('section', {
					title,
					withSubtitle: true,
					subtitle,
					headingId: id,
					linked: true,
					href: '/gefolgte-inhalte/verwalten'
				}),
				// Live .headed-grid: ab 48em zwei Spalten. Ein einzelner Eintrag steht ohne Raster.
				[items.length > 1 ? nest(render('grid', { columns: 'halves' }), items) : items[0], manage()]
			);
		const author = (/** @type {number} */ n) =>
			render('teaser', {
				layout: 'cell',
				subject: 'author',
				titleSize: 'smaller',
				title: `[Name ${n}]`,
				summary: `[Funktion ${n}]`
			});
		// Podcasts live als Kacheln mit Cover, Kicker, Titel und Anriss, ohne Datum und Kommentare.
		const podcast = (/** @type {number} */ n) =>
			render('teaser', {
				layout: 'tile',
				subject: 'podcastSeries',
				titleSize: 'smaller',
				kicker: `[Kicker ${n}]`,
				title: `[Podcast ${n}]`,
				summary: `[Anriss ${n}]`,
				author: '',
				withDate: false,
				comments: false,
				bookmark: false
			});
		const series = (/** @type {number} */ n) =>
			render('teaser', {
				layout: 'cell',
				titleSize: 'smaller',
				kicker: `[Kicker ${n}]`,
				title: `[Serie ${n}]`,
				summary: ''
			});
		const page = nest(render('page', { withFooter: true }), [
			// Live trägt das Logo die h1 und die Seite beginnt direkt mit dem Karussell. Das Paket verlangt einen
			// sichtbaren Titel (layout/no-visible-h1) mit Abstand zum Kopf, deshalb wie bei following der Page Header.
			render('page-header', { title: 'Gefolgte Inhalte' }),
			news(
				1,
				'Neue Artikel',
				'von Autorinnen und Autoren denen Sie folgen',
				'neue-artikel-autoren'
			),
			followed(
				'Ihre Lieblingsautoren',
				'Autorinnen und Autoren denen Sie folgen',
				'lieblingsautoren',
				[author(1)]
			),
			followed('Ihre Lieblingspodcasts', 'Podcasts denen Sie folgen', 'lieblingspodcasts', [
				// Live steht vorn eine Kachel ohne Bild, die erklärt, was Folgen bringt.
				render('teaser', {
					layout: 'tile',
					image: false,
					titleSize: 'smaller',
					kicker: 'Keine Episode verpassen',
					title: 'Podcasts folgen',
					summary: '[Hinweis, was Folgen bringt]',
					author: '',
					withDate: false,
					comments: false,
					bookmark: false
				}),
				...[1, 2, 3].map(podcast)
			]),
			news(2, 'Neue Artikel', 'aus Serien und Kolumnen denen Sie folgen', 'neue-artikel-serien'),
			followed('Ihre Lieblingsserien', 'Serien und Kolumnen denen Sie folgen', 'lieblingsserien', [
				series(1)
			])
		]);
		return nest(
			nest(
				page,
				[
					render('skip-link'),
					// Wie live angemeldet, die Themenleiste mit den Links von Meine ZEIT; die h1 im Page Header.
					render('header', {
						logoHeading: false,
						signedIn: true,
						promoText: '[Text zum Abonnement]',
						topicLinks:
							'Gefolgte Inhalte|https://www.zeit.de/gefolgte-inhalte/index; Verwalten|https://www.zeit.de/gefolgte-inhalte/verwalten; Merkliste|https://www.zeit.de/konto/listen/merkliste; Aktuelle Themen|https://www.zeit.de/thema/index'
					})
				],
				'Kopf'
			),
			[render('footer')],
			'Fuß'
		);
	}
};
