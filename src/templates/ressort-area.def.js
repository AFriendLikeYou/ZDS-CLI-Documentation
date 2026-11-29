// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'ressort-area',
	title: 'Ressort-Bereich',
	kind: 'block',
	category: 'Übersicht',
	status: 'draft',
	keywords: [
		'ressort',
		'bereich',
		'rubrik',
		'politik',
		'wirtschaft',
		'kultur',
		'sport',
		'themenbereich',
		'headed'
	],
	description:
		'Bereich wie auf den Übersichtsseiten von zeit.de: Überschrift als Link zur Ressortseite mit Pfeil, darunter zwei bis drei Themen-Links, dann genau ein breiter Teaser (Bild über die volle Breite) und zwei bis drei weitere Teaser direkt untereinander (ohne Stapel, den Abstand bringt jeder Teaser mit). Die Zahl der Teaser ergibt sich aus dem Aufbau.',
	uses: ['section', 'teaser', 'text-button', 'bookmark', 'icon'],
	build: ({ render, nest }) =>
		nest(
			nest(
				render('section', {
					title: '[Ressort]',
					headingId: 'ressort',
					linked: true,
					href: 'https://www.zeit.de/politik/index',
					withTopics: true
				}),
				[1, 2, 3].map(
					(n) =>
						`<li>${render('text-button', { element: 'link', size: 'slim', label: `[Thema ${n}]`, href: `https://www.zeit.de/thema/thema-${n}` })}</li>`
				),
				'Themen'
			),
			[
				render('teaser', {
					layout: 'wide',
					titleSize: 'large',
					kicker: '[Kicker]',
					title: '[Titel des wichtigsten Artikels]',
					summary: '[Anriss]'
				}),
				render('teaser', { kicker: '[Kicker]', title: '[Titel 2]', summary: '[Anriss 2]' }),
				render('teaser', { kicker: '[Kicker]', title: '[Titel 3]', summary: '[Anriss 3]' })
			]
		)
};
