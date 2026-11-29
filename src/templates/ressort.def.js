// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'ressort',
	title: 'Ressortseite',
	kind: 'page',
	category: 'Übersicht',
	status: 'draft',
	keywords: [
		'ressort',
		'ressortseite',
		'übersichtsseite',
		'startseite',
		'themenseite',
		'rubrik',
		'centerpage',
		'teaser',
		'aufmacher',
		// Ressorts von zeit.de: „Politik: …“ ist eine Ressortseite.
		'politik',
		'gesellschaft',
		'wirtschaft',
		'kultur',
		'wissen',
		'gesundheit',
		'digital',
		'campus',
		'arbeit',
		'entdecken',
		'sport'
	],
	description:
		'Ressortseite wie auf zeit.de, nach der gespeicherten Politik-Seite: Seitenkopf mit Navigation, dessen Logo die Überschrift (h1) trägt, dann der Aufmacher, dann Standard-Teaser direkt untereinander, dann ein Ressort-Bereich mit verlinkter Überschrift und Themen-Links, dann die Rangliste „Meistgelesene Artikel“, unten Blättern. Aufmacher und erster Teaser im Ressort-Bereich sind breit (Bild über die volle Breite). Abschnitte trennt eine Linie.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'button-group',
		'section',
		'grid',
		'teaser',
		'bookmark',
		'text-button',
		'button',
		'icon',
		'pager',
		'breadcrumbs'
	],
	build: ({ render, nest, block }) =>
		nest(
			nest(
				nest(render('page', { withFooter: true }), [
					// Aufmacher und Standard-Teaser bilden einen Bereich, ohne Linie dazwischen.
					nest(render('section', { headed: false }), [
						render('teaser', {
							layout: 'wide',
							titleSize: 'large',
							kicker: '[Kicker]',
							title: '[Aufmacher]',
							summary: '[Anriss]'
						}),
						block('teaser-list')
					]),
					block('ressort-area'),
					block('most-read'),
					nest(render('section', { headed: false }), [render('pager')])
				]),
				// Im Seitenfuß wie auf zeit.de: „Aktuelle Nachrichten / Politik“.
				[render('breadcrumbs', { levels: 'two', current: '[Ressort]' }), render('footer')],
				'Fuß'
			),
			// Wie auf zeit.de: Übersichtsseiten haben keine eigene Seitenüberschrift, das Logo im Seitenkopf
			// ist die h1 und trägt den Seitentitel als Namen.
			[
				render('skip-link'),
				render('header', {
					logoHeading: true,
					logoLabel: '[Ressort] – aktuelle Nachrichten und Reportagen'
				})
			],
			'Kopf'
		)
};
