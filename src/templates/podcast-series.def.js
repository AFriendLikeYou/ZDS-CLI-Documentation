// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'podcast-series',
	title: 'Podcast-Serie',
	kind: 'page',
	category: 'Audio',
	status: 'draft',
	keywords: [
		'podcast',
		'serie',
		'podcastseite',
		'folgen',
		'episoden',
		'audio',
		'moderation',
		'abonnieren'
	],
	description:
		'Seite einer Podcast-Serie wie auf zeit.de, nach der gespeicherten Seite podcast-übersichtsseite.html: Seitenkopf, dessen Logo die Überschrift (h1) trägt, der Podcast-Kopf mit Cover, Beschreibung und „Podcast folgen“, die Episoden als Liste mit Abspielknopf, die Moderation, Informationen zum Podcast mit Abo-Links; im Seitenfuß die Brotkrumen.',
	uses: [
		'skip-link',
		'footer',
		'follow-button',
		'page',
		'header',
		'button-group',
		'section',
		'podcast-header',
		'button',
		'teaser',
		'audio-player',
		'bookmark',
		'text-button',
		'icon',
		'podcast-metadata',
		'breadcrumbs'
	],
	build: ({ render, nest }) => {
		const episode = (/** @type {number} */ n) =>
			render('teaser', {
				layout: 'list',
				audio: true,
				kicker: `[Folge ${n}]`,
				title: `[Titel der Folge ${n} über zwei Zeilen]`,
				summary: `[Worum es in Folge ${n} geht]`
			});
		const host = (/** @type {number} */ n) =>
			render('teaser', {
				layout: 'cell',
				subject: 'author',
				titleSize: 'smaller',
				title: `[Name ${n}]`,
				summary: '[Funktion]'
			});
		// Wie auf zeit.de: Die Serienseite ist schmaler (Inhaltsbreite 46,25rem).
		const page = nest(render('page', { withFooter: true, contentWidth: 'narrow' }), [
			// Wie auf zeit.de: Der Kopf steht direkt in main (bis 55,75rem, auf dem Handy randlos), danach keine Linie.
			render('podcast-header', { frequency: '[Erscheinungsrhythmus]' }),
			nest(render('section', { title: 'Episoden', headingId: 'episoden' }), [
				episode(1),
				episode(2),
				episode(3),
				episode(4)
			]),
			nest(render('section', { title: 'Moderation', headingId: 'moderation' }), [host(1), host(2)]),
			nest(
				render('section', {
					title: 'Informationen zum Podcast',
					headingId: 'informationen'
				}),
				[
					render('podcast-metadata', {
						frequency: '[Erscheinungsrhythmus]',
						contact: '[Kontaktadresse]',
						// Neutrale Adressen: Die Vorgabe sind die Links von „Alles gesagt?“ (check: zds/default-text).
						platformLinks:
							'Spotify|/adresse-1; Apple Podcasts|/adresse-1; Deezer|/adresse-1; RSS-Feed|/adresse-1'
					})
				]
			)
		]);
		return nest(
			nest(
				page,
				[
					render('skip-link'),
					render('header', { logoHeading: true, logoLabel: '[Podcast] – ZEIT ONLINE' })
				],
				'Kopf'
			),
			[render('breadcrumbs', { section: 'Gesellschaft', current: '[Podcast]' }), render('footer')],
			'Fuß'
		);
	}
};
