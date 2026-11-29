// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'action-row',
	title: 'Knopfreihe',
	kind: 'block',
	category: 'Aktionen',
	status: 'draft',
	keywords: [
		'knopfreihe',
		'aktionen',
		'hauptaktion',
		'bestätigen',
		'abbrechen',
		'später',
		'speichern',
		'buttons'
	],
	description:
		'Eine Reihe nebeneinander: links die eine Hauptaktion (Button Primary), rechts daneben die leise Alternative (Text Button). Bricht auf schmalen Bildschirmen um.',
	uses: ['stack', 'button', 'text-button'],
	build: ({ render, nest }) =>
		nest(render('stack', { direction: 'horizontal' }), [
			render('button', { variant: 'primary', label: 'Speichern' }),
			render('text-button', { label: 'Abbrechen' })
		])
};
