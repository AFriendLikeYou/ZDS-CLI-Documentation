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
		'konto',
		'gruppe',
		'schaltergruppe',
		'gruppenüberschrift'
	],
	description:
		'Einstellungen als Gruppe mit Überschrift (fieldset und legend), darin jede ein Toggle, das sofort wirkt. Kein Speichern-Knopf: Wer einen Toggle umlegt, hat die Einstellung geändert. Mehrere Gruppen nebeneinander in grid columns=halves.',
	uses: ['stack', 'toggle'],
	// Gruppe mit Überschrift (Runde 22: Agenten bauten sie aus verschachtelten Abschnitten oder einfachem h3).
	build: ({ render, nest }) =>
		[
			'<fieldset>',
			'\t<legend>[Name der Gruppe]</legend>',
			nest(render('stack'), [
				render('toggle', { label: 'Push-Benachrichtigungen' }),
				render('toggle', { label: 'Newsletter am Morgen' })
			])
				.split('\n')
				.map((l) => `\t${l}`)
				.join('\n'),
			'</fieldset>'
		].join('\n')
};
