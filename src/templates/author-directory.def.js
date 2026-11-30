// @ts-check
// Nach dem gespeicherten Autorinnen- und Autorenverzeichnis von zeit.de (30.11.2026): Seitenkopf mit
// Titel, Leiste von A bis Z, die Namen in zwei Spalten, unten Blättern. Der Seitenkopf ist live
// .centerpage-header; im Paket heißt genau dieser Kopf Page Header (centerpage-header des Pakets ist der
// neuere Kopf der Serienseite). Die Leiste A bis Z bringt keinen Seitenrahmen mit (siehe
// alphabet-pager.css), deshalb steht sie in einer Section ohne Überschrift.
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'author-directory',
	title: 'Autorenverzeichnis',
	kind: 'page',
	category: 'Übersicht',
	status: 'draft',
	keywords: ['autorenverzeichnis', 'autorinnenverzeichnis', 'namensverzeichnis', 'alle autoren'],
	description:
		'Verzeichnis aller Autorinnen und Autoren wie auf zeit.de: Seitenkopf mit Titel (h1), darunter die Leiste von A bis Z mit dem gewählten Buchstaben, dann die Namen als Liste von Links, ab Tablet in zwei Spalten mit Linien dazwischen, unten Blättern. Funktion und Bild stehen nur bei den Einträgen, die sie haben.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'button-group',
		'page-header',
		'alphabet-pager',
		'author-list',
		'section',
		'pager',
		'icon',
		'button',
		'breadcrumbs'
	],
	build: ({ render, nest }) => {
		const authors = [1, 2, 3, 4, 5, 6, 7, 8]
			.map((n) => `[Name ${n}]|/autoren/name-${n}${n === 3 ? '|[Funktion]' : ''}`)
			.join('; ');
		const page = nest(render('page', { withFooter: true }), [
			render('page-header', { title: 'Autorinnen- und Autorenverzeichnis' }),
			nest(render('section', { headed: false }), [
				render('alphabet-pager', { current: 'a', label: 'Autorinnen und Autoren von A bis Z' })
			]),
			render('author-list', { authors }),
			nest(render('section', { headed: false }), [render('pager')])
		]);
		return nest(
			// Die h1 ist der Titel im Seitenkopf, deshalb das Logo ohne Überschrift; ohne Themenleiste.
			nest(
				page,
				[render('skip-link'), render('header', { logoHeading: false, withTopics: false })],
				'Kopf'
			),
			[render('breadcrumbs', { levels: 'two', current: 'Autorenverzeichnis' }), render('footer')],
			'Fuß'
		);
	}
};
