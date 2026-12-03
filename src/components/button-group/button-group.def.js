// @ts-check
// Markup nach gespeicherten Seiten von zeit.de (27.11.2026): der Umschalter „Erscheinungsbild“ im
// Menü (Buttons) und die Umschaltung auf der Schlagzeilen-Seite (Links). Die Klasse --active setzt dort
// ein Skript; aria-pressed (Buttons) und aria-current (Links) ergänzt das Paket.
import { escapeHtml, listEntries } from '../../core/instantiate.js';

/** Vorgabe der Buttons: der Umschalter „Erscheinungsbild“ (Text, Wert). */
const ITEMS = [
	['Automatisch', ''],
	['Hell', 'light'],
	['Dunkel', 'dark']
];

/** Escaped und ohne geschweifte Klammern: Die Teile laufen nicht über die Texte von instantiate. */
const safe = (/** @type {string} */ s) =>
	escapeHtml(s).replaceAll('{', '&#123;').replaceAll('}', '&#125;');

/** Teile als Buttons; der aktive trägt --active am <li> und aria-pressed am Button. */
const items = (/** @type {string[][]} */ list, /** @type {number} */ active) =>
	list
		.map(([label, value], i) =>
			i === active
				? `\t<li class="z-button-group__item z-button-group__item--active"><button type="button" class="z-button-group__button" value="${safe(value ?? '')}" aria-pressed="true">${safe(label)}</button></li>`
				: `\t<li class="z-button-group__item"><button type="button" class="z-button-group__button" value="${safe(value ?? '')}" aria-pressed="false">${safe(label)}</button></li>`
		)
		.join('\n');

const LINKS = [
	['Alle Schlagzeilen', 'https://www.zeit.de/news/index'],
	['Die wichtigsten Nachrichten', 'https://www.zeit.de/news/nachrichten']
];

