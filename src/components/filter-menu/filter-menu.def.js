// @ts-check
// Markup nach der gespeicherten Suchseite von zeit.de (29.11.2026): .search-range mit Knopf
// „Datum eingrenzen“ / „Typ eingrenzen“ und aufklappender Liste. Abweichungen des Pakets: Klassen auf
// z-, die Liste aus Radio und Checkbox des Pakets (size=small), Chevron aus dem Sprite, aria-expanded
// und aria-controls am Knopf (zeit.de hat beides nicht).
import { instantiate, listEntries } from '../../core/instantiate.js';
import checkbox from '../checkbox/checkbox.def.js';
import radio from '../radio/radio.def.js';

/** Werte für die Liste: aus dem Text ein kurzer Schlüssel („24 Stunden“ → „24-stunden“). */
const slug = (/** @type {string} */ s) =>
	s
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/ß/g, 'ss')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'filter-menu',
	name: 'Filter Menu',
	category: 'Formular',
	level: 'molecule',
	root: 'z-filter-menu',
	extraClasses: ['z-filter-menu__button', 'z-filter-menu__icon', 'z-filter-menu__panel'],
	files: { css: 'filter-menu.css', js: 'filter-menu.js' },
	template: [
		'<fieldset class="z-filter-menu{classes}">',
		'\t<legend class="visually-hidden">{label}</legend>',
		'\t<button type="button" class="z-filter-menu__button" aria-expanded="{expanded}" aria-controls="{id}">{label}<svg class="svg-symbol z-icon z-icon-stroke z-filter-menu__icon" aria-hidden="true"><use href="#svg-chevron-down"></use></svg></button>',
		'\t<div class="z-filter-menu__panel" id="{id}">',
		'{list}\t</div>',
		'</fieldset>'
	].join('\n'),
	props: {
		label: {
			type: 'text',
			default: 'Datum eingrenzen',
			description:
				'Beschriftung des Knopfs; sagt, was eingegrenzt wird („Datum eingrenzen“, „Typ eingrenzen“). Steht zugleich als verstecktes legend der Gruppe.'
		},
		kind: {
			type: 'enum',
			default: 'radio',
			description:
				'radio: genau eine Wahl (Zeitraum). checkbox: mehrere zugleich (Typen), auf zeit.de zu Beginn alle gesetzt.',
			options: { radio: { label: 'Eine Wahl' }, checkbox: { label: 'Mehrere' } }
		},
		items: {
			type: 'text',
			list: ['Text', 'Wert'],
			legacyList: true,
			default: 'Heute|today; 24 Stunden|24h; 7 Tage|7d; 30 Tage|30d; 1 Jahr|1y',
			description:
				'Einträge als Liste, je Eintrag Text und eigener Wert ([["24 Stunden", "24h"], …] oder „24 Stunden|24h; …“); ohne eigenen Wert entsteht er aus dem Text („24 Stunden“ → 24-stunden).'
		},
		name: {
			type: 'text',
			default: 'mode',
			description: 'name der Radios oder Checkboxen; alle Einträge einer Liste teilen ihn.'
		},
		checkedAll: {
			type: 'boolean',
			onlyWith: { kind: 'checkbox' },
			default: false,
			description:
				'Alle Einträge gesetzt, wie die Typen auf zeit.de („Artikel, Fotostrecke, Video …“). Nur mit kind=checkbox.'
		},
		open: {
			type: 'boolean',
			default: false,
			description:
				'Geöffnet ausliefern, für Vorschau und Doku. Auf Seiten geschlossen lassen; filter-menu.js klappt die Liste beim Klick auf.',
			class: 'z-filter-menu--open',
			vars: { expanded: ['false', 'true'] }
		},
		id: {
			type: 'text',
			default: 'filter-menu-date',
			description: 'id der Liste, verbindet sie mit dem Knopf (aria-controls). Je Seite eindeutig.',
			internal: true
		}
	},
	derive: (v) => {
		const kind = v.kind === 'checkbox' ? checkbox : radio;
		const list = listEntries(v.items)
			.filter(([label]) => label)
			.map(([label, own]) => [label, own || slug(label)])
			.map(([label, value]) =>
				instantiate(kind, {
					size: 'small',
					label,
					name: String(v.name),
					value,
					...(kind === checkbox
						? { checked: v.checkedAll === true || v.checkedAll === 'true' }
						: {})
				})
			);
		return { list: list.map((l) => `\t\t${l}\n`).join('') };
	},
	preview: 'fill',
	states: {
		default: { label: 'Zu', implemented: true },
		open: { label: 'Offen', implemented: true, values: { open: true } },
		focus: {
			label: 'Fokus',
			implemented: true,
			force: [':focus', ':focus-visible'],
			target: 'z-filter-menu__button'
		}
	},
	rules: [
		{
			id: 'filter-menu/expanded',
			level: 'error',
			text: 'Der Knopf trägt aria-expanded und aria-controls mit der id der Liste; filter-menu.js hält aria-expanded aktuell.',
			fix: 'aria-expanded="false" und aria-controls="<id der Liste>" am .z-filter-menu__button ergänzen.',
			check: ({ byClass, line }) =>
				byClass('z-filter-menu__button')
					.filter((el) => !el.getAttribute('aria-expanded') || !el.getAttribute('aria-controls'))
					.map((el) => ({
						rule: 'filter-menu/expanded',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message:
							'Aufklapp-Knopf ohne aria-expanded oder aria-controls: Screenreader sagen nicht, ob die Liste offen ist.',
						suggestion:
							'aria-expanded="false" und aria-controls="<id der Liste>" ergänzen (zds render filter-menu setzt beides).'
					}))
		}
	],
	anatomy: {
		parts: [
			{
				selector: '.z-filter-menu__button',
				label: 'Knopf',
				text: '10rem breit, 12 px, Rand Border/100, Radius 4; die Schrift ist leise (Text/55) wie auf zeit.de.',
				properties: ['width', 'font-size', 'border', 'border-radius', 'color']
			},
			{
				selector: '.z-filter-menu__panel',
				label: 'Liste',
				text: 'Radios oder Checkboxen in klein, unter dem Knopf; mit Skript schwebt sie über dem Inhalt darunter.',
				properties: ['background-color', 'border', 'padding']
			}
		]
	},
	behavior: {
		entries: [
			{
				trigger: 'Klick auf den Knopf .z-filter-menu__button',
				effect:
					'Liste klappt auf oder zu: Klasse z-filter-menu--open an der Wurzel, aria-expanded am Knopf',
				source: 'beides'
			},
			{
				trigger: 'Taste Enter oder Leertaste auf dem Knopf',
				effect: 'wie Klick (ein <button>, das Skript hört auf click)',
				source: 'beides',
				keys: ['Enter', ' ']
			},
			{
				trigger: 'Eine Liste öffnet, eine andere ist offen',
				effect: 'die andere schließt (immer nur eine offen)',
				source: 'beides'
			},
			{
				trigger: 'Taste Escape',
				effect: 'alle Listen schließen',
				source: 'beides',
				keys: ['Escape']
			},
			{
				trigger: 'Taste Escape',
				effect: 'Fokus zurück an den Knopf der offenen Liste',
				source: 'paket',
				keys: ['Escape']
			},
			{
				trigger: 'Klick außerhalb des Filter Menu',
				effect: 'alle Listen schließen',
				source: 'beides'
			},
			{
				trigger: 'Skript geladen',
				effect: 'Klasse js am <html>; erst damit ist die Liste zu, ohne Skript bleibt sie sichtbar',
				source: 'paket'
			},
			{
				trigger: 'Häkchen oder Radio geändert',
				effect: 'Zähler am Knopf zeigt, wie viele gewählt sind; bei 0 ausgeblendet',
				source: 'zeit.de'
			}
		],
		notHandled: [
			'kein Schließen bei Fokusverlust: Tab aus der Liste lässt sie offen',
			'keine Pfeiltasten zwischen Knöpfen (in der Liste nur die des Browsers für Radios)'
		]
	},
	related: ['search-form', 'radio', 'checkbox', 'popover'],
	provenance: {
		source:
			'Gespeicherte Suchseite von zeit.de und search.css (29.11.2026): .search-range, .search-range__button, .search-range__extend'
	}
};
