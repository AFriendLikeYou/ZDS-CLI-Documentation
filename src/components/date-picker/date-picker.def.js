// @ts-check
// Markup nach der gespeicherten Seite „Jahrgang 2026“ von zeit.de (27.11.2026). Abweichungen des
// Pakets: Icons aus dem Sprite statt eingebetteter Pfade, gesperrte Jahre als <button disabled>
// statt <span>, dazu aria-haspopup, aria-expanded, aria-controls und aria-pressed. Das Verhalten
// (Öffnen, Blättern, Übernehmen) steht in date-picker.js; das Skript von zeit.de lag nicht vor.
import { ZdsError } from '../../core/errors.js';

/** Diese Icons sind in @zeitonline/icons als Fläche gezeichnet; z-icon-stroke würde sie hohl machen. */
const FILLED = ['chevron-right'];
const icon = (/** @type {string} */ name) =>
	`<svg class="svg-symbol z-icon z-icon-stroke" aria-hidden="true"><use href="#svg-${name}"></use></svg>`;
const namedIcon = (/** @type {string} */ name, /** @type {string} */ label) =>
	`<svg class="svg-symbol z-icon${FILLED.includes(name) ? '' : ' z-icon-stroke'}" role="img" aria-label="${label}"><title>${label}</title><use href="#svg-${name}"></use></svg>`;

/**
 * Ein Block von 20 Jahrgängen in fünf Spalten. Jahrgänge vor dem ersten Heft sind gesperrt.
 * @param {number} from @param {number} active @param {number} firstIssue
 */
const batch = (from, active, firstIssue) =>
	[
		'\t\t\t<div class="z-date-picker__years-batch">',
		`\t\t\t\t<strong class="z-date-picker__title">${from} - ${from + 19}</strong>`,
		...Array.from({ length: 20 }, (_, i) => from + i).map((y) => {
			if (y < firstIssue)
				return `\t\t\t\t<button type="button" class="z-date-picker__year z-text-button z-text-button--disabled" disabled>${y}</button>`;
			return y === active
				? `\t\t\t\t<button type="button" class="z-date-picker__year z-text-button z-text-button--active" value="${y}" aria-pressed="true">${y}</button>`
				: `\t\t\t\t<button type="button" class="z-date-picker__year z-text-button" value="${y}" aria-pressed="false">${y}</button>`;
		}),
		'\t\t\t</div>'
	].join('\n');

/** Erstes Heft und jüngster Jahrgang: Grenzen der Auswahl. */
const FIRST_ISSUE = 1946;
const LAST_YEAR = 2026;

