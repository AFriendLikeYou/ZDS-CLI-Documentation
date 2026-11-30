// @ts-check
// Abschnitt einer Seite nach zeit.de (centerpage.css: .cp-area mit .headed-meta): Inhaltsbreite
// 55,75rem mittig, Überschrift darüber, zwischen zwei Abschnitten eine Linie mit dem
// Abschnittsabstand (--z-ds-space-teaser).

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'section',
	name: 'Section',
	category: 'Layout',
	level: 'layout',
	root: 'z-section',
	extraClasses: [
		'z-section__head',
		'z-section__title',
		'z-section__link',
		'z-section__arrow',
		'z-section__subtitle',
		'z-section__topics',
		'z-section__body'
	],
	files: { css: 'section.css' },
	template: [
		'<section class="z-section{classes}"{labelledby}>',
		'{head}\t<div class="z-section__body">',
		'\t\t<!-- Inhalt: Bausteine aus zds render, mehrere nebeneinander mit zds render grid -->',
		'\t</div>',
		'</section>'
	].join('\n'),
	props: {
		title: {
			type: 'text',
			default: 'Neu im Ressort',
			example: true,
			length: { typical: 22, max: 65 },
			description: 'Überschrift des Abschnitts. Kurz, sagt, was darin steht.'
		},
		headed: {
			type: 'boolean',
			default: true,
			description:
				'Mit Überschrift. Ohne nur, wenn der Abschnitt direkt an den vorigen anschließt.',
			vars: {
				head: [
					'',
					'\t<header class="z-section__head">\n\t\t<{headingLevel} class="z-section__title" id="{headingId}">{titleOpen}{title}{titleClose}{subtitleLine}</{headingLevel}>\n{topics}\t\t<!-- Aktion: Knopf neben der Überschrift, etwa Folgen (wie .headed-meta auf zeit.de) -->\n\t</header>\n'
				],
				labelledby: ['', ' aria-labelledby="{headingId}"']
			}
		},
		linked: {
			type: 'boolean',
			default: false,
			description:
				'Überschrift als Link mit Pfeil, etwa zur Ressortseite („Politik ›“), wie die Bereichsköpfe auf zeit.de.',
			vars: {
				titleOpen: ['', '<a class="z-section__link" href="{href}">'],
				titleClose: [
					'',
					'<svg class="z-section__arrow z-icon-stroke" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="m4 1 6 6-6 6"></path></svg></a>'
				]
			}
		},
		withSubtitle: {
			type: 'boolean',
			default: false,
			description:
				'Mit einer kleinen Zeile unter der Überschrift, die sagt, woher der Inhalt kommt („von Autorinnen und Autoren denen Sie folgen“), wie .headed-meta__kicker auf zeit.de (Gefolgte Inhalte). Sie steht in der Überschrift.',
			vars: { subtitleLine: ['', '<span class="z-section__subtitle">{subtitle}</span>'] }
		},
		subtitle: {
			type: 'text',
			onlyWith: 'withSubtitle',
			example: true,
			default: 'von Autorinnen und Autoren denen Sie folgen',
			description: 'Text der Zeile unter der Überschrift (nur mit withSubtitle).'
		},
		href: {
			type: 'text',
			onlyWith: 'linked',
			default: '/wissen/index',
			description: 'Ziel der verlinkten Überschrift (nur mit linked).',
			internal: true
		},
		withTopics: {
			type: 'boolean',
			default: false,
			description:
				'Zwei bis drei Themen-Links unter der Überschrift, je ein Text Button als Link (size slim), wie auf zeit.de.',
			vars: {
				topics: [
					'',
					'\t\t<ul class="z-section__topics">\n\t\t\t<!-- Themen: je Thema ein Listenpunkt (li) mit zds render text-button --set element=link --set size=slim -->\n\t\t</ul>\n'
				]
			}
		},
		headingLevel: {
			type: 'enum',
			default: 'h2',
			description: 'Ebene der Überschrift: h2 direkt unter der Seitenüberschrift, h3 darunter.',
			options: {
				h2: { label: 'H2', vars: { headingLevel: 'h2' } },
				h3: { label: 'H3', vars: { headingLevel: 'h3' } }
			}
		},
		titleSize: {
			type: 'enum',
			default: 'default',
			description:
				'Größe der Überschrift: Normal (default) 20 px, ab 61,25em 22 px wie die Bereichsköpfe auf zeit.de. Groß (large) immer 22 px wie die Ranglisten („Meistgelesene Artikel“, .kpi-area__title). Klein (small) immer 20 px mit Zeilenhöhe 1,5 wie die Bereichstitel der Autorenseite (.author__subheadline). Schmuckschrift (display): Tiemann Schmal in Großbuchstaben, 42 px und ab 61,25em 54 px, nur für die Ressorts auf der Seite einer Ausgabe (.cp-area--print-ressort auf zeit.de).',
			options: {
				default: { label: 'Normal' },
				large: { label: 'Groß', class: 'z-section--title-large' },
				small: { label: 'Klein', class: 'z-section--title-small' },
				display: { label: 'Schmuckschrift', class: 'z-section--title-display' }
			}
		},
		width: {
			type: 'enum',
			default: 'content',
			description:
				'Breite: content ist die Inhaltsbreite von zeit.de (55,75rem), wide die ganze Seite (62,5rem), full ohne Grenze. bleed: Inhalt über die ganze Seite ohne Seitenrand, Überschrift und Linie in der Inhaltsbreite, wie die Bereiche mit Karussell auf zeit.de (.cp-area--headed-carousel).',
			options: {
				content: { label: 'Inhalt' },
				wide: { label: 'Seite', class: 'z-section--wide' },
				full: { label: 'Volle Breite', class: 'z-section--full' },
				bleed: { label: 'Randlos', class: 'z-section--bleed' }
			}
		},
		headingId: {
			type: 'text',
			default: 'abschnitt-1',
			description: 'id der Überschrift, auf die der Abschnitt verweist. Je Seite eindeutig.',
			internal: true
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [],
	related: ['page', 'grid'],
	provenance: {
		source:
			'zeit.de-Stylesheet centerpage.css (.cp-area, .headed-meta, Trennlinie main>*+*::before), lokale Kopie vom 2026-11-27; Klassen umbenannt in .z-section; Unterzeile (.headed-meta__kicker → .z-section__subtitle) nach gefolgteinhalte-seite.html, 30.11.2026'
	}
};
