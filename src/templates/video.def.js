// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'video',
	title: 'Video-Übersicht',
	kind: 'page',
	category: 'Übersicht',
	status: 'draft',
	keywords: [
		'video',
		'videos',
		'videoseite',
		'mediathek',
		'videoformate',
		'formate',
		'serien',
		'poster'
	],
	description:
		'Video-Seite wie auf zeit.de, nach der gespeicherten Seite video-seite.html: Seitenkopf, dessen Logo die Überschrift (h1) trägt, ein breiter Aufmacher, dann Bereiche untereinander, je mit Überschrift in Inhaltsbreite und einem Karussell aus Poster-Teasern über die ganze Seitenbreite; im Seitenfuß die Brotkrumen.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'button-group',
		'section',
		'teaser',
		'bookmark',
		'text-button',
		'icon',
		'carousel',
		'button',
		'breadcrumbs'
	],
	build: ({ render, nest }) => {
		/** Ein Bereich mit Karussell: Überschrift in Inhaltsbreite, Folien über die ganze Seite. */
		const row = (/** @type {number} */ n) =>
			nest(
				render('section', {
					title: `[Reihe ${n}]`,
					headingId: `reihe-${n}`,
					width: 'bleed'
				}),
				[
					nest(
						render('carousel', { label: `[Reihe ${n}]`, id: `karussell-${n}` }),
						[1, 2, 3, 4, 5].map((s) =>
							render('teaser', {
								layout: 'poster',
								video: true,
								kicker: `[Kicker ${n}.${s}]`,
								// Platzhalter so lang wie echte Titel (zwei Zeilen): Beim Poster bestimmt der Text die Bildhöhe.
								title: `[Titel von Video ${n}.${s} über zwei Zeilen]`
							})
						)
					)
				]
			);
		const page = nest(render('page', { withFooter: true }), [
			// Aufmacher wie auf zeit.de (.cp-region--lead): direkt in main, breit, mittig, Bild bis zum
			// Seitenrahmen, mit Video-Plakette. Danach keine Linie.
			render('teaser', {
				layout: 'wide',
				lead: true,
				centered: true,
				video: true,
				titleSize: 'extraLarge',
				kicker: '[Kicker]',
				title: '[Aufmacher]',
				summary: '[Anriss]'
			}),
			row(1),
			row(2),
			row(3)
		]);
		return nest(
			nest(
				page,
				[
					render('skip-link'),
					render('header', { logoHeading: true, logoLabel: 'Videos – ZEIT ONLINE' })
				],
				'Kopf'
			),
			[render('breadcrumbs', { levels: 'two', current: 'Video' }), render('footer')],
			'Fuß'
		);
	}
};
