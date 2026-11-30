// @ts-check
/**
 * Leerer Zustand, wenn eine Suche oder Liste nichts findet. Aus dem A/B-Test vom 30.11.2026: 8 von 10
 * Agenten setzten dafür einen Gap Marker, weil es keinen Baustein gab. Ruhig wie zeit.de: ein Satz,
 * was gesucht wurde, ein Vorschlag und eine leise Aktion; kein leeres Raster, kein Blättern.
 */
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'empty-state',
	title: 'Keine Treffer',
	kind: 'block',
	category: 'Rückmeldung',
	status: 'draft',
	keywords: [
		'leer',
		'leerer zustand',
		'keine treffer',
		'nichts gefunden',
		'ohne treffer',
		'keine ergebnisse',
		'empty state',
		'null treffer'
	],
	description:
		'Statt der Treffer ein getönter Hinweis in Oberflächenschrift: wonach gesucht wurde und ein Vorschlag (anderer Begriff, längerer Zeitraum, weniger Filter); darunter eine leise Aktion, die die Filter zurücksetzt. Steht dort, wo sonst die Treffer stehen; Trefferzahl zeigt 0, Blättern entfällt. Text Block passt nicht: Er ist Lesetext (Serifenschrift, mittig).',
	uses: ['stack', 'notice-box', 'text-button'],
	build: ({ render, nest }) =>
		nest(render('stack', { gap: 'medium' }), [
			render('notice-box', {
				text: 'Keine Treffer für „[Suchbegriff]“. [Vorschlag: anderer Begriff, längerer Zeitraum oder weniger Ressorts.]'
			}),
			render('text-button', { label: 'Alle Filter zurücksetzen' })
		])
};
