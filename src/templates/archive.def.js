// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'archive',
	title: 'Archiv eines Jahrgangs',
	kind: 'page',
	category: 'Übersicht',
	status: 'draft',
	keywords: [
		'archiv',
		'jahrgang',
		'ausgaben',
		'heftarchiv',
		'titelseiten',
		'zeitung',
		'magazin',
		'print'
	],
	description:
		'Übersicht eines Jahrgangs wie auf zeit.de (gespeicherte Seite „Jahrgang 2026“): Seitenkopf mit Logo, Seitentitel, darunter die Wahl des Jahrgangs, dann alle Ausgaben des Jahres als Raster aus Titelseiten mit Datum und Nummer, unten der Link zum vorigen Jahrgang.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'button-group',
		'button',
		'page-header',
		'section',
		'date-picker',
		'volume-overview',
		'pager',
		'text-button',
		'icon'
	],
	build: ({ render, nest }) =>
		nest(
			nest(
				nest(render('page', { withFooter: true }), [
					render('page-header', { title: 'DIE ZEIT: Jahrgang 2026' }),
					// Wie auf zeit.de direkt in main: Die Auswahl zentriert sich selbst (bis 23,4375rem) und bringt
					// ihren Rand mit. In einem Stapel würde margin: auto sie auf Textbreite schrumpfen lassen.
					render('date-picker', { open: false }),
					nest(render('section', { headed: false }), [render('volume-overview')]),
					// Wie .area-pagination: kein Blättern in Seiten, nur der Weg zum vorigen Jahrgang.
					nest(render('section', { headed: false }), [
						render('pager', { layout: 'volume', label: 'Jahrgänge' })
					])
				]),
				[
					render('skip-link'),
					// Die Seite hat sonst keine Platzhalter: Die Beispielthemen der Leiste meldete check dann als
					// stehen gebliebenen Beispieltext. Als Platzhalter fallen sie auf (zds/placeholder-text).
					render('header', {
						logoHeading: false,
						liveblog: '[Liveblog]|https://www.zeit.de/politik/ausland/ukraine-liveblog',
						topicLinks:
							'[Thema 1]|https://www.zeit.de/thema/index; [Thema 2]|https://www.zeit.de/thema/index; [Thema 3]|https://www.zeit.de/thema/index; Alle Themen|https://www.zeit.de/thema/index'
					})
				],
				'Kopf'
			),
			[render('footer')],
			'Fuß'
		)
};
