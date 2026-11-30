// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'account-settings',
	title: 'Konto-Einstellungen',
	kind: 'page',
	category: 'Einstellungen',
	status: 'draft',
	keywords: [
		'einstellungen',
		'konto',
		'mein konto',
		'abo verwalten',
		'benachrichtigungen',
		'präferenzen',
		'account',
		'datenschutz'
	],
	description:
		'Einstellungen als eine durchgehende Seite im zeit.de-Rahmen (Skip Link, Seitenkopf, Footer), Abschnitte untereinander ohne Navigation dazwischen: oben ein Hinweis, dann Schalter, die sofort wirken, dann Profilangaben, ganz unten das Löschen des Kontos mit Nachfrage. Kein Speichern-Knopf für die Schalter.',
	uses: [
		'skip-link',
		'header',
		'button-group',
		'icon',
		'footer',
		'page',
		'page-header',
		'section',
		'stack',
		'notice-box',
		'toggle',
		'input',
		'button',
		'modal'
	],
	build: ({ render, nest, block }) => {
		const page = nest(render('page'), [
			render('page-header', { title: 'Einstellungen' }),
			nest(render('section', { headed: false }), [
				render('notice-box', { text: '[Hinweis zum Konto]' })
			]),
			nest(render('section', { title: 'Benachrichtigungen', headingId: 'benachrichtigungen' }), [
				block('settings-list')
			]),
			nest(render('section', { title: 'Profil', headingId: 'profil' }), [
				render('input', {
					id: 'anzeigename',
					label: 'Anzeigename',
					placeholder: 'Zum Beispiel Maria K.',
					hint: true,
					hintText: 'So erscheint Ihr Name bei Kommentaren.',
					errorText: 'Bitte einen Anzeigenamen eingeben.'
				})
			]),
			nest(render('section', { title: 'Konto löschen', headingId: 'loeschen' }), [
				block('confirm-delete')
			])
		]);
		// Rahmen wie die übrigen Seiten-Vorlagen: Skip Link und Seitenkopf vor main, Footer danach.
		return nest(
			nest(page, [render('skip-link'), render('header', { logoHeading: false })], 'Kopf'),
			[render('footer')],
			'Fuß'
		);
	}
};
