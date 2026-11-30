// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'search',
	title: 'Suche',
	kind: 'page',
	category: 'Übersicht',
	status: 'draft',
	keywords: [
		'suche',
		'suchergebnisse',
		'treffer',
		'trefferliste',
		'suchseite',
		'archivsuche',
		'volltextsuche'
	],
	description:
		'Suchseite wie auf zeit.de, nach der gespeicherten Seite „Suche | DIE ZEIT“: Seitenkopf, eine versteckte Überschrift (h1), das Suchformular mit Zeitraum und Typ, darunter die Trefferzahl mit Sortierung, die Treffer als Liste und unten Blättern.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'button-group',
		'button',
		'section',
		'search-form',
		'filter-menu',
		'input',
		'radio',
		'checkbox',
		'search-counter',
		'teaser',
		'audio-player',
		'bookmark',
		'text-button',
		'icon',
		'pager'
	],
	build: ({ render, nest }) => {
		// Wie auf zeit.de: Treffer als Listen-Teaser mit Titel in der Stufe smaller; wo es eine Vorlesefassung
		// gibt, steht vorn in den Aktionen der kleine Vorlese-Player (auf der gespeicherten Seite 7 von 10).
		const hit = (/** @type {number} */ n) =>
			render('teaser', {
				layout: 'list',
				titleSize: 'smaller',
				readAloud: ![1, 6, 8].includes(n),
				kicker: `[Kicker ${n}]`,
				title: `[Titel des Treffers ${n} über zwei Zeilen]`,
				summary: `[Anriss ${n}]`
			});
		const page = nest(render('page', { withFooter: true }), [
			// Die Überschrift ist nur für Screenreader sichtbar, wie auf zeit.de.
			'<h1 class="visually-hidden">Suche nach »[Suchbegriff]«</h1>',
			nest(render('section', { headed: false }), [
				render('search-form', { query: '[Suchbegriff]' })
			]),
			nest(render('section', { headed: false }), [
				render('search-counter', { query: '[Suchbegriff]', hits: '[Anzahl]' }),
				...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(hit),
				render('pager')
			])
		]);
		return nest(
			nest(page, [render('skip-link'), render('header', { logoHeading: false })], 'Kopf'),
			[render('footer')],
			'Fuß'
		);
	}
};
