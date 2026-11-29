// @ts-check
// Zusammengesetzt aus Input, Button, Radio und Checkbox des Pakets (28.11.2026). Inhalte (Zeiträume,
// Typen) und Aufbau nach der gespeicherten Suchseite von zeit.de; deren eigenes Formular-CSS
// (search.css, älter als das ZDS) ist bewusst nicht mehr übernommen.
import { instantiate } from '../../core/instantiate.js';
import button from '../button/button.def.js';
import checkbox from '../checkbox/checkbox.def.js';
import input from '../input/input.def.js';
import radio from '../radio/radio.def.js';

/** Die Bausteine entstehen über instantiate wie überall; {…} füllt danach das Suchformular. */
const QUERY = instantiate(input, {
	id: '{id}',
	label: 'Suchbegriff',
	placeholder: '{placeholder}',
	value: '{query}',
	type: 'search',
	icon: true,
	hintText: 'Stichwort, Name oder Thema.',
	errorText: 'Bitte gib einen Suchbegriff ein.'
});
const SUBMIT = instantiate(button, { type: 'submit', variant: 'primary', label: 'Suchen' });

const indent = (/** @type {string} */ html, /** @type {number} */ tabs) =>
	html
		.split('\n')
		.map((l) => '\t'.repeat(tabs) + l)
		.join('\n');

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

const FILTERS = [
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

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'search-form',
	name: 'Search Form',
	category: 'Formular',
	root: 'z-search-form',
	extraClasses: [
		'z-search-form__query',
		'z-search-form__filters',
		'z-search-form__group',
		'z-search-form__legend'
	],
	files: { css: 'search-form.css' },
	preview: 'fill',
	template: [
		'<form class="z-search-form{classes}" role="search" aria-label="Suche">',
		'\t<div class="z-search-form__query">',
		indent(QUERY, 2),
		indent(SUBMIT, 2),
		'\t</div>',
		'{filterBlock}</form>'
	].join('\n'),
	props: {
		filters: {
			type: 'enum',
			default: 'shown',
			description:
				'Filter unter dem Feld: Zeitraum als Radios, Typ als Checkboxen. Ohne Filter bleibt nur Feld und Knopf.',
			options: {
				shown: { label: 'Mit Filtern', vars: { filterBlock: FILTERS } },
				none: { label: 'Ohne Filter', vars: { filterBlock: '' } }
			}
		},
		query: {
			type: 'text',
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
				'id des Suchfelds (verbindet Beschriftung, Hinweis und Fehler). Je Seite eindeutig.',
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
			note: 'Fokus und Hover kommen von Input, Button, Radio und Checkbox.'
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
		}
	],
	related: ['input', 'button', 'radio', 'checkbox', 'search-counter'],
	anatomy: {
		parts: [
			{
				selector: '.z-search-form__query',
				label: 'Suchzeile',
				text: 'Input (Suchfeld mit Lupe) und Primary-Button nebeneinander, unten bündig.',
				properties: ['display', 'gap', 'align-items']
			},
			{
				selector: '.z-search-form__filters',
				label: 'Filter',
				text: 'Gruppen nebeneinander, auf schmalen Bildschirmen untereinander.',
				properties: ['gap', 'margin-top']
			},
			{
				selector: '.z-search-form__legend',
				label: 'Gruppentitel',
				text: 'Wie die Beschriftung des Inputs: 14 px, text-70.',
				properties: ['font-size', 'color', 'margin-bottom']
			}
		]
	},
	provenance: {
		source:
			'Zusammengesetzt aus Input, Button, Radio und Checkbox (28.11.2026); Inhalte nach der gespeicherten Suchseite von zeit.de'
	}
};
