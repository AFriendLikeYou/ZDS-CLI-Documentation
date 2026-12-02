// @ts-check
// Nach der gespeicherten Seite „Ihre Merkliste“ von zeit.de (30.11.2026, eigene Anwendung unter /-/merkl/):
// Titel „Ihre Merkliste“, darunter die Filterpillen nach Kategorie mit Anzahl, die gemerkten Beiträge als
// Standard-Teaser untereinander (ohne Datum, einige ohne Bild) und Blättern mit Seitenzahlen und
// „Nächste Seite“. Wie live ohne Brotkrumen; in der Themenleiste die Links von Meine ZEIT.
// Abweichungen: Live ist der Titel eine h3 (24 px, mittig) und es gibt keine h1. Das Paket verlangt genau
// eine h1, deshalb steht der Titel im Page Header, in der Größe small wie live (24 px, mittig). Die Merken-Knöpfe sind live
// per Skript gedrückt (gemerkt); im gespeicherten Markup stehen sie wie hier auf aria-pressed="false".
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'bookmarks',
	title: 'Merkliste',
	kind: 'page',
	category: 'Einstellungen',
	status: 'draft',
	keywords: ['merkliste', 'gemerkte artikel', 'gemerkte inhalte', 'leseliste', 'später lesen'],
	description:
		'Merkliste wie auf zeit.de („Ihre Merkliste“): Titel (h1), darunter Filterpillen nach Art mit Anzahl („alle“ zuerst), dann die gemerkten Beiträge als Standard-Teaser untereinander mit Merken-Knopf, ohne Datum, einige ohne Bild, unten Blättern mit Seitenzahlen und „Nächste Seite“.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'button-group',
		'page-header',
		'section',
		'filter-chips',
		'teaser',
		'bookmark',
		'text-button',
		'pager',
		'icon',
		'button'
	],
	build: ({ render, nest }) => {
		// Live ohne Datum; der zweite und der fünfte Beitrag haben kein Bild (Beiträge ohne Aufmacherbild).
		const saved = (/** @type {number} */ n) =>
			render('teaser', {
				image: ![2, 5].includes(n),
				withDate: false,
				bookmarked: true,
				kicker: `[Kicker ${n}]`,
				title: `[Titel ${n}]`,
				summary: `[Anriss ${n}]`,
				author: '[Autorin]'
			});
		const page = nest(render('page', { withFooter: true }), [
			render('page-header', { title: 'Ihre Merkliste', titleSize: 'small' }),
			// Die Pillen stehen live über die ganze Seitenbreite (eigener Innenabstand, mittig), deshalb vor
			// der Section; Beiträge und Blättern folgen wie in .cp-area ohne Überschrift.
			render('filter-chips', {
				items:
					'alle ([Anzahl])|all; artikel ([Anzahl])|artikel; audio ([Anzahl])|audio; podcast ([Anzahl])|podcast'
			}),
			nest(render('section', { headed: false }), [
				...[1, 2, 3, 4, 5, 6].map(saved),
				render('pager', { total: '3', label: 'Paginierung' })
			])
		]);
		return nest(
			nest(
				page,
				[
					render('skip-link'),
					// Angemeldet wie live; die Themenleiste trägt die festen Links von Meine ZEIT.
					render('header', {
						logoHeading: false,
						signedIn: true,
						promoText: '[Text zum Abonnement]',
						topicLinks:
							'Gefolgte Inhalte|https://www.zeit.de/gefolgte-inhalte/index; Verwalten|https://www.zeit.de/gefolgte-inhalte/verwalten; Merkliste|https://www.zeit.de/konto/listen/merkliste; Aktuelle Themen|https://www.zeit.de/thema/index'
					})
				],
				'Kopf'
			),
			[render('footer')],
			'Fuß'
		);
	}
};