/** Navigation zwischen Seiten: der aktive Teil ist die aktuelle Seite (span mit aria-current), die anderen Links. */
const links = (/** @type {string[][]} */ list, /** @type {number} */ active) =>
	list
		.map(([label, href], i) =>
			i === active
				? `\t\t<li class="z-button-group__item z-button-group__item--active"><span class="z-button-group__button" aria-current="page">${safe(label)}</span></li>`
				: `\t\t<li class="z-button-group__item"><a class="z-button-group__button" href="${safe(href ?? '')}">${safe(label)}</a></li>`
		)
		.join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'button-group',
	name: 'Button Group',
	category: 'Navigation',
	level: 'molecule',
	root: 'z-button-group',
	extraClasses: ['z-button-group__item', 'z-button-group__item--active', 'z-button-group__button'],
	files: { css: 'button-group.css', js: 'button-group.js' },
	template: '{list}',
	// Gewählt ist der Teil, dessen Wert oder Text selected nennt, sonst der an Position selected (1 = erster).
	derive: (v) => {
		const own = listEntries(v.items).filter(([label]) => label);
		const pick = (/** @type {string[][]} */ list) => {
			const wanted = String(v.selected ?? '').trim();
			const byName = list.findIndex(
				([label, value]) => wanted !== '' && (value === wanted || label === wanted)
			);
			if (byName >= 0) return byName;
			const n = /^\d+$/.test(wanted) ? Number(wanted) - 1 : 0;
			return n >= 0 && n < list.length ? n : 0;
		};
		const buttons = own.length ? own : ITEMS;
		const pages = own.length ? own : LINKS;
		return {
			buttonItems: items(buttons, pick(buttons)),
			linkItems: links(pages, pick(pages))
		};
	},
	props: {
		items: {
			type: 'text',
			list: ['Text', 'Wert'],
			default: '',
			description:
				'Die Teile als Liste, je Eintrag Text und Wert: bei Buttons der value ([["Hell", "light"], …] oder „Hell|light; Dunkel|dark“), bei Links die Adresse. Leer: der Umschalter „Automatisch / Hell / Dunkel“ (Buttons) bzw. „Alle Schlagzeilen / Die wichtigsten Nachrichten“ (Links).'
		},
		selected: {
			type: 'text',
			valueAliases: { first: '1', second: '2' },
			default: '1',
			description:
				'Welcher Teil gewählt ist: sein Wert oder Text („light“, „Hell“) oder seine Position (1 = erster). Er steht weiß auf der getönten Leiste.'
		},
		element: {
			type: 'enum',
			default: 'button',
			description:
				'Buttons (button): Umschalter auf derselben Seite (aria-pressed), etwa das Erscheinungsbild. Links (link): Navigation zwischen Seiten (aria-current="page" am aktiven Teil), etwa „Alle Schlagzeilen / Die wichtigsten Nachrichten“; dann in einem <nav>.',
			options: {
				button: {
					label: 'Buttons',
					vars: {
						list: '<ul class="z-button-group{classes}" aria-label="{label}">\n{buttonItems}\n</ul>'
					}
				},
				link: {
					label: 'Links',
					vars: {
						list: '<nav aria-label="{label}">\n\t<ul class="z-button-group{classes}">\n{linkItems}\n\t</ul>\n</nav>'
					}
				}
			}
		},
		label: {
			type: 'text',
			default: 'Erscheinungsbild',
			description:
				'Wonach umgeschaltet wird — für Screenreader (aria-label an der Liste, bei Links am <nav>).'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-button-group__button',
			values: { selected: '2' },
			note: 'Erzwungen am ersten, nicht gewählten Teil. Der Trennstrich daneben verschwindet.'
		},
		focus: {
			label: 'Focus',
			implemented: true,
			force: [':focus'],
			target: 'z-button-group__button',
			values: { selected: '2' },
			note: 'zeit.de zeigt den Fokus wie den Hover (dunklere Fläche), ohne eigenen Rahmen.'
		}
	},
	rules: [
		{
			id: 'button-group/link-current',
			fix: 'Den aktiven Teil als <span class="z-button-group__button" aria-current="page"> schreiben, die anderen als Links.',
			level: 'error',
			text: 'In der Link-Fassung ist der aktive Teil die aktuelle Seite: kein Link, sondern ein span mit aria-current="page".',
			check: ({ byClass, line }) =>
				byClass('z-button-group__item--active')
					.filter((item) => !item.querySelector('button'))
					.filter((item) => item.querySelector('a') || !item.querySelector('[aria-current="page"]'))
					.map((item) => ({
						rule: 'button-group/link-current',
						level: /** @type {const} */ ('error'),
						line: line(item),
						message: 'Aktiver Teil ist ein Link oder ohne aria-current="page".',
						suggestion:
							'Den aktiven Teil als <span class="z-button-group__button" aria-current="page"> schreiben, die anderen als Links.'
					}))
		},
		{
			id: 'button-group/pressed-sync',
			fix: 'Beides gemeinsam setzen.',
			level: 'error',
			text: 'Der gewählte Teil trägt --active am <li> und aria-pressed="true" am Button; alle anderen aria-pressed="false".',
			check: ({ byClass, line }) =>
				byClass('z-button-group__item').flatMap((item) => {
					const button = item.querySelector('button.z-button-group__button');
					if (!button) return [];
					const active = item.classList.contains('z-button-group__item--active');
					const pressed = button.getAttribute('aria-pressed') === 'true';
					return active === pressed
						? []
						: [
								{
									rule: 'button-group/pressed-sync',
									level: /** @type {const} */ ('error'),
									line: line(item),
									message: `--active ist ${active ? 'gesetzt' : 'nicht gesetzt'}, aria-pressed sagt "${button.getAttribute('aria-pressed')}".`,
									suggestion: 'Beides gemeinsam setzen.'
								}
							];
				})
		},
		{
			id: 'button-group/one-active',
			fix: 'Genau einem <li> die Klasse z-button-group__item--active geben.',
			level: 'error',
			text: 'Genau ein Teil ist gewählt.',
			check: ({ byClass, line }) =>
				byClass('z-button-group')
					.filter((el) => el.querySelectorAll('.z-button-group__item--active').length !== 1)
					.map((el) => ({
						rule: 'button-group/one-active',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: `${el.querySelectorAll('.z-button-group__item--active').length} Teile gewählt.`,
						suggestion: 'Genau einem <li> die Klasse z-button-group__item--active geben.'
					}))
		}
	],
	behavior: {
		entries: [
			{
				trigger:
					'Klick auf einen Knopf im Umschalter „Erscheinungsbild“ (Liste mit data-color-scheme-toggle, im Nutzermenü des Kopfs)',
				effect:
					'Klasse color-scheme-light oder color-scheme-dark am <html> (leer = System, keine Klasse), gespeichert in localStorage unter color-scheme; Ereignis colorscheme am window',
				source: 'beides'
			},
			{
				trigger: 'Klick auf einen Knopf im Umschalter „Erscheinungsbild“',
				effect:
					'das Listenelement des Knopfs bekommt z-button-group__item--active, die anderen verlieren es',
				source: 'beides'
			},
			{
				trigger: 'Klick auf einen Knopf im Umschalter „Erscheinungsbild“',
				effect: 'aria-pressed="true" am gewählten Knopf, "false" an den anderen',
				source: 'paket'
			},
			{
				trigger: 'Seite geladen',
				effect: 'gespeichertes Farbschema wird gesetzt und im Umschalter markiert',
				source: 'beides'
			},
			{
				trigger: '<html> trägt data-color-scheme="light" oder "dark"',
				effect: 'die Seite gibt das Schema vor, der Umschalter tut nichts',
				source: 'beides'
			},
			{
				trigger: 'Seite geladen, localStorage nicht verfügbar',
				effect: 'der Umschalter wird entfernt',
				source: 'zeit.de'
			}
		],
		notHandled: [
			'Gruppen ohne data-color-scheme-toggle (andere Umschalter, die Link-Fassung) haben kein Skript: --active und aria-pressed setzt die Seite',
			'keine Pfeiltasten'
		]
	},
	related: ['button', 'text-button'],
	anatomy: {
		parts: [
			{
				selector: '.z-button-group__item',
				label: 'Leiste',
				text: 'Getönte Fläche (background-10); außen gerundet, innen gerade.',
				properties: ['background', 'border', 'border-radius']
			},
			{
				selector: '.z-button-group__item--active .z-button-group__button',
				label: 'Gewählter Teil',
				text: 'Weiße Fläche, volle Textfarbe.',
				properties: ['background', 'color']
			},
			{
				selector: '.z-button-group__item:not(:first-child)',
				css: '.z-button-group__item',
				target: 'before',
				label: 'Trennstrich',
				text: '8 px hoch zwischen zwei Teilen; neben dem gewählten und im Hover verschwindet er.',
				properties: ['height', 'width', 'background']
			}
		]
	},
	// focus-id meint den Baustein, node-id die Seite drumherum; figma:pull liest focus-id zuerst.
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=215-16&m=dev&focus-id=904-800'
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (base.css, Klassen .buttongroup, .buttongroup-item, .buttongroup-button) und gespeicherte Seiten, beides vom 2026-11-27'
	}
};
