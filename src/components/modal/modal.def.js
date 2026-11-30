// @ts-check
// Markup aus den Klassen des zeit.de-CSS abgeleitet: Seiten von zeit.de ruft das Paket
// nicht ab, das echte Markup der Produktion ist deshalb nicht nachgemessen.
import { headingLevel } from '../heading-level.js';

/** Linien-Icon: Das Sprite trägt keine Strichfarbe, die setzt z-icon-stroke. */
const CROSS =
	'<svg class="z-modal__close-icon z-icon-stroke" viewBox="0 0 18 18" aria-hidden="true"><use href="#svg-close"></use></svg>';

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'modal',
	name: 'Modal',
	category: 'Rückmeldung',
	level: 'organism',
	root: 'z-modal',
	extraClasses: [
		'z-modal__close-button',
		'z-modal__title',
		'z-modal__subline',
		'z-modal__content',
		'z-modal__footer',
		'z-button',
		'z-button--primary',
		'z-modal__close-icon'
	],
	files: { css: 'modal.css' },
	// Das Fenster ist ein <dialog> mit Top-Layer-Position — die Vorschau braucht einen Rahmen.
	preview: 'frame',
	template: [
		'<dialog class="z-modal" aria-labelledby="{id}"{open}>',
		'\t<button class="z-modal__close-button" type="button" aria-label="Dialog schließen">',
		`\t\t${CROSS}`,
		'\t</button>',
		'\t<{headingLevel} class="z-modal__title" id="{id}">{title}</{headingLevel}>',
		'\t<p class="z-modal__subline">{subtitle}</p>',
		'\t<div class="z-modal__content">{text}</div>',
		'\t<div class="z-modal__footer">',
		'{cancel}\t\t<button class="z-button z-button--primary" type="button">{actionLabel}</button>',
		'\t</div>',
		'</dialog>'
	].join('\n'),
	props: {
		open: {
			type: 'boolean',
			default: false,
			description:
				'Steht offen da, nur für Vorschau und Doku (die Zustände setzen es selbst). Auf einer Seite false lassen: Der Dialog öffnet sich erst mit showModal().',
			vars: { open: ['', ' open'] }
		},
		id: {
			type: 'text',
			default: 'modal-titel',
			description:
				'Kennung des Titels; verbindet ihn mit dem Dialog (aria-labelledby). Je Dialog auf einer Seite eindeutig wählen.'
		},
		title: {
			type: 'text',
			example: true,
			default: 'Downloads entfernen?',
			description: 'Die Frage oder Aufgabe des Fensters; zugleich sein Name für Screenreader.'
		},
		headingLevel: headingLevel(
			'h2',
			'Ebene des Dialogtitels: h2, weil der Dialog über der Seite steht; h3 nur, wenn er zu einem Abschnitt mit eigener h2 gehört.'
		),
		subtitle: {
			type: 'text',
			example: true,
			default: 'Das gilt nur für dieses Gerät.',
			description:
				'Kurze Erläuterung unter dem Titel. Das Markup lässt sich nicht weglassen: Wer keine will, entfernt das <p> von Hand.'
		},
		text: {
			type: 'text',
			example: true,
			default:
				'Alle heruntergeladenen Ausgaben werden gelöscht. Sie können sie jederzeit erneut laden.',
			description:
				'Inhalt des Fensters als reiner Text, ein oder zwei Sätze, die die Frage im Titel erklären.'
		},
		actionLabel: {
			type: 'text',
			aliases: ['action'],
			default: 'Entfernen',
			description: 'Beschriftung des Hauptknopfs: ein Verb, das sagt, was passiert.'
		},
		cancel: {
			type: 'boolean',
			default: true,
			description: 'Zweiter Knopf vor dem Hauptknopf, beschriftet mit cancelLabel.',
			vars: {
				cancel: ['', '\t\t<button class="z-button" type="button">{cancelLabel}</button>\n']
			}
		},
		cancelLabel: {
			type: 'text',
			onlyWith: 'cancel',
			default: 'Abbrechen',
			description:
				'Beschriftung des zweiten Knopfs (nur mit cancel): meist „Abbrechen“, sonst ein Verb für den Ausweg („Behalten“, „Später“).'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true, values: { open: true } },
		closeFocus: {
			label: 'Schließen Fokus',
			implemented: true,
			values: { open: true },
			force: [':focus-visible'],
			target: 'z-modal__close-button'
		}
	},
	rules: [
		{
			id: 'modal/open-in-page',
			fix: 'Ohne open ausliefern (zds render modal --set open=false) und beim Anlass mit dialog.showModal() öffnen.',
			level: 'warn',
			text: 'Auf einer ganzen Seite steht der Dialog nicht von Anfang an offen; er öffnet sich mit showModal().',
			check: ({ byClass, line, root }) =>
				root.querySelector('html, body')
					? byClass('z-modal')
							.filter((el) => el.hasAttribute('open'))
							.map((el) => ({
								rule: 'modal/open-in-page',
								level: /** @type {const} */ ('warn'),
								line: line(el),
								message: 'Der Dialog steht beim Laden offen und verdeckt die Seite.',
								suggestion:
									'Ohne open ausliefern (zds render modal --set open=false) und beim Anlass mit dialog.showModal() öffnen.'
							}))
					: []
		},
		{
			id: 'modal/dialog-element',
			fix: '<dialog class="z-modal"> verwenden und mit showModal() öffnen.',
			level: 'error',
			text: 'Das Fenster ist ein <dialog>: Nur damit liefert showModal() Fokusfalle, Esc und Hintergrund.',
			check: ({ byClass, line }) =>
				byClass('z-modal')
					.filter((el) => el.tagName.toLowerCase() !== 'dialog')
					.map((el) => ({
						rule: 'modal/dialog-element',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: '.z-modal ist kein <dialog>.',
						suggestion: '<dialog class="z-modal"> verwenden und mit showModal() öffnen.'
					}))
		},
		{
			id: 'modal/title',
			fix: 'Titel als .z-modal__title mit id setzen und aria-labelledby darauf zeigen lassen.',
			level: 'error',
			text: 'Jedes Fenster hat einen Titel (.z-modal__title) und verweist per aria-labelledby darauf.',
			check: ({ byClass, line }) =>
				byClass('z-modal')
					.filter(
						(el) => !el.querySelector('.z-modal__title') || !el.getAttribute('aria-labelledby')
					)
					.map((el) => ({
						rule: 'modal/title',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message:
							'Fenster ohne Titel oder ohne aria-labelledby: Screenreader nennen keinen Namen.',
						suggestion:
							'Titel als .z-modal__title mit id setzen und aria-labelledby darauf zeigen lassen.'
					}))
		},
		{
			id: 'modal/close-label',
			fix: 'aria-label="Dialog schließen" setzen.',
			level: 'error',
			text: 'Der Schließen-Knopf zeigt nur ein Kreuz und braucht deshalb einen Namen (aria-label).',
			check: ({ byClass, line }) =>
				byClass('z-modal__close-button')
					.filter((el) => !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby'))
					.map((el) => ({
						rule: 'modal/close-label',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Schließen-Knopf ohne Namen: Screenreader sagen nur „Taste“.',
						suggestion: 'aria-label="Dialog schließen" setzen.'
					}))
		}
	],
	anatomy: {
		values: { open: true },
		parts: [
			{
				selector: '.z-modal',
				label: 'Fenster',
				text: 'Höchstens 500 px breit, sonst Fensterbreite minus Rand; der Hintergrund dahinter wird abgedunkelt.',
				properties: ['background-color', 'border-radius', 'box-shadow', 'max-width', 'padding']
			},
			{
				selector: '.z-modal__close-button',
				label: 'Schließen',
				text: 'Kreuz oben rechts, schwebt neben dem Titel.',
				properties: ['float', 'margin']
			},
			{
				selector: '.z-modal__title',
				label: 'Titel',
				text: 'Fett, 20 px, die Frage oder Aufgabe.',
				properties: ['color', 'font-size', 'font-weight']
			},
			{
				selector: '.z-modal__subline',
				label: 'Unterzeile',
				text: 'Erläuterung in Fließtextfarbe; rechts Platz für das Kreuz.',
				properties: ['margin', 'padding-right']
			},
			{
				selector: '.z-modal__content',
				label: 'Inhalt',
				text: 'Der Text oder die Eingabe, auf die sich das Fenster bezieht.',
				properties: ['margin']
			},
			{
				selector: '.z-modal__footer',
				label: 'Fußzeile',
				text: 'Hier stehen die Knöpfe: der Hauptknopf zuletzt.',
				properties: ['margin']
			}
		]
	},
	behavior: {
		entries: [],
		notHandled: [
			'Kein Skript im Paket: Öffnen (showModal), Schließen über das Kreuz und die Knöpfe und den Fokus danach verdrahtet die Seite selbst'
		]
	},
	related: ['button', 'toast-message', 'icon'],
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=1159-1899'
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (Content/Base-CSS), aus einer lokalen Kopie übernommen, Stand Februar 2026; Markup aus den Klassen abgeleitet'
	}
};
