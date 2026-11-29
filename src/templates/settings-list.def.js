// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'settings-list',
	title: 'Einstellungsliste',
	kind: 'block',
	category: 'Einstellungen',
	status: 'draft',
	keywords: [
		'einstellungen',
		'schalter',
		'benachrichtigungen',
		'optionen',
		'präferenzen',
		'an aus',
		'konto'
	],
	description:
		'Einstellungen untereinander, jede ein Toggle, das sofort wirkt. Kein Speichern-Knopf: Wer einen Toggle umlegt, hat die Einstellung geändert.',
	uses: ['stack', 'toggle'],
	build: ({ render, nest }) =>
		nest(render('stack'), [
			render('toggle', { label: 'Push-Benachrichtigungen' }),
			render('toggle', { label: 'Newsletter am Morgen' })
		])
};
