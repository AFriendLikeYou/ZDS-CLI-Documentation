// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'subscription-order',
	title: 'Abo bestellen',
	kind: 'page',
	category: 'Formular',
	status: 'draft',
	keywords: [
		'abo',
		'abonnement',
		'bestellen',
		'bestellung',
		'digitalabo',
		'kaufen',
		'kasse',
		'checkout',
		'angebot'
	],
	description:
		'Bestellseite in einer Spalte im zeit.de-Rahmen (Skip Link, Seitenkopf, Footer): Page Header mit einem Satz, was man bekommt; ein Abschnitt mit dem Bestellformular (Anzahl, E-Mail, AGB, eine Hauptaktion) und dem Hinweis zur Kündigung; darunter häufige Fragen. Kein Raster, keine Seitenleiste.',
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
		'stepper',
		'input',
		'checkbox',
		'button',
		'text-button',
		'accordion'
	],
	build: ({ render, nest, block }) => {
		const page = nest(render('page'), [
			render('page-header', {
				title: 'Digitalabo bestellen',
				withIntro: true,
				introText: '[Ein Satz, was das Abo enthält]'
			}),
			nest(render('section', { title: 'Bestellung', headingId: 'bestellung' }), [
				nest(render('stack', { gap: 'large' }), [
					render('notice-box', { text: 'Das Abo ist monatlich kündbar.' }),
					block('order-form')
				])
			]),
			block('faq')
		]);
		// Rahmen wie die übrigen Seiten-Vorlagen: Skip Link und Seitenkopf vor main, Footer danach.
		return nest(
			nest(page, [render('skip-link'), render('header', { logoHeading: false })], 'Kopf'),
			[render('footer')],
			'Fuß'
		);
	}
};
