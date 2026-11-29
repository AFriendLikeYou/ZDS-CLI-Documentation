// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'podcasts',
	title: 'Podcast-Übersicht',
	kind: 'page',
	category: 'Audio',
	status: 'draft',
	keywords: ['podcasts', 'podcast-übersicht', 'audio', 'hören', 'serien', 'folgen', 'mediathek'],
	description:
		'Übersicht aller Podcasts wie auf zeit.de, nach der gespeicherten Seite podcasts.html: Seitenkopf, Bildkopf mit dem Titel „Podcasts“ (h1), ein großes Poster als Aufmacher, ein Karussell mit kleinen Postern zum Abspielen, dann Bereiche je Themenfeld mit Podcast-Serien als Kacheln in zwei Spalten.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'button-group',
		'image-header',
		'teaser',
		'audio-player',
		'bookmark',
		'text-button',
		'icon',
		'button',
		'section',
		'carousel',
		'grid'
	],
	build: ({ render, nest }) => {
		const tiny = (/** @type {number} */ n) =>
			render('teaser', {
				layout: 'posterTiny',
				audio: true,
				titleSize: 'extrasmall',
				kicker: `[Podcast ${n}]`,
				title: `[Titel der Folge ${n} über zwei Zeilen]`
			});
		const series = (/** @type {number} */ n) =>
			render('teaser', {
				layout: 'cell',
				subject: 'podcastSeries',
				titleSize: 'smaller',
				kicker: '[Kicker]',
				title: `[Podcast-Serie ${n}]`,
				frequency: '[Erscheinungsrhythmus]'
			});
		/** Ein Themenfeld: Überschrift, darunter Serien als Kacheln in zwei Spalten. */
		const field = (/** @type {number} */ n) =>
			nest(render('section', { title: `[Themenfeld ${n}]`, headingId: `feld-${n}` }), [
				nest(render('grid', { columns: 'halves' }), [1, 2, 3, 4].map(series))
			]);
		// Auf zeit.de hat die Podcast-Übersicht keine Brotkrumen; der Seitenfuß trägt nur die Fußzeile.
		const page = nest(render('page', { withFooter: true }), [
			render('image-header', { title: 'Podcasts', kicker: '', image: false }),
			// Aufmacher wie .cp-region--lead: direkt in main, ohne Abschnitt.
			render('teaser', {
				layout: 'poster',
				lead: true,
				audio: true,
				podcastCover: true,
				titleSize: 'extralarge',
				kicker: '[Podcast]',
				// So lang wie ein echter Titel: Beim Poster bestimmt der Text die Bildhöhe.
				title: '[Titel der neuesten Folge, lang genug für drei Zeilen auf dem Handy]'
			}),
			nest(render('section', { headed: false, width: 'bleed' }), [
				nest(
					render('carousel', {
						variant: 'poster-tiny',
						label: 'Neue Folgen',
						id: 'neue-folgen'
					}),
					[1, 2, 3, 4, 5].map(tiny)
				)
			]),
			field(1),
			field(2)
		]);
		return nest(
			nest(page, [render('skip-link'), render('header', { logoHeading: false })], 'Kopf'),
			[render('footer')],
			'Fuß'
		);
	}
};
