// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'podcast-episode',
	title: 'Podcast-Folge',
	kind: 'page',
	category: 'Audio',
	status: 'draft',
	keywords: ['podcast', 'folge', 'episode', 'audio', 'player', 'abspielen', 'anhören'],
	description:
		'Seite einer Podcast-Folge wie auf zeit.de, nach der gespeicherten Seite podcast-artikel.html: Seitenkopf, Artikelkopf mit dem Podcast-Player (Kicker und Titel als h1, Abspielen, Abonnieren), darunter Einleitung, Autorzeile, Serie und Aktionen; im Text ein Bild, eine Bildergalerie zum Blättern und eine Newsletter-Anmeldung; am Ende Schlagwörter, im Seitenfuß die Brotkrumen.',
	uses: [
		'box',
		'skip-link',
		'footer',
		'article-footer',
		'page',
		'header',
		'button-group',
		'article',
		'article-header',
		'podcast-player',
		'audio-player',
		'popover',
		'text-button',
		'bookmark',
		'icon',
		'article-image',
		'gallery-image',
		'carousel',
		'newsletter-signup',
		'button',
		'article-tags',
		'topic',
		'breadcrumbs'
	],
	build: ({ render, nest }) => {
		const p = (/** @type {number} */ n) => `<p>[Absatz ${n}]</p>`;
		const gallery = nest(
			render('carousel', { variant: 'gallery', label: 'Bildergalerie', id: 'galerie' }),
			[1, 2, 3, 4].map((n) =>
				render('gallery-image', {
					caption: `[Bild ${n}]`,
					copyright: '[Fotografin]',
					alt: `[Was auf Bild ${n} zu sehen ist]`
				})
			)
		);
		const article = nest(
			nest(
				render('article'),
				[
					// Der Player im Kopf trägt Kicker und Titel (die h1 der Seite).
					render('article-header', {
						layout: 'podcast',
						kicker: '[Podcast]',
						title: '[Titel der Folge]',
						summary: '[Worum es in der Folge geht]',
						author: '[Moderation]',
						series: '[Podcast]',
						seriesHref: '/serie-1',
						// Neutrale Adressen: Die Vorgabe sind die Links von „Alles gesagt?“ (check: zds/default-text).
						platformLinks:
							'Spotify|/adresse-1; Apple Podcasts|/adresse-1; Deezer|/adresse-1; RSS-Feed|/adresse-1'
					})
				],
				'Kopf'
			),
			[
				// Wie auf zeit.de vor dem ersten Absatz: gemessen in Textbreite (328 / 660 px), obwohl das Original
				// die Klasse variant--wide trägt.
				render('article-image', {
					withText: true,
					caption: '[Bildunterschrift]',
					copyright: '[Fotografin]',
					alt: '[Was auf dem Bild zu sehen ist]'
				}),
				p(1),
				// Wie auf zeit.de: Die Galerie ist breit (Inhaltsbreite) und auf dem Handy randlos.
				['<div class="z-article__item--wide z-article__item--rimless">', gallery, '</div>'].join(
					'\n'
				),
				p(2),
				render('newsletter-signup', { context: 'article' }),
				p(3),
				// Schlagwörter als deutsche Platzhalter; ohne Wert stünde „[tagLinks 1]“ sichtbar auf der Seite.
				render('article-footer', {
					tagLinks: [1, 2, 3, 4, 5]
						.map((n) => `[Schlagwort ${n}]|/thema/schlagwort-${n}`)
						.join('; ')
				})
			]
		);
		const page = nest(render('page', { withFooter: true }), [article]);
		return nest(
			nest(page, [render('skip-link'), render('header', { logoHeading: false })], 'Kopf'),
			[render('breadcrumbs', { section: 'Gesellschaft', current: '[Podcast]' }), render('footer')],
			'Fuß'
		);
	}
};
