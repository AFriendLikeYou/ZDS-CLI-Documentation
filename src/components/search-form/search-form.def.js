// @ts-check
// Zwei Formen. compact (Vorgabe) wie das Suchformular auf zeit.de (gespeicherte Suchseite und
// search.css, 29.11.2026): getönte Fläche, Feld und Lupe als ein Element (input action=search), Filter
// in zwei Aufklappern (filter-menu). open: Feld mit Beschriftung und Knopf „Suchen“, Filter offen als
// Gruppen (28.11.2026), für Formulare mit mehr Feldern wie die Archivsuche. Beide nur aus Bausteinen
// des Pakets; das Suchformular ordnet an und färbt die Fläche.
import { escapeHtml, instantiate, listItems } from '../../core/instantiate.js';
import button from '../button/button.def.js';
import checkbox from '../checkbox/checkbox.def.js';
import filterMenu from '../filter-menu/filter-menu.def.js';
import input from '../input/input.def.js';
import radio from '../radio/radio.def.js';

const indent = (/** @type {string} */ html, /** @type {number} */ tabs) =>
	html
		.split('\n')
		.map((l) => '\t'.repeat(tabs) + l)
		.join('\n');

/** Zeiträume und Typen wie auf zeit.de (Werte today, 24h … und article, gallery …). */
const RANGES = [
	['today', 'Heute'],
	['24h', '24 Stunden'],
	['7d', '7 Tage'],
	['30d', '30 Tage'],
	['1y', '1 Jahr']
];
const TYPES = [
	['article', 'Artikel'],
	['gallery', 'Fotostrecke'],
	['video', 'Video'],
	['author', 'Autorin/Autor'],
	['manualtopic', 'Themenseite']
];
const items = (/** @type {string[][]} */ list) => list.map(([v, l]) => `${l}=${v}`).join('|');

/** {id}, {placeholder} und {query} füllt instantiate danach mit den Texten. */
const OPEN_QUERY = [
	'\t<div class="z-search-form__query">',
	indent(
		instantiate(input, {
			id: '{id}',
			label: 'Suchbegriff',
			placeholder: '{placeholder}',
			value: '{query}',
			type: 'search',
			icon: true,
			hintText: 'Stichwort, Name oder Thema.',
			errorText: 'Bitte geben Sie einen Suchbegriff ein.'
		}),
		2
	),
	indent(instantiate(button, { type: 'submit', variant: 'primary', label: 'Suchen' }), 2),
	'\t</div>',
	''
].join('\n');

const OPEN_FILTERS = [
	'\t<div class="z-search-form__filters">',
	'\t\t<fieldset class="z-search-form__group">',
	'\t\t\t<legend class="z-search-form__legend">Zeitraum</legend>',
	...RANGES.map(([value, label]) => indent(instantiate(radio, { name: 'mode', value, label }), 3)),
	'\t\t</fieldset>',
	'\t\t<fieldset class="z-search-form__group">',
	'\t\t\t<legend class="z-search-form__legend">Typ</legend>',
	...TYPES.map(([, label]) => indent(instantiate(checkbox, { label, checked: true }), 3)),
	'\t\t</fieldset>',
	'\t</div>',
	''
].join('\n');

/** Vorgabe der zweiten Gruppe (Typ); eigene Gruppen mit groupLabel und groupItems. */
const GROUP_ITEMS = TYPES.map(([, l]) => l).join('; ');
/**
 * Offene Filter aus den Eigenschaften: Zeitraum als Auswahl (ranges) oder als zwei Jahresfelder (years),
 * zweite Gruppe mit eigener Überschrift und eigenen Häkchen (z. B. Ressorts). Aus dem A/B-Test vom
 * 30.11.2026: Agenten bauten Jahresfelder und Ressorts von Hand ein, und der Abstand fehlte.
 * @param {Record<string, any>} v
 */
