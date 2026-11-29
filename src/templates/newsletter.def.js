// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'newsletter',
	title: 'Newsletter-Übersicht',
	kind: 'page',
	category: 'Übersicht',
	status: 'draft',
	keywords: ['newsletter', 'newsletter-übersicht', 'abonnieren', 'abo', 'e-mail', 'anmelden'],
	description:
		'Newsletter-Seite wie auf zeit.de, nach der gespeicherten Seite newsletter-seite.html: Seitenkopf, Bildkopf mit dem Titel „Newsletter“ (h1), ein zentrierter Satz, darunter die Newsletter untereinander, je mit Name, Beschreibung, rundem Bild und dem Knopf „Abonnieren“ (abonnierte mit Häkchen), getrennt durch Linien; im Seitenfuß die Brotkrumen.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'button-group',
		'image-header',
		'text-block',
		'section',
		'newsletter-signup',
		'button',
		'icon',
		'breadcrumbs'
	],
	build: ({ render, nest }) => {
		const newsletter = (/** @type {number} */ n, subscribed = false) =>
			render('newsletter-signup', {
				context: 'centerpage',
				name: `[Newsletter ${n}]`,
				text: `[Beschreibung ${n}]`,
				subscribed
			});
		const page = nest(render('page', { withFooter: true }), [
			// Die Überschrift der Seite ist der Bildkopf (h1); das Logo im Seitenkopf ist keine h1.
			render('image-header', { title: 'Newsletter', kicker: '' }),
			render('text-block', { text: 'Abonnieren Sie hier die Newsletter der ZEIT.' }),
			nest(render('section', { headed: false }), [
				newsletter(1),
				newsletter(2, true),
				newsletter(3),
				newsletter(4)
			])
		]);
		return nest(
			nest(page, [render('skip-link'), render('header', { logoHeading: false })], 'Kopf'),
			[render('breadcrumbs', { levels: 'two', current: 'Newsletter' }), render('footer')],
			'Fuß'
		);
	}
};
