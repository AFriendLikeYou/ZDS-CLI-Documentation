// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'teaser-list',
	title: 'Teaser untereinander',
	kind: 'block',
	category: 'Liste',
	status: 'draft',
	keywords: [
		'teaser',
		'artikel',
		'beiträge',
		'artikelliste',
		'neueste artikel',
		'übersicht',
		'standard'
	],
	description:
		'Artikel-Teaser direkt untereinander, wie die Standardbereiche auf zeit.de: jeder Teaser mit Bild links und Text rechts (auf dem Handy untereinander), den Abstand bringt jeder Teaser selbst mit. Kein Raster und kein Stapel drumherum, sonst verdoppelt sich der Abstand.',
	uses: ['teaser', 'bookmark', 'text-button', 'icon'],
	build: ({ render }) =>
		[1, 2, 3]
			.map((n) =>
				render('teaser', {
					kicker: `[Kicker ${n}]`,
					title: `[Titel ${n}]`,
					summary: `[Anriss ${n}]`
				})
			)
			.join('\n')
};