const openFilters = (v) => {
	const id = String(v.id ?? 'search-query');
	const period =
		v.period === 'years'
			? [
					'\t\t\t<div class="z-grid z-grid--halves">',
					indent(
						instantiate(input, {
							id: `${id}-from`,
							label: 'von',
							type: 'number',
							placeholder: 'z. B. 1946'
						}),
						4
					),
					indent(
						instantiate(input, {
							id: `${id}-to`,
							label: 'bis',
							type: 'number',
							placeholder: 'z. B. 2026'
						}),
						4
					),
					'\t\t\t</div>'
				]
			: RANGES.map(([value, label]) =>
					indent(instantiate(radio, { name: 'mode', value, label }), 3)
				);
	const items = listItems(v.groupItems ?? GROUP_ITEMS).filter(Boolean);
	return [
		'\t<div class="z-search-form__filters">',
		'\t\t<fieldset class="z-search-form__group">',
		'\t\t\t<legend class="z-search-form__legend">Zeitraum</legend>',
		...period,
		'\t\t</fieldset>',
		'\t\t<fieldset class="z-search-form__group">',
		`\t\t\t<legend class="z-search-form__legend">${escapeHtml(String(v.groupLabel ?? 'Typ'))}</legend>`,
		...items.map((label) => indent(instantiate(checkbox, { label, checked: true }), 3)),
		'\t\t</fieldset>',
		'\t</div>',
		''
	].join('\n');
};
const COMPACT_QUERY = [
	'\t<div class="z-search-form__query">',
	indent(
		instantiate(input, {
			id: '{id}',
			label: 'Suchbegriff',
			hideLabel: true,
			placeholder: '{placeholder}',
			value: '{query}',
			type: 'search',
			action: 'search',
			hintText: 'Stichwort, Name oder Thema.',
			errorText: 'Bitte geben Sie einen Suchbegriff ein.'
		}),
		2
	),
	'\t</div>',
	''
].join('\n');

