// @ts-check
// Kopf einer Übersichtsseite nach zeit.de (centerpage.css: .centerpage-header): Seitenüberschrift
// mittig in der Inhaltsbreite. Die Einleitung darunter ist eine Ergänzung des Pakets.

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'page-header',
	name: 'Page Header',
	category: 'Layout',
	level: 'organism',
	root: 'z-page-header',
	extraClasses: ['z-page-header__kicker', 'z-page-header__title', 'z-page-header__intro'],
	files: { css: 'page-header.css' },
	template: [
		'<header class="z-page-header{classes}">',
		'{kickerBlock}\t<h1 class="z-page-header__title">{title}</h1>',
		'{intro}{navigation}</header>'
	].join('\n'),
	// Die Zeile über dem Titel gibt es nur, wenn sie gefüllt ist.
	derive: (values) => ({
		kickerBlock: String(values.kicker ?? '').trim()
			? '\t<p class="z-page-header__kicker">{kicker}</p>\n'
			: ''
	}),
	props: {
		kicker: {
			type: 'text',
			default: '',
			description:
				'Kleine Zeile über dem Titel mit der Art der Seite: „Schwerpunkt“, „Thema“, „Übersicht“. Leer: die Zeile entfällt. Nach Figma „Center & Topic Pages“ (16 px, mittig); im Stylesheet von zeit.de steht sie für diesen Kopf nicht.'
		},
		title: {
			type: 'text',
			example: true,
			default: 'Wissen',
			description: 'Überschrift der Seite, etwa der Name des Ressorts. Genau eine h1 je Seite.'
		},
		withIntro: {
			type: 'boolean',
			default: false,
			description: 'Mit einem Satz Einleitung unter der Überschrift (Ergänzung des Pakets).',
			vars: { intro: ['', '\t<p class="z-page-header__intro">{introText}</p>\n'] }
		},
		titleSize: {
			type: 'enum',
			default: 'default',
			description:
				'Größe der Überschrift: Normal (default) 30 px, ab 48em 32 px (.centerpage-header). Groß (large) 32 px, ab 48em 42 px, wie der Kopf der Schlagzeilen (.news-header-title). Klein (small) 24 px auf allen Breiten, wie der Titel der Merkliste (h3 der Anwendung /-/merkl/, 3.Bnpi8Utl.css).',
			options: {
				default: { label: 'Normal' },
				small: { label: 'Klein', class: 'z-page-header--small' },
				large: { label: 'Groß', class: 'z-page-header--large' }
			}
		},
		withNavigation: {
			type: 'boolean',
			default: false,
			description:
				'Mit einer Stelle für Ansichten unter der Überschrift, etwa „Alle Schlagzeilen / Die wichtigsten Nachrichten“ (zds render button-group).',
			vars: {
				navigation: ['', '\t<!-- Navigation: Ansichten der Seite aus zds render button-group -->\n']
			}
		},
		introText: {
			type: 'text',
			onlyWith: 'withIntro',
			example: true,
			default: 'Was wir wissen und wie wir es herausfinden.',
			description: 'Ein Satz, worum es auf der Seite geht. Erscheint nur mit withIntro=true.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'page-header/one-h1',
			fix: 'Nur die Seitenüberschrift ist h1; Abschnitte bekommen h2 (zds render section).',
			level: 'warn',
			text: 'Eine Seite hat genau eine h1; sie steht im Page Header.',
			check: ({ root, line }) => {
				const h1 = root.querySelectorAll('h1');
				if (h1.length < 2) return [];
				// Häufigster Fall: Vorlage mit Logo als h1 übernommen und einen Seitentitel dazugesetzt.
				const logo = h1.find((/** @type {any} */ el) =>
					el.classList.contains('z-header__area--logo')
				);
				return [
					{
						rule: 'page-header/one-h1',
						level: /** @type {const} */ ('warn'),
						line: line(logo ?? h1[1]),
						message: logo
							? `${h1.length} Überschriften der Ebene h1: das Logo im Seitenkopf und ein Seitentitel.`
							: `${h1.length} Überschriften der Ebene h1 auf der Seite.`,
						suggestion: logo
							? 'Den Seitenkopf ohne Überschrift rendern (zds render header --set logoHeading=false): Das Logo wird ein <div>, der sichtbare Seitentitel bleibt die h1.'
							: 'Nur die Seitenüberschrift ist h1; Abschnitte bekommen h2 (zds render section).'
					}
				];
			}
		}
	],
	related: ['page', 'section'],
	provenance: {
		source:
			'zeit.de-Stylesheet centerpage.css (.centerpage-header), lokale Kopie vom 2026-11-27; Klassen umbenannt in .z-page-header; Einleitung ergänzt; Zeile über dem Titel nach Figma „Center & Topic Pages“ (30.11.2026); Größe small nach dem Titel der Merkliste (3.Bnpi8Utl.css, 30.11.2026)'
	}
};
