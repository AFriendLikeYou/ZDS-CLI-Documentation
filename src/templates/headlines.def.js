// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'headlines',
	title: 'Schlagzeilen',
	kind: 'page',
	category: 'Übersicht',
	status: 'draft',
	keywords: [
		'schlagzeilen',
		'newsticker',
		'nachrichten',
		'meldungen',
		'ticker',
		'news',
		'agenturmeldungen',
		'alle schlagzeilen'
	],
	description:
		'Schlagzeilen-Seite wie auf zeit.de, nach der gespeicherten Seite schlagzeilen.html: Seitenkopf, großer zentrierter Titel (h1) mit zwei Ansichten darunter („Alle Schlagzeilen“ / „Die wichtigsten Nachrichten“), dann Meldungen untereinander, je Kicker, Titel, Uhrzeit und Quelle, ohne Bild; im Seitenfuß die Brotkrumen.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'button-group',
		'page-header',
		'teaser',
		'icon',
		'button',
		'breadcrumbs'
	],
	build: ({ render, nest }) => {
		const news = (/** @type {number} */ n, /** @type {string} */ source) =>
			render('teaser', {
				layout: 'news',
				titleSize: 'small',
				kicker: `[Kicker ${n}]`,
				title: `[Schlagzeile ${n}]`,
				source
			});
		const head = nest(
			render('page-header', {
				title: 'Alle Schlagzeilen',
				titleSize: 'large',
				withNavigation: true
			}),
			[render('button-group', { element: 'link', label: 'Ansicht der Schlagzeilen' })],
			'Navigation'
		);
		// Quellen: „DIE ZEIT“ ist die feste Angabe eigener Meldungen, Agenturen stehen als Platzhalter (live
		// etwa dpa mit Landesdienst).
		// Die Meldungen stehen wie auf zeit.de direkt untereinander, ohne Abschnitt: Jede bringt ihren
		// Rand und ihre Breite (640 px, mittig) selbst mit.
		const page = nest(render('page', { withFooter: true }), [
			head,
			news(1, 'DIE ZEIT'),
			news(2, '[Agentur 1]'),
			news(3, 'DIE ZEIT'),
			news(4, '[Agentur 2]'),
			news(5, '[Agentur 3]'),
			news(6, '[Agentur 4]')
		]);
		return nest(
			nest(page, [render('skip-link'), render('header', { logoHeading: false })], 'Kopf'),
			[
				render('breadcrumbs', { levels: 'two', current: 'Aktuelle Schlagzeilen und Newsticker' }),
				render('footer')
			],
			'Fuß'
		);
	}
};