const COMPACT_FILTERS = [
	'\t<div class="z-search-form__filters">',
	indent(
		instantiate(filterMenu, {
			label: 'Datum eingrenzen',
			kind: 'radio',
			name: 'mode',
			items: items(RANGES),
			id: '{id}-date'
		}),
		2
	),
	indent(
		instantiate(filterMenu, {
			label: 'Typ eingrenzen',
			kind: 'checkbox',
			name: 'type',
			items: items(TYPES),
			checkedAll: true,
			id: '{id}-type'
		}),
		2
	),
	'\t</div>',
	''
].join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'search-form',
	name: 'Search Form',
	category: 'Formular',
	level: 'molecule',
	root: 'z-search-form',
	extraClasses: [
		'z-search-form__query',
		'z-search-form__filters',
		'z-search-form__group',
		'z-search-form__legend',
		'z-search-form--compact'
	],
	files: { css: 'search-form.css' },
	preview: 'fill',
	// Offene Filter mit Jahren oder eigener Gruppe; sonst bleiben die festen Filter aus filters.
	derive: (v) =>
		v.layout === 'open' &&
		v.filters !== 'none' &&
		(v.period === 'years' ||
			(v.groupLabel ?? 'Typ') !== 'Typ' ||
			(v.groupItems ?? GROUP_ITEMS) !== GROUP_ITEMS)
			? { filtersOpen: openFilters(v) }
			: {},
	template: [
		'<form class="z-search-form{classes}" role="search" aria-label="Suche">',
		'{queryBlock}{filterBlock}</form>'
	].join('\n'),
	props: {
		layout: {
			type: 'enum',
			default: 'compact',
			description:
				'compact: wie auf zeit.de, getönte Fläche, Feld mit Lupe als Knopf, Filter in Aufklappern „Datum eingrenzen“ und „Typ eingrenzen“. open: Feld mit sichtbarer Beschriftung und Knopf „Suchen“, Filter offen als Gruppen; für Formulare mit weiteren Feldern (Archiv).',
			// Ohne derive: Die Doku-Website rendert aus manifest.json, und JSON kennt keine Funktionen. Die
			// Filter hängen über einen zweiten Platzhalter an der Form ({filtersCompact} / {filtersOpen}).
			options: {
				compact: {
					label: 'Kompakt wie zeit.de',
					class: 'z-search-form--compact',
					vars: { queryBlock: COMPACT_QUERY, filterBlock: '{filtersCompact}' }
				},
				open: { label: 'Offen', vars: { queryBlock: OPEN_QUERY, filterBlock: '{filtersOpen}' } }
			}
		},
		filters: {
			type: 'enum',
			default: 'shown',
			description:
				'Filter unter dem Feld. shown (Mit Filtern): Zeitraum (eine Wahl) und Typ (mehrere). none (Ohne Filter): nur das Feld.',
			options: {
				shown: {
					label: 'Mit Filtern',
					vars: { filtersCompact: COMPACT_FILTERS, filtersOpen: OPEN_FILTERS }
				},
				none: { label: 'Ohne Filter', vars: { filtersCompact: '', filtersOpen: '' } }
			}
		},
		period: {
			type: 'enum',
			onlyWith: { layout: 'open' },
			default: 'ranges',
			description:
				'Nur bei layout=open: ranges (Zeiträume) als Auswahl von Heute bis 1 Jahr, wie auf zeit.de, oder years (Jahre von – bis) als zwei Jahresfelder „von“ und „bis“ nebeneinander, für das Archiv.',
			options: { ranges: { label: 'Zeiträume' }, years: { label: 'Jahre von – bis' } }
		},
		groupLabel: {
			type: 'text',
			onlyWith: { layout: 'open' },
			default: 'Typ',
			description: 'Nur bei layout=open: Überschrift der zweiten Filtergruppe, etwa „Ressort“.'
		},
		groupItems: {
			type: 'text',
			onlyWith: { layout: 'open' },
			list: ['Text'],
			legacyList: true,
			default: GROUP_ITEMS,
			description:
				'Nur bei layout=open: Häkchen der zweiten Gruppe als Liste, etwa ["Politik", "Wirtschaft"] oder „Politik; Wirtschaft; Kultur; Wissen“.'
		},
		query: {
			type: 'text',
			example: true,
			default: 'Atomkraft',
			description: 'Der eingegebene Suchbegriff (value). Leer lassen für ein leeres Feld.'
		},
		placeholder: {
			type: 'text',
			default: 'Suchbegriff eingeben',
			description: 'Platzhalter im leeren Feld. Ersetzt nicht die Beschriftung.'
		},
		id: {
			type: 'text',
			default: 'search-query',
			description:
				'id des Suchfelds (verbindet Beschriftung, Hinweis und Fehler; die Aufklapper hängen -date und -type an). Je Seite eindeutig.',
			internal: true
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		focus: {
			label: 'Focus',
			implemented: true,
			force: [':focus', ':focus-visible'],
			target: 'z-input__field',
			note: 'Fokus und Hover kommen von Input, Button, Radio, Checkbox und Filter Menu.'
		}
	},
	rules: [
		{
			id: 'search-form/role',
			fix: '<form class="z-search-form" role="search" aria-label="Suche">',
			level: 'warn',
			text: 'Das Suchformular ist ein <form role="search"> mit Namen; so finden Screenreader es als Suchbereich der Seite.',
			check: ({ byClass, line }) =>
				byClass('z-search-form')
					.filter(
						(el) =>
							el.tagName.toLowerCase() !== 'form' ||
							el.getAttribute('role') !== 'search' ||
							!el.getAttribute('aria-label')
					)
					.map((el) => ({
						rule: 'search-form/role',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: '.z-search-form ist kein <form role="search"> mit aria-label.',
						suggestion: '<form class="z-search-form" role="search" aria-label="Suche">'
					}))
		},
		{
			id: 'search-form/legend',
			fix: 'Jede Filtergruppe als <fieldset class="z-search-form__group"> mit <legend class="z-search-form__legend"> beschriften.',
			level: 'error',
			text: 'Jede Filtergruppe ist ein <fieldset> mit <legend>, die sagt, worum es geht („Zeitraum“, „Typ“).',
			check: ({ byClass, line }) =>
				byClass('z-search-form__group')
					.filter(
						(el) =>
							el.tagName.toLowerCase() !== 'fieldset' ||
							!el.querySelector('legend')?.textContent.trim()
					)
					.map((el) => ({
						rule: 'search-form/legend',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Filtergruppe ohne <fieldset> und <legend>.',
						suggestion:
							'Jede Filtergruppe als <fieldset class="z-search-form__group"> mit <legend class="z-search-form__legend"> beschriften.'
					}))
		},
		{
			id: 'search-form/filter-place',
			fix: 'Das Search Form (mit den Filtern) direkt über die Treffer setzen, beide untereinander in derselben section, ohne grid.',
			level: 'warn',
			text: 'Suche und Filter stehen über den Treffern: nicht in einer Spalte daneben (grid narrowWide oder wideNarrow) und nicht unter der Liste im selben Abschnitt.',
			check: ({ byClass, line, ancestor }) => {
				const hasClass = (/** @type {any} */ n, /** @type {string} */ c) =>
					(n.getAttribute?.('class') ?? '').split(/\s+/).includes(c);
				return byClass('z-search-form').flatMap((form) => {
					const grid = ancestor(
						form,
						(n) => hasClass(n, 'z-grid--narrow-wide') || hasClass(n, 'z-grid--wide-narrow')
					);
					const beside = grid
						?.querySelectorAll('.z-teaser')
						.some((t) => !ancestor(t, (n) => n === form));
					if (beside)
						return [
							{
								rule: 'search-form/filter-place',
								level: /** @type {const} */ ('warn'),
								line: line(form),
								message:
									'Filter in einer Spalte neben den Treffern: Auf dem Handy rutschen sie über oder unter die Liste.',
								suggestion:
									'Das grid auflösen: Search Form direkt über die Treffer (teaser layout=list) in dieselbe section.'
							}
						];
					const section = ancestor(form, (n) => hasClass(n, 'z-section'));
					const start = form.range?.[0] ?? 0;
					const above = section
						?.querySelectorAll('.z-teaser--list')
						.some((t) => (t.range?.[0] ?? Infinity) < start);
					return above
						? [
								{
									rule: 'search-form/filter-place',
									level: /** @type {const} */ ('warn'),
									line: line(form),
									message: 'Search Form unter den Treffern: Wer filtern will, sucht oben.',
									suggestion: 'Das Search Form vor die Treffer setzen, direkt unter den Seitenkopf.'
								}
							]
						: [];
				});
			}
		}
	],
	behavior: {
		entries: [
			{
				trigger: 'Klick auf „Datum eingrenzen“ oder „Typ eingrenzen“',
				effect:
					'Skript des Filter Menu: Liste auf oder zu, aria-expanded am Knopf (alles unter filter-menu)',
				source: 'beides'
			},
			{
				trigger: 'Taste Escape oder Klick außerhalb',
				effect: 'offene Filterliste schließt (Skript des Filter Menu)',
				source: 'beides',
				keys: ['Escape']
			},
			{
				trigger: 'Häkchen oder Radio geändert',
				effect:
					'Zähler am Filterknopf, Knopf zum Aktualisieren erscheint, „Zurücksetzen“ erscheint bei mindestens einer Wahl',
				source: 'zeit.de'
			},
			{
				trigger: '„Zurücksetzen“ (reset)',
				effect: 'alle Häkchen weg, Listen zu, das Formular wird abgeschickt',
				source: 'zeit.de'
			}
		],
		notHandled: ['Absenden ist das des Browsers; kein eigenes Skript für das Suchfeld']
	},
	related: ['input', 'filter-menu', 'button', 'radio', 'checkbox', 'search-counter'],
	anatomy: {
		parts: [
			{
				selector: '.z-search-form__query',
				label: 'Suchzeile',
				text: 'compact: Input mit action=search, Feld und Lupe als ein Element, Beschriftung versteckt. open: Input mit Lupe davor und Primary-Button, unten bündig.',
				properties: ['display', 'gap', 'align-items']
			},
			{
				selector: '.z-search-form__filters',
				label: 'Filter',
				text: 'compact: zwei Filter Menus nebeneinander. open: Gruppen nebeneinander, auf schmalen Bildschirmen untereinander.',
				properties: ['gap', 'margin-top']
			},
			{
				selector: '.z-search-form__legend',
				label: 'Gruppentitel',
				text: 'Nur in open: 14 px, fett, Text/100.',
				properties: ['font-size', 'color', 'margin-bottom']
			}
		]
	},
	provenance: {
		source:
			'Zusammengesetzt aus Input, Button, Radio und Checkbox (28.11.2026); Inhalte nach der gespeicherten Suchseite von zeit.de'
	}
};
