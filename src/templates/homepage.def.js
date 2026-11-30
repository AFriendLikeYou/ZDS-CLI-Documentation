// @ts-check
// Nach der gespeicherten Startseite von zeit.de („DIE ZEIT | Nachrichten, News, Hintergründe und
// Debatten“, 30.11.2026). Die Seite hat rund fünfzig Bereiche; hier steht jede wiederkehrende Bereichsart
// einmal, in der Reihenfolge ihres ersten Vorkommens: Aufmacher, Bereich ohne Überschrift, Kurzüberblick,
// Themen-Cluster, Teaser-Karussell, Empfehlungen, Ranglisten, Printbox, Ressort-Bereich, Video-Bereich,
// Podcast-Karussell mit Folgen-Knopf, Shop, Schlagzeilen, Kiosk. Was es als Baustein nicht gibt, steht als
// Gap Marker an seiner Stelle. Das Logo trägt die h1 (wie live), ohne Brotkrumen (live keine).
// Nicht übernommen: Werbung, eingebettete Grafiken und Fremdanwendungen (Kickerticker, Quiz, Umfrage,
// Stellen- und Studienmarkt, Story-Karussell, Push-Hinweise), die nur regional sichtbaren Bereiche mit
// Newsletter-Kasten (live hidden), die persönlichen Bereiche (Merkliste, ZEIT Spiele) und das Karussell
// „ZEIT am Wochenende“ (eigene Teaser-Art, nur einmal).
// Abweichungen: Live stehen die zwei Teaser unter dem Aufmacher ab 48em in zwei Spalten (.headed-grid);
// Standard-Teaser gehören im Paket nicht in Rasterspalten (grid/no-standard-teaser), deshalb
// untereinander. Die Empfehlungen sind live mittig mit größerer Überschrift und Spitzmarke darüber
// (.headed-meta--dossier); hier eine normale Section.
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'homepage',
	title: 'Startseite von zeit.de',
	kind: 'page',
	category: 'Übersicht',
	status: 'draft',
	// „Startseite“ gehört (noch) der Ressortseite und dem Rezept overview, deshalb weder im Titel noch in
	// den Schlüsselwörtern; hier nur die Wörter für die Homepage von zeit.de selbst.
	keywords: ['startseite', 'homepage', 'hauptseite', 'frontpage', 'einstiegsseite'],
	description:
		'Startseite von zeit.de, jede Bereichsart einmal: Aufmacher (breit, großer Titel) mit zwei Teasern, Bereich ohne Überschrift, Kurzüberblick, Themen-Cluster, Karussell, Empfehlungen mit Link zu mehr, Ranglisten als Akkordeon, Printbox, Ressort-Bereich mit Themen-Links, Video-Bereich, Poster-Karussell mit Folgen-Knopf, Shop-Karussell, Schlagzeilen und Kiosk-Karussell. Fehlende Bausteine als Gap Marker. Logo als h1.',
	uses: [
		'skip-link',
		'footer',
		'page',
		'header',
		'button-group',
		'section',
		'teaser',
		'audio-player',
		'bookmark',
		'text-button',
		'gap-marker',
		'carousel',
		'ranking-accordion',
		'accordion',
		'follow-button',
		'shop-teaser',
		'news-list',
		'news-teaser',
		'kiosk-item',
		'icon',
		'button'
	],
	build: ({ render, nest }) => {
		const standard = (/** @type {string} */ n, readAloud = false) =>
			render('teaser', {
				readAloud,
				kicker: `[Kicker ${n}]`,
				title: `[Titel ${n}]`,
				summary: `[Anriss ${n}]`,
				author: '[Autorin]'
			});
		const wide = (/** @type {string} */ n) =>
			render('teaser', {
				layout: 'wide',
				titleSize: 'large',
				kicker: `[Kicker ${n}]`,
				title: `[Titel ${n}]`,
				summary: `[Anriss ${n}]`,
				author: '[Autorin]'
			});
		const gap = (/** @type {string} */ name, /** @type {string} */ description) =>
			render('gap-marker', { name, description });
		// Wie live (.headed-readmore a): großer, fetter Text Button mit Pfeil unter dem Bereich.
		const more = (/** @type {string} */ label, /** @type {string} */ href) =>
			render('text-button', {
				element: 'link',
				label,
				href,
				size: 'large',
				weight: 'bold',
				arrow: true
			});
		const topics = (/** @type {number} */ n) =>
			[1, 2, 3].map(
				(t) =>
					`<li>${render('text-button', { element: 'link', size: 'slim', label: `[Thema ${n}.${t}]`, href: `https://www.zeit.de/thema/thema-${n}-${t}` })}</li>`
			);

		const page = nest(render('page', { withFooter: true }), [
			// Aufmacher (.cp-region--lead): direkt in main wie auf der Video-Seite, breit mit Bild bis zum
			// Seitenrahmen (1000 px), Titel extralarge; darunter zwei Standard-Teaser zum selben Thema.
			render('teaser', {
				layout: 'wide',
				lead: true,
				titleSize: 'extraLarge',
				readAloud: true,
				kicker: '[Kicker]',
				title: '[Aufmacher]',
				summary: '[Anriss]',
				author: '[Autorin]'
			}),
			nest(render('section', { headed: false }), [standard('1.1', true), standard('1.2', true)]),
			// Bereich ohne Überschrift (.cp-area--standard): ein breiter und ein Standard-Teaser.
			nest(render('section', { headed: false }), [wide('2.1'), standard('2.2', true)]),
			nest(render('section', { title: 'Das Wichtigste in Kürze', headingId: 'kurzueberblick' }), [
				gap(
					'Kurzüberblick',
					'Die wichtigsten Nachrichten als kurze Absätze mit Links, daneben „Zusammengestellt von“ mit Namen und über allem die Uhrzeit der letzten Aktualisierung.'
				)
			]),
			nest(
				render('section', {
					title: '[Thema]',
					headingId: 'themen-cluster',
					linked: true,
					href: 'https://www.zeit.de/thema/thema'
				}),
				[
					gap(
						'Themen-Cluster',
						'Zwei Spalten zu einem Thema: links ein Teaser mit quadratischem Bild, rechts zwei Listen-Teaser mit Anriss und Autorzeile; auf dem Handy untereinander.'
					)
				]
			),
			nest(
				render('section', {
					title: '[Reihe]',
					headingId: 'teaser-karussell',
					linked: true,
					href: 'https://www.zeit.de/serie/reihe'
				}),
				[
					gap(
						'Karussell mit Standard-Teasern',
						'Reihe zum Wischen aus Teasern mit Bild 3:2, Kicker, Titel, Anriss und Autorzeile; das Karussell nimmt bisher nur Poster, Kiosk- und Shop-Teaser.'
					)
				]
			),
			// Empfehlungen (.cp-area--dossier): drei Standard-Teaser und ein Link zu mehr.
			nest(
				render('section', {
					title: '[Empfehlungen]',
					headingId: 'empfehlungen',
					linked: true,
					href: 'https://www.zeit.de/exklusive-zeit-artikel'
				}),
				[
					standard('3.1', true),
					standard('3.2', true),
					standard('3.3', true),
					more('[Mehr Beiträge]', 'https://www.zeit.de/exklusive-zeit-artikel')
				]
			),
			// Ranglisten wie live in dieser Reihenfolge, je drei Teaser, Platz 1 mit Bild.
			[1, 2, 3].reduce(
				(html, n) =>
					nest(
						html,
						[1, 2, 3].map((rank) =>
							render('teaser', {
								layout: 'ranked',
								rank: String(rank),
								image: rank === 1,
								kicker: `[Kicker ${n}.${rank}]`,
								title: `[Titel auf Platz ${rank}]`,
								summary: `[Anriss ${n}.${rank}]`
							})
						),
						`Rangliste${n}`
					),
				render('ranking-accordion', {
					sections: 'Beliebt bei Abonnenten; Meistgelesen; Meistkommentiert'
				})
			),
			// Printbox: Hinweis auf die gedruckte Ausgabe, ein Bereich ohne Überschrift.
			nest(render('section', { headed: false }), [
				render('teaser', {
					layout: 'printbox',
					kicker: '[Kicker]',
					title: '[Titel der Ausgabe]',
					summary: '[Anriss]'
				})
			]),
			// Ressort-Bereich (.cp-area--headed): verlinkte Überschrift mit drei Themen-Links, ein breiter und
			// zwei Standard-Teaser. So stehen auf der Startseite Politik, Wirtschaft, Geld, Arbeit, Familie …
			nest(
				nest(
					render('section', {
						title: '[Ressort]',
						headingId: 'ressort',
						linked: true,
						href: 'https://www.zeit.de/ressort/index',
						withTopics: true
					}),
					topics(4),
					'Themen'
				),
				[wide('4.1'), standard('4.2', true), standard('4.3')]
			),
			nest(
				render('section', {
					title: 'Video',
					headingId: 'video',
					linked: true,
					href: 'https://www.zeit.de/video/index'
				}),
				[
					gap(
						'Video-Bereich',
						'Zwei Spalten: links der Videoplayer mit dem neuesten Video, rechts drei Listen-Teaser zu weiteren Videos.'
					)
				]
			),
			// Podcast-Karussell (.cp-area--headed-carousel mit Folgen-Knopf): Poster mit quadratischem Bild.
			nest(
				nest(
					render('section', {
						title: '[Podcast]',
						headingId: 'podcast',
						linked: true,
						href: 'https://www.zeit.de/serie/podcast',
						width: 'bleed'
					}),
					[render('follow-button', { placement: 'heading' })],
					'Aktion'
				),
				[
					nest(
						render('carousel', { label: '[Podcast]', id: 'karussell-podcast' }),
						[1, 2, 3, 4, 5].map((s) =>
							render('teaser', {
								layout: 'poster',
								audio: true,
								kicker: `[Kicker 5.${s}]`,
								// Beim Poster bestimmt der Text die Bildhöhe: so lang wie echte Titel. Live (30.11.) steht
								// hier ein Titel über drei Zeilen (64 Zeichen), das Bild ist entsprechend niedriger.
								title: `[Titel der Folge 5.${s}, so lang wie ein echter Titel, über drei Zeilen]`
							})
						)
					)
				]
			),
			nest(render('section', { title: 'ZEIT Shop', headingId: 'shop', width: 'bleed' }), [
				nest(
					render('carousel', { label: 'ZEIT Shop', id: 'karussell-shop', variant: 'shop' }),
					[1, 2, 3, 4].map((s) =>
						render('shop-teaser', { title: `[Angebot ${s}]`, text: `[Text zum Angebot ${s}]` })
					)
				),
				render('text-button', {
					element: 'link',
					label: 'Alle Angebote',
					href: 'https://shop.zeit.de/',
					arrow: true
				})
			]),
			nest(
				render('section', {
					title: 'Schlagzeilen',
					headingId: 'schlagzeilen',
					linked: true,
					href: 'https://www.zeit.de/news/index',
					// Die Meldungsliste bringt Breite und Seitenrand selbst mit (.cp-area-newsticker-wrapper).
					width: 'bleed'
				}),
				[
					nest(
						render('news-list'),
						[1, 2, 3, 4, 5, 6, 7, 8].map((n) =>
							render('news-teaser', {
								kicker: `[Spitzmarke ${n}]`,
								title: `[Meldung ${n}]`,
								time: '[vor 9 Minuten]'
							})
						)
					)
				]
			),
			nest(render('section', { title: 'Jetzt entdecken!', headingId: 'kiosk', width: 'bleed' }), [
				nest(
					render('carousel', {
						variant: 'kiosk',
						label: 'Jetzt entdecken!',
						id: 'karussell-kiosk'
					}),
					[1, 2, 3, 4, 5, 6].map((s) => render('kiosk-item', { title: `[Heft ${s}]` }))
				)
			])
		]);
		return nest(
			nest(
				page,
				[
					render('skip-link'),
					render('header', {
						logoHeading: true,
						logoLabel: 'DIE ZEIT | Nachrichten, News, Hintergründe und Debatten'
					})
				],
				'Kopf'
			),
			[render('footer')],
			'Fuß'
		);
	}
};
