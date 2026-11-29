// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'order-form',
	title: 'Bestellformular',
	kind: 'block',
	category: 'Formular',
	status: 'draft',
	keywords: [
		'bestellen',
		'bestellung',
		'abo',
		'kaufen',
		'kasse',
		'anzahl',
		'menge',
		'agb',
		'checkout'
	],
	description:
		'Formular untereinander: Anzahl mit Plus und Minus, E-Mail-Feld mit Fehlertext, Häkchen für die AGB, darunter die Knopfreihe aus Bestellen (einzige Hauptaktion) und dem leisen Später.',
	uses: ['stack', 'stepper', 'input', 'checkbox', 'button', 'text-button'],
	build: ({ render, nest }) =>
		[
			'<form class="order-form" action="#bestellen" method="post">',
			nest(render('stack'), [
				render('stepper', { label: 'Anzahl der Zugänge', value: '1', min: '1', max: '3' }),
				render('input', {
					id: 'bestellung-email',
					label: 'E-Mail-Adresse',
					type: 'email',
					placeholder: 'name@beispiel.de',
					errorText: 'Bitte eine E-Mail-Adresse eingeben.',
					required: true
				}),
				// Pflichtfelder statt gesperrtem Knopf: Der Browser nennt beim Absenden, was fehlt.
				render('checkbox', { label: 'Ich akzeptiere die AGB.', required: true }),
				nest(render('stack', { direction: 'horizontal' }), [
					render('button', { type: 'submit', variant: 'primary', label: 'Jetzt bestellen' }),
					render('text-button', { label: 'Später' })
				])
			]),
			'</form>'
		].join('\n')
};
