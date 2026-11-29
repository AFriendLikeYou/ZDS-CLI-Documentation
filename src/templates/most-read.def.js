// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'most-read',
	title: 'Meistgelesen',
	kind: 'block',
	category: 'Übersicht',
	status: 'draft',
	keywords: [
		'meistgelesen',
		'meistgelesene artikel',
		'beliebt',
		'meistkommentiert',
		'rangliste',
		'ranking',
		'top 3',
		'kpi',
		'bestenliste'
	],
	description:
		'Rangliste wie „Meistgelesene Artikel“, „Beliebt bei Abonnenten“ und „Meistkommentiert“ auf zeit.de: eigener Abschnitt mit Überschrift, Platz 1 mit Bild groß links, Platz 2 und 3 ohne Bild rechts untereinander, jeder mit großer Rangzahl. Auf dem Handy untereinander in der Reihenfolge der Plätze.',
	uses: ['section', 'grid', 'teaser', 'bookmark', 'text-button', 'icon'],
	build: ({ render, nest }) =>
		nest(
			render('section', {
				title: '[Meistgelesene Artikel]',
				headingId: 'most-read',
				titleSize: 'large'
			}),
			[
				nest(
					render('grid', { columns: 'featured' }),
					[1, 2, 3].map((rank) =>
						render('teaser', {
							layout: 'ranked',
							rank: String(rank),
							image: rank === 1,
							kicker: `[Kicker ${rank}]`,
							title: `[Titel auf Platz ${rank}]`,
							summary: `[Anriss ${rank}]`
						})
					)
				)
			]
		)
};