/** Alle Blöcke von 1927 bis 2026, wie auf zeit.de; das Skript zeigt den mit dem gewählten Jahr. */
const batches = (/** @type {number} */ active) =>
	[1927, 1947, 1967, 1987, 2007].map((from) => batch(from, active, FIRST_ISSUE)).join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'date-picker',
	name: 'Date Picker',
	category: 'Formular',
	level: 'organism',
	root: 'z-date-picker',
	extraClasses: [
		'z-date-picker__selector',
		'z-date-picker__modal',
		'z-date-picker__header',
		'z-date-picker__control',
		'z-date-picker__go',
		'z-date-picker__years',
		'z-date-picker__years-batch',
		'z-date-picker__title',
		'z-date-picker__year',
		'z-date-picker__year--active',
		'z-date-picker__footer'
	],
	files: { css: 'date-picker.css', js: 'date-picker.js' },
	preview: 'fill',
	template: [
		'<div class="z-date-picker{classes}">',
		`\t<button type="button" class="z-date-picker__selector z-text-button" value="{year}" aria-haspopup="dialog" aria-expanded="{expanded}" aria-controls="{id}">Jahrgang {year} ${icon('chevron-down')}</button>`,
		'\t<dialog class="z-date-picker__modal" id="{id}" aria-label="{label}"{attrs}>',
		'\t\t<div class="z-date-picker__header">',
		`\t\t\t<button type="button" class="z-date-picker__selector z-text-button z-text-button--active" value="{year}">Jahrgang {year} ${icon('chevron-up')}</button>`,
		'\t\t</div>',
		'\t\t<div class="z-date-picker__control">',
		`\t\t\t<button type="button" class="z-text-button z-date-picker__go" value="back"{olderDisabled}>${namedIcon('chevron-left', 'ältere Jahrgänge')}</button>`,
		`\t\t\t<button type="button" class="z-text-button z-date-picker__go" value="ahead"{newerDisabled}>${namedIcon('chevron-right', 'neuere Jahrgänge')}</button>`,
		'\t\t</div>',
		'\t\t<div class="z-date-picker__years">',
		'{years}',
		'\t\t</div>',
		'\t\t<form method="dialog" class="z-date-picker__footer">',
		`\t\t\t<button class="z-text-button" type="submit">${icon('close')} Abbrechen</button>`,
		`\t\t\t<button class="z-text-button" type="submit" value="select">Jahrgang übernehmen ${icon('checkmark')}</button>`,
		'\t\t</form>',
		'\t</dialog>',
		'</div>'
	].join('\n'),
	props: {
		open: {
			type: 'boolean',
			default: false,
			description:
				'Dialog geöffnet. Im Produkt öffnet ihn das Skript beim Klick auf den Auslöser (showModal); offen gerendert nur für Vorschau und Doku.',
			attr: 'open',
			vars: { expanded: ['false', 'true'] }
		},
		year: {
			type: 'text',
			format: 'number',
			default: '2026',
			description:
				'Der gewählte Jahrgang, eine Zahl von 1946 bis 2026. Gerendert werden alle Blöcke von 1927 bis 2026; beim Öffnen zeigt das Skript den Block mit diesem Jahr. Jahre vor dem ersten Heft (1946) sind gesperrt, am Ende der Liste der jeweilige Pfeil.'
		},
		label: {
			type: 'text',
			default: 'Jahrgang wählen',
			description:
				'Name des Dialogs für Screenreader (aria-label), etwa „Jahrgang wählen“; sichtbar steht er nicht.'
		},
		id: {
			type: 'text',
			default: 'z-date-picker-1',
			description: 'id des Dialogs, auf die aria-controls zeigt. Je Seite eindeutig.',
			internal: true
		}
	},
	// Blöcke und Pfeile aus dem Jahr: am ersten Heft ist „ältere“ gesperrt, im jüngsten Jahrgang „neuere“.
	// Ein Platzhalter („[Jahr]“) markiert kein Jahr.
	derive: (v) => {
		const text = String(v.year ?? '').trim();
		const year = /^\d+$/.test(text) ? Number(text) : NaN;
		if (!Number.isNaN(year) && (year < FIRST_ISSUE || year > LAST_YEAR))
			throw new ZdsError(
				'ERR_INVALID_VALUE',
				`Date Picker.year: ${year} liegt außerhalb der Jahrgänge ${FIRST_ISSUE} bis ${LAST_YEAR}.`,
				[
					{ name: String(LAST_YEAR), reason: 'jüngster Jahrgang' },
					{ name: String(FIRST_ISSUE), reason: 'erstes Heft' }
				]
			);
		return {
			years: batches(year),
			newerDisabled: year === LAST_YEAR ? ' disabled' : '',
			olderDisabled: year === FIRST_ISSUE ? ' disabled' : ''
		};
	},
	states: {
		closed: { label: 'Zu', implemented: true },
		open: { label: 'Offen', implemented: true, values: { open: true } },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-date-picker__year',
			values: { year: '2026', open: true },
			note: 'Hover und Fokus der Jahre kommen vom Text Button.'
		}
	},
	rules: [
		{
			id: 'date-picker/one-active',
			fix: 'Beides gemeinsam setzen.',
			level: 'error',
			text: 'Das gewählte Jahr trägt z-text-button--active und aria-pressed="true"; alle anderen nicht.',
			check: ({ byClass, line }) =>
				byClass('z-date-picker__year')
					.filter((el) => !el.hasAttribute('disabled'))
					.flatMap((el) => {
						const active = el.classList.contains('z-text-button--active');
						const pressed = el.getAttribute('aria-pressed') === 'true';
						return active === pressed
							? []
							: [
									{
										rule: 'date-picker/one-active',
										level: /** @type {const} */ ('error'),
										line: line(el),
										message: `z-text-button--active ist ${active ? 'gesetzt' : 'nicht gesetzt'}, aria-pressed sagt "${el.getAttribute('aria-pressed')}".`,
										suggestion: 'Beides gemeinsam setzen.'
									}
								];
					})
		},
		{
			id: 'date-picker/dialog',
			fix: 'aria-controls="<id>" am ersten Auslöser, <dialog class="z-date-picker__modal" id="<id>" aria-label="Jahrgang wählen">.',
			level: 'error',
			text: 'Die Auswahl steht in einem <dialog> mit Namen (aria-label); der Auslöser zeigt mit aria-controls darauf.',
			check: ({ byClass, line, root }) =>
				byClass('z-date-picker')
					.map((picker) => picker.querySelector('.z-date-picker__selector'))
					.filter(Boolean)
					.flatMap((el) => {
						const id = el.getAttribute('aria-controls');
						const dialog = id ? root.querySelector(`#${id}`) : null;
						return dialog &&
							dialog.tagName.toLowerCase() === 'dialog' &&
							dialog.getAttribute('aria-label')
							? []
							: [
									{
										rule: 'date-picker/dialog',
										level: /** @type {const} */ ('error'),
										line: line(el),
										message: 'Auslöser ohne passenden <dialog> mit aria-label.',
										suggestion:
											'aria-controls="<id>" am ersten Auslöser, <dialog class="z-date-picker__modal" id="<id>" aria-label="Jahrgang wählen">.'
									}
								];
					})
		}
	],
	behavior: {
		entries: [
			{
				trigger: 'Klick auf den Auslöser „Jahrgang …“',
				effect: 'Dialog öffnet modal (showModal), der Block mit dem gewählten Jahr ist sichtbar',
				source: 'beides'
			},
			{
				trigger: 'Klick auf den Auslöser',
				effect: 'aria-expanded="true" am Auslöser',
				source: 'paket'
			},
			{
				trigger: 'Taste Enter oder Leertaste auf dem Auslöser',
				effect: 'wie Klick (ein <button>, das Skript hört auf click)',
				source: 'paket',
				keys: ['Enter', ' ']
			},
			{
				trigger: 'Klick auf ein Jahr',
				effect:
					'Jahr vorgemerkt: Klassen z-text-button--active und z-date-picker__year--active, aria-pressed="true"; die anderen verlieren sie',
				source: 'beides'
			},
			{
				trigger: 'Klick auf einen Pfeil (.z-date-picker__go)',
				effect:
					'blättert einen Block weiter oder zurück (ohne Animation bei prefers-reduced-motion)',
				source: 'beides'
			},
			{
				trigger: 'Blättern',
				effect: 'Pfeil am ersten bzw. letzten Block disabled',
				source: 'beides'
			},
			{
				trigger: 'Klick auf „Jahrgang übernehmen“',
				effect: 'Dialog schließt, der Auslöser zeigt „Jahrgang <Jahr>“ und trägt es in value',
				source: 'beides'
			},
			{
				trigger: 'Klick auf „Jahrgang übernehmen“',
				effect:
					'Ereignis z-date-picker-change mit detail.year an der Wurzel; wohin es geht, entscheidet die Seite',
				source: 'paket'
			},
			{
				trigger: 'Taste Escape oder Klick auf den Kopf im Dialog',
				effect: 'Dialog schließt (Escape über den Browser, showModal)',
				source: 'beides',
				keys: ['Escape']
			},
			{
				trigger: 'Schließen ohne Übernehmen',
				effect: 'vorgemerktes Jahr verworfen, aria-expanded="false", Fokus zurück an den Auslöser',
				source: 'paket'
			},
			{
				trigger: 'Klick auf „Jahrgang übernehmen“',
				effect: 'die Seite geht zu /<Jahr>/index',
				source: 'zeit.de'
			},
			{
				trigger: 'Klick auf den Hintergrund des Dialogs',
				effect: 'Dialog schließt, das vorgemerkte Jahr gilt nicht',
				source: 'beides'
			}
		],
		notHandled: ['keine Pfeiltasten zwischen den Jahren']
	},
	related: ['text-button', 'pager'],
	anatomy: {
		parts: [
			{
				selector: '.z-date-picker > .z-date-picker__selector',
				css: '.z-date-picker__selector',
				label: 'Auslöser',
				text: 'Text Button „Jahrgang 2026“ mit Pfeil, volle Breite, feine Linie.',
				properties: ['border', 'padding-inline', 'width']
			},
			{
				selector: '.z-date-picker__modal',
				label: 'Fenster',
				text: 'Weiße Fläche mit weichem, mehrstufigem Schatten; ab 420 px Breite feiner Rahmen und Rundung. Oben wiederholt sich der Auslöser zum Schließen.',
				properties: ['box-shadow', 'border-radius', 'padding-block']
			},
			{
				selector: '.z-date-picker__years-batch',
				label: 'Jahre',
				text: '20 Jahrgänge in fünf Spalten, Zeilen 48 px hoch; seitlich wischbar zum nächsten Block.',
				properties: ['grid-template-columns', 'grid-auto-rows', 'gap']
			},
			{
				selector: '.z-date-picker__go',
				label: 'Blättern',
				text: 'Pfeile links und rechts neben dem Titel des Blocks; am Ende gesperrt und unsichtbar.',
				properties: ['background-color', 'transition']
			},
			{
				selector: '.z-date-picker__footer',
				label: 'Fuß',
				text: 'Linie oben, „Abbrechen“ und „Jahrgang übernehmen“ als Text Buttons mit Icon.',
				properties: ['border-top', 'padding-top', 'gap']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (centerpage.css, Block .date-picker) und gespeicherte Seite „Jahrgang 2026“, beides vom 2026-11-27; Skript fehlt'
	}
};
