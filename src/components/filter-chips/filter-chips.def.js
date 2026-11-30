// @ts-check
// Markup nach der gespeicherten Seite „Ihre Merkliste“ von zeit.de (28.11.2026). Abweichungen des
// Pakets: Klassen statt Svelte-Kennungen am Radio, Hover ergänzt.
import { escapeHtml } from '../../core/instantiate.js';

/** Vorgabe wie auf zeit.de: Text mit Anzahl, eigener Wert nach =. Format wie items bei Filter Menu. */
const ITEMS = 'alle (28)=all|artikel (26)=artikel|audio (27)=audio|podcast (2)=podcast';

/** Wert aus dem Text, wie bei Filter Menu („Video (3)“ → video-3). */
const slug = (/** @type {string} */ s) =>
	s
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/ß/g, 'ss')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

/** Escaped und ohne geschweifte Klammern: Die Pillen laufen nicht über die Texte von instantiate. */
const safe = (/** @type {string} */ s) =>
	escapeHtml(s).replaceAll('{', '&#123;').replaceAll('}', '&#125;');

/** „Text=wert|…“ in Paare zerlegen. @param {unknown} list @returns {string[][]} */
const pairs = (list) =>
	String(list ?? '')
		.split('|')
		.map((x) => x.trim())
		.filter(Boolean)
		.map((entry) => entry.split('=').map((x) => x.trim()))
		.filter(([label]) => label)
		.map(([label, own]) => [label, own || slug(label)]);

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'filter-chips',
	name: 'Filter Chips',
	category: 'Formular',
	level: 'molecule',
	root: 'z-filter-chips',
	extraClasses: [
		'z-filter-chips--fadeout',
		'z-filter-chips__legend',
		'z-filter-chips__chip',
		'z-filter-chips__chip--active',
		'z-filter-chips__input'
	],
	files: { css: 'filter-chips.css', js: 'filter-chips.js' },
	preview: 'fill',
	exampleTexts: pairs(ITEMS).map(([label]) => label),
	template: [
		'<fieldset class="z-filter-chips{classes}">',
		'\t<legend class="z-filter-chips__legend">{legend}</legend>',
		'{chips}',
		'</fieldset>'
	].join('\n'),
	props: {
		selected: {
			type: 'enum',
			default: 'first',
			description:
				'Welche Pille gewählt ist: dunkel gefüllt. Auf zeit.de steht „alle“ vorn und ist zu Beginn gewählt. Eine andere Pille wählt checkedValue.',
			options: {
				first: { label: 'Erste gewählt' },
				second: { label: 'Zweite gewählt' }
			}
		},
		items: {
			type: 'text',
			example: true,
			default: ITEMS,
			description:
				'Pillen, getrennt mit |, wie items bei Filter Menu: Text mit Anzahl, eigener Wert nach = („audio (27)=audio“); ohne ihn entsteht er aus dem Text („Video (3)“ → video-3). Die Vorgabe sind Beispielzahlen der Merkliste; eigene setzen.'
		},
		checkedValue: {
			type: 'text',
			default: '',
			description:
				'Wert der gewählten Pille (etwa „audio“), wenn es weder die erste noch die zweite ist. Leer oder unbekannt: selected entscheidet.'
		},
		legend: {
			type: 'text',
			default: 'Gemerkte Inhalte mit Anzahl nach Kategorie gefiltert',
			description: 'Name der Gruppe für Screenreader (verstecktes legend): was gefiltert wird.'
		},
		name: {
			type: 'text',
			default: 'category',
			description: 'name der Radios; alle Pillen einer Gruppe teilen ihn.'
		}
	},
	derive: (v) => {
		const list = pairs(v.items);
		const own = list.findIndex(([, value]) => value === String(v.checkedValue ?? '').trim());
		const selected = own >= 0 ? own : v.selected === 'second' ? 1 : 0;
		return {
			chips: list
				.map(([label, value], i) =>
					i === selected
						? `\t<label class="z-filter-chips__chip z-filter-chips__chip--active"><input class="z-filter-chips__input" type="radio" name="{name}" value="${safe(value)}" checked> ${safe(label)}</label>`
						: `\t<label class="z-filter-chips__chip"><input class="z-filter-chips__input" type="radio" name="{name}" value="${safe(value)}"> ${safe(label)}</label>`
				)
				.join('\n')
		};
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-filter-chips__chip',
			values: { selected: 'second' },
			note: 'Erzwungen an der ersten, nicht gewählten Pille (Hover ergänzt das Paket).'
		},
		focus: {
			label: 'Focus',
			implemented: true,
			force: [':focus-within'],
			target: 'z-filter-chips__chip',
			note: 'Rahmen in focus-100 um die Pille, wenn ihr Radio den Fokus hat.'
		}
	},
	rules: [
		{
			id: 'filter-chips/active-sync',
			fix: 'z-filter-chips__chip--active genau an die Pille, deren Radio checked ist.',
			level: 'error',
			text: 'Die dunkle Pille (--active) ist die, deren Radio gewählt ist; sonst sehen Sehende einen anderen Filter als Screenreader.',
			check: ({ byClass, line }) =>
				byClass('z-filter-chips__chip').flatMap((chip) => {
					const active = chip.classList.contains('z-filter-chips__chip--active');
					const input = chip.querySelector('input');
					const checked = input ? input.hasAttribute('checked') : false;
					return active === checked
						? []
						: [
								{
									rule: 'filter-chips/active-sync',
									level: /** @type {const} */ ('error'),
									line: line(chip),
									message: `--active ist ${active ? 'gesetzt' : 'nicht gesetzt'}, das Radio ist ${checked ? '' : 'nicht '}gewählt.`,
									suggestion:
										'z-filter-chips__chip--active genau an die Pille, deren Radio checked ist.'
								}
							];
				})
		},
		{
			id: 'filter-chips/legend',
			fix: '<legend class="z-filter-chips__legend">…</legend> als erstes Kind, mit dem, was gefiltert wird.',
			level: 'error',
			text: 'Die Gruppe ist ein <fieldset> mit (verstecktem) <legend>, das sagt, was gefiltert wird.',
			check: ({ byClass, line }) =>
				byClass('z-filter-chips')
					.filter(
						(el) =>
							el.tagName.toLowerCase() !== 'fieldset' ||
							!el.querySelector('legend')?.textContent.trim()
					)
					.map((el) => ({
						rule: 'filter-chips/legend',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: '.z-filter-chips ohne <fieldset> und <legend>.',
						suggestion:
							'<legend class="z-filter-chips__legend">…</legend> als erstes Kind, mit dem, was gefiltert wird.'
					}))
		}
	],
	behavior: {
		entries: [
			{
				trigger: 'Wahl einer Pille (Radio, Klick oder Pfeiltasten)',
				effect: 'z-filter-chips__chip--active wandert zur gewählten Pille',
				source: 'paket'
			},
			{
				trigger: 'Waagerecht scrollen',
				effect:
					'Ausblenden am rechten Rand (--fadeout) nur, solange die Reihe weiter scrollen kann',
				source: 'paket'
			}
		],
		notHandled: [
			'Filtert nichts: Inhalte nach der Wahl ein- und ausblenden (Ereignis change am Radio) muss die Seite selbst'
		]
	},
	related: ['radio', 'button-group', 'tag'],
	anatomy: {
		parts: [
			{
				selector: '.z-filter-chips__chip--active',
				label: 'Gewählte Pille',
				text: 'Dunkel gefüllt (text-100), helle Schrift.',
				properties: ['background-color', 'color']
			},
			{
				selector: '.z-filter-chips__chip:not(.z-filter-chips__chip--active)',
				css: '.z-filter-chips__chip',
				label: 'Pille',
				text: 'Grau (background-10), 14 px, voll gerundet; Wort und Anzahl in Klammern.',
				properties: ['background-color', 'border-radius', 'font-size', 'padding']
			},
			{
				selector: '.z-filter-chips',
				label: 'Reihe',
				text: 'Mittig, solange sie passt; sonst waagrecht scrollbar, das Ende blendet aus.',
				properties: ['gap', 'overflow-x', 'padding']
			}
		]
	},
	provenance: {
		source:
			'Stylesheet der Merkliste von zeit.de (3.Bnpi8Utl.css) und gespeicherte Seite „Ihre Merkliste“, beides vom 2026-11-28'
	}
};
