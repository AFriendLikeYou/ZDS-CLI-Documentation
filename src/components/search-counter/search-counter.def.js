// @ts-check
// Markup nach der gespeicherten Suchseite von zeit.de (27.11.2026). Abweichung des Pakets:
// aria-current an der gewählten Sortierung.
import { headingLevel } from '../heading-level.js';

const link = (
	/** @type {string} */ label,
	/** @type {string} */ sort,
	/** @type {boolean} */ marked
) =>
	marked
		? `\t\t<a class="z-search-counter__link z-search-counter__link--marked" href="?q={query}&amp;sort=${sort}" aria-current="true">${label}</a>`
		: `\t\t<a class="z-search-counter__link" href="?q={query}&amp;sort=${sort}">${label}</a>`;

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'search-counter',
	name: 'Search Counter',
	category: 'Navigation',
	level: 'molecule',
	root: 'z-search-counter',
	extraClasses: [
		'z-search-counter__hits',
		'z-search-counter__label',
		'z-search-counter__link',
		'z-search-counter__link--marked'
	],
	files: { css: 'search-counter.css' },
	preview: 'fill',
	template: [
		'<div class="z-search-counter{classes}">',
		'\t<{headingLevel} class="z-search-counter__hits">{hits} Suchergebnisse für »{query}«</{headingLevel}>',
		'\t<nav aria-labelledby="{id}">',
		'\t\t<span id="{id}" class="z-search-counter__label">Sortieren nach</span>',
		'{links}',
		'\t</nav>',
		'</div>'
	].join('\n'),
	props: {
		sort: {
			type: 'enum',
			default: 'recent',
			description:
				'Die gewählte Sortierung, recent (Aktualität) oder relevance (Relevanz): unterstrichen und in voller Textfarbe.',
			options: {
				recent: {
					label: 'Aktualität',
					vars: {
						links: [link('Aktualität', 'aktuell', true), link('Relevanz', 'relevanz', false)].join(
							'\n'
						)
					}
				},
				relevance: {
					label: 'Relevanz',
					vars: {
						links: [link('Aktualität', 'aktuell', false), link('Relevanz', 'relevanz', true)].join(
							'\n'
						)
					}
				}
			}
		},
		hits: {
			type: 'text',
			example: true,
			default: '25',
			description: 'Zahl der Treffer, mit Tausenderpunkt (26.461).'
		},
		headingLevel: headingLevel(
			'h2',
			'Ebene der Trefferzeile: h2 direkt unter der Seitenüberschrift der Suche, h3 unter einem weiteren Bereichstitel.'
		),
		query: {
			type: 'text',
			example: true,
			default: 'Atomkraft',
			description:
				'Der gesuchte Begriff, wie eingegeben. Der Baustein setzt „… Suchergebnisse für »…«“ darum und hängt ihn an die Sortier-Links (?q=…); keine Anführungszeichen eintragen.'
		},
		id: {
			type: 'text',
			default: 'z-search-counter-label',
			description:
				'id der Beschriftung „Sortieren nach“, die die Navigation benennt. Je Seite eindeutig.',
			internal: true
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-search-counter__link',
			values: { sort: 'relevance' },
			note: 'Erzwungen an der nicht gewählten Sortierung.'
		}
	},
	rules: [
		{
			id: 'search-counter/one-marked',
			fix: 'Einem Link z-search-counter__link--marked und aria-current="true" geben.',
			level: 'error',
			text: 'Genau eine Sortierung ist gewählt: --marked und aria-current="true" an demselben Link.',
			check: ({ byClass, line }) =>
				byClass('z-search-counter').flatMap((el) => {
					const marked = el.querySelectorAll('.z-search-counter__link--marked');
					const ok = marked.length === 1 && marked[0].getAttribute('aria-current') === 'true';
					return ok
						? []
						: [
								{
									rule: 'search-counter/one-marked',
									level: /** @type {const} */ ('error'),
									line: line(el),
									message: `${marked.length} Sortierungen markiert oder aria-current fehlt.`,
									suggestion:
										'Einem Link z-search-counter__link--marked und aria-current="true" geben.'
								}
							];
				})
		}
	],
	related: ['search-form', 'pager', 'button-group'],
	anatomy: {
		parts: [
			{
				selector: '.z-search-counter__hits',
				label: 'Trefferzahl',
				text: 'Überschrift in 24 px: Zahl und Suchbegriff in »Guillemets«.',
				properties: ['font-size']
			},
			{
				selector: '.z-search-counter__link--marked',
				label: 'Gewählte Sortierung',
				text: 'Volle Textfarbe, unterstrichen mit einer Linie in Textfarbe.',
				properties: ['color', 'border-bottom']
			},
			{
				selector: '.z-search-counter__link:not(.z-search-counter__link--marked)',
				css: '.z-search-counter__link',
				label: 'Andere Sortierung',
				text: 'Gedämpft (text-55), 12 px.',
				properties: ['color', 'font-size', 'margin-left']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (search.css, Block .search-counter) und gespeicherte Suchseite, beides vom 2026-11-27'
	}
};
