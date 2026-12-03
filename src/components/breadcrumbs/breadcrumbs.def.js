// @ts-check
// Markup nach der gespeicherten Artikelseite von zeit.de (28.11.2026). Abweichung des Pakets:
// aria-current="page" an der letzten Stufe, ohne Schema.org-Attribute.
import { headingLevel } from '../heading-level.js';

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'breadcrumbs',
	name: 'Breadcrumbs',
	category: 'Navigation',
	level: 'molecule',
	root: 'z-breadcrumbs',
	extraClasses: ['z-breadcrumbs__list', 'z-breadcrumbs__item', 'z-breadcrumbs__link'],
	files: { css: 'breadcrumbs.css' },
	preview: 'fill',
	template: [
		'<nav class="z-breadcrumbs{classes}" aria-labelledby="{id}">',
		'\t<{headingLevel} id="{id}" class="visually-hidden">Navigationspfad</{headingLevel}>',
		'\t<ul class="z-breadcrumbs__list">',
		'\t\t<li class="z-breadcrumbs__item"><a class="z-breadcrumbs__link" href="{homeHref}">{home}</a></li>',
		'{sectionItem}\t\t<li class="z-breadcrumbs__item"><span aria-current="page">{current}</span></li>',
		'\t</ul>',
		'</nav>'
	].join('\n'),
	props: {
		levels: {
			type: 'enum',
			default: 'three',
			description:
				'Drei Stufen (three) auf Artikeln (Startseite / Ressort / Artikel), zwei (two) auf Ressort- und Übersichtsseiten (Startseite / Ressort; current ist dann das Ressort).',
			options: {
				three: {
					label: 'Drei Stufen',
					vars: {
						sectionItem:
							'\t\t<li class="z-breadcrumbs__item"><a class="z-breadcrumbs__link" href="{sectionHref}">{section}</a></li>\n'
					}
				},
				two: { label: 'Zwei Stufen', vars: { sectionItem: '' } }
			}
		},
		home: {
			type: 'text',
			// Fester Text von zeit.de, kein Beispiel.
			example: false,
			default: 'Aktuelle Nachrichten',
			description:
				'Die erste Stufe. Auf zeit.de immer „Aktuelle Nachrichten“; nur für andere Auftritte ändern, etwa „Startseite“ oder „Archiv“.'
		},
		homeHref: {
			type: 'text',
			default: 'https://www.zeit.de/index',
			description: 'Adresse der ersten Stufe home (https://… oder Pfad), meist die Startseite.'
		},
		section: {
			type: 'text',
			example: true,
			onlyWith: { levels: 'three' },
			default: 'Wirtschaft',
			description: 'Die mittlere Stufe: Ressort oder Bereich. Nur bei drei Stufen.'
		},
		sectionHref: {
			type: 'text',
			example: true,
			default: 'https://www.zeit.de/wirtschaft',
			description:
				'Adresse der mittleren Stufe section (https://… oder Pfad), meist die Ressortseite; nur bei levels=three sichtbar.'
		},
		current: {
			type: 'text',
			example: true,
			default: 'Luxusmarke: Gucci wagt das Unglaubliche',
			description:
				'Die aktuelle Seite, ohne Link: auf Artikeln Kicker und Titel, auf Ressortseiten der Name des Ressorts.'
		},
		headingLevel: headingLevel(
			'h3',
			'Ebene der versteckten Überschrift „Navigationspfad“, die die Navigation benennt: h3 wie auf zeit.de; h2, wenn der Pfad direkt unter der Seitenüberschrift steht und keine h2 darüber hat.'
		),
		id: {
			type: 'text',
			default: 'breadcrumbs-title',
			description:
				'id der versteckten Überschrift, die die Navigation benennt. Je Seite eindeutig.',
			internal: true
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-breadcrumbs__link'
		}
	},
	rules: [
		{
			id: 'breadcrumbs/current',
			fix: 'Die letzte Stufe als <span aria-current="page"> schreiben, nicht als Link.',
			level: 'warn',
			text: 'Die letzte Stufe ist die aktuelle Seite: kein Link, mit aria-current="page".',
			check: ({ byClass, line }) =>
				byClass('z-breadcrumbs__list').flatMap((list) => {
					const items = list.querySelectorAll('.z-breadcrumbs__item');
					const last = items[items.length - 1];
					if (!last) return [];
					return last.querySelector('a') || !last.querySelector('[aria-current="page"]')
						? [
								{
									rule: 'breadcrumbs/current',
									level: /** @type {const} */ ('warn'),
									line: line(last),
									message: 'Letzte Stufe ist ein Link oder ohne aria-current="page".',
									suggestion:
										'Die letzte Stufe als <span aria-current="page"> schreiben, nicht als Link.'
								}
							]
						: [];
				})
		}
	],
	related: ['header', 'article-tags'],
	anatomy: {
		parts: [
			{
				selector: '.z-breadcrumbs__item',
				target: 'after',
				label: 'Trenner',
				text: 'Schrägstrich mit Abstand, per CSS.',
				properties: ['margin']
			},
			{
				selector: '.z-breadcrumbs__link',
				label: 'Stufe',
				text: 'Gedämpft (text-55), im Hover volle Textfarbe.',
				properties: ['color']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (breadcrumbs.css) und gespeicherte Artikelseite, beides vom 2026-11-28'
	},
	// Figma: Komponenten-Set „Breadcrumb“ in der ZDS-Library
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=776-1203'
	}
};
