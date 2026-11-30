// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'volume',
	title: 'Ausgabe im Archiv',
	kind: 'page',
	category: 'Übersicht',
	status: 'draft',
	keywords: [
		'ausgabe',
		'heft',
		'heftseite',
		'printausgabe',
		'inhaltsverzeichnis',
		'epaper',
		'e-paper',
		'titelgeschichte',
		'zeitmagazin'
	],
	description:
		'Seite einer Ausgabe der ZEIT wie auf zeit.de, nach der gespeicherten Seite „Ausgabe 51 / 2026“: Seitenkopf, der Kopf der Ausgabe mit Titelseite, Titelgeschichte (h1), Datum und E-Paper-Knopf, darunter die klebende Leiste zum Wechseln der Ausgabe und zum Springen im Inhalt, dann je Ressort des Hefts ein Abschnitt mit seinen Artikeln; im Seitenfuß die Fußzeile.',
	uses: [
		'page',
		'skip-link',
		'header',
		'button-group',
		'button',
		'volume-header',
		'volume-navbar',
		'section',
		'teaser',
		'bookmark',
		'text-button',
		'icon',
		'footer'
	],
	build: ({ render, nest }) => {
		// Auf Seiten einer Ausgabe zeigt zeit.de an den Teasern kein Datum.
		const item = (/** @type {string} */ ressort, /** @type {number} */ n) =>
			render('teaser', {
				showDate: false,
				kicker: `[Kicker ${n}]`,
				title: `[Titel ${n} aus ${ressort}]`,
				summary: `[Anriss ${n}]`
			});
		const ressort = (
			/** @type {string} */ name,
			/** @type {string} */ id,
			/** @type {number} */ count,
			lead = false
		) =>
			nest(render('section', { title: name, headingId: id, titleSize: 'display' }), [
				...(lead
					? [
							render('teaser', {
								// Breit, aber kein Aufmacher der Seite: Die gespeicherte Ausgabe hat 17 breite Teaser, keiner mit --is-lead.
								layout: 'wide',
								titleSize: 'large',
								showDate: false,
								kicker: '[Kicker]',
								title: `[Aufmacher aus ${name}]`,
								summary: '[Anriss]'
							})
						]
					: []),
				...Array.from({ length: count }, (_, i) => item(name, i + 1))
			]);
		const page = nest(render('page', { withFooter: true }), [
			// Wie auf zeit.de direkt in main: Der Kopf der Ausgabe bringt Breite und Rand selbst mit.
			render('volume-header'),
			render('volume-navbar'),
			ressort('Titelthema', 'titelthema', 2),
			ressort('Politik', 'politik', 3, true),
			ressort('Wirtschaft', 'wirtschaft', 3)
		]);
		return nest(
			nest(page, [render('skip-link'), render('header', { logoHeading: false })], 'Kopf'),
			[render('footer')],
			'Fuß'
		);
	}
};
