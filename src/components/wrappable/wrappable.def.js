// @ts-check
// Aufklappbarer Text nach zeit.de: Stylesheet wrappable.css (.wrappable*) und gespeicherte
// Themenseite (30.11.2026), dort um die Kernpunkte der Einleitung. Abweichungen des Pakets: Klassen
// .wrappable* → .z-wrappable*, die Hilfsklasse .visually-hidden steht als Regel an der Checkbox.
// Wie live steht er im Text Block um dessen Textfläche (text-block collapsible=true, .markup > .wrappable).

const MORE =
	'<svg class="z-icon-stroke" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m13 4-6 6-6-6"></path></svg>';
const LESS =
	'<svg class="z-icon-stroke" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M13 10 7 4l-6 6"></path></svg>';

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'wrappable',
	name: 'Wrappable',
	category: 'Inhalt',
	level: 'molecule',
	root: 'z-wrappable',
	extraClasses: [
		'z-wrappable--uninitialized',
		'z-wrappable--initializing',
		'z-wrappable__checkbox',
		'z-wrappable__content',
		'z-wrappable__label',
		'z-wrappable__button',
		'z-wrappable__button--more',
		'z-wrappable__button--less'
	],
	files: { css: 'wrappable.css', js: 'wrappable.js' },
	preview: 'fill',
	template: [
		'<div class="z-wrappable z-wrappable--uninitialized{classes}">',
		'\t<input class="z-wrappable__checkbox" type="checkbox" id="{id}" role="button"{checked}>',
		'\t<div class="z-wrappable__content">',
		'\t\t<!-- Inhalt: genau ein div mit dem Text; einen Text Block aufklappbar machen mit zds render text-block --set collapsible=true -->',
		'\t</div>',
		'\t<label class="z-wrappable__label z-text-button" for="{id}">',
		`\t\t<span class="z-wrappable__button z-wrappable__button--more">{moreLabel}${MORE}</span>`,
		`\t\t<span class="z-wrappable__button z-wrappable__button--less">{lessLabel}${LESS}</span>`,
		'\t</label>',
		'</div>'
	].join('\n'),
	props: {
		open: {
			type: 'boolean',
			default: false,
			description:
				'Startet aufgeklappt (Checkbox angehakt). Auf zeit.de startet der Text immer zugeklappt; nur für Vorschau und Zustandsbild.',
			vars: { checked: ['', ' checked'] }
		},
		moreLabel: {
			type: 'text',
			default: 'Mehr anzeigen',
			description: 'Beschriftung zum Aufklappen, wie auf zeit.de.'
		},
		lessLabel: {
			type: 'text',
			default: 'Weniger anzeigen',
			description: 'Beschriftung zum Zuklappen, wie auf zeit.de.'
		},
		id: {
			type: 'text',
			default: 'z-wrappable-1',
			description: 'id der Checkbox, auf die das label zeigt. Je Seite eindeutig.',
			internal: true
		}
	},
	states: {
		closed: { label: 'Zu', implemented: true },
		open: { label: 'Auf', implemented: true, values: { open: true } },
		focus: {
			label: 'Focus',
			implemented: true,
			force: [':focus-visible'],
			target: 'z-wrappable__checkbox'
		}
	},
	rules: [
		{
			id: 'wrappable/text-block-inside',
			fix: 'Text Block mit collapsible=true rendern: Der Wrappable steht dann wie auf zeit.de im Text Block.',
			level: 'warn',
			text: 'Ein Text Block gehört nicht in den Wrappable, sondern umgekehrt (auf zeit.de .markup > .wrappable). Im Wrappable schrumpft er bei kurzem Text auf die Textbreite.',
			check: ({ byClass, line }) =>
				byClass('z-wrappable__content')
					.filter((el) =>
						(el.childNodes ?? []).some(
							(/** @type {any} */ c) => c.nodeType === 1 && c.classList?.contains('z-text-block')
						)
					)
					.map((el) => ({
						rule: 'wrappable/text-block-inside',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: 'Text Block im Wrappable: schrumpft bei kurzem Text auf die Textbreite.',
						suggestion: 'zds render text-block --set collapsible=true'
					}))
		},
		{
			id: 'wrappable/label-for',
			fix: 'label for="<id der Checkbox>" setzen; ids je Seite eindeutig halten (Eigenschaft id).',
			level: 'error',
			text: 'Das label „Mehr anzeigen“ zeigt per for auf die Checkbox desselben Wrappable; sonst klappt nichts auf.',
			check: ({ byClass, line }) =>
				byClass('z-wrappable').flatMap((root) => {
					const box = root.querySelector('.z-wrappable__checkbox');
					const label = root.querySelector('.z-wrappable__label');
					if (box && label && box.id && label.getAttribute('for') === box.id) return [];
					return [
						{
							rule: 'wrappable/label-for',
							level: /** @type {const} */ ('error'),
							line: line(root),
							message:
								'Wrappable ohne Checkbox, ohne label oder mit label, das nicht auf die Checkbox zeigt.',
							suggestion: 'Mit zds render wrappable bauen; die id je Seite eindeutig setzen.'
						}
					];
				})
		}
	],
	related: ['text-block', 'accordion', 'text-button'],
	anatomy: {
		values: { open: true },
		parts: [
			{
				selector: '.z-wrappable__content',
				label: 'Inhalt',
				text: 'Zugeklappt mindestens 9em hoch und abgeschnitten; klappt über grid-template-rows auf (0,5 s ease-out, nur ohne reduzierte Bewegung).',
				properties: ['display', 'grid-template-rows']
			},
			{
				selector: '.z-wrappable__label',
				label: 'Auslöser',
				text: 'label der versteckten Checkbox, mittig unter dem Text; trägt den Fokus-Rahmen, wenn die Checkbox den Fokus hat.',
				properties: ['margin', 'width']
			},
			{
				selector: '.z-wrappable__button--less',
				label: 'Beschriftung',
				text: 'Fett und serifenlos; „Mehr anzeigen“ und „Weniger anzeigen“ wechseln mit dem Haken der Checkbox.',
				properties: ['font-weight', 'gap']
			}
		]
	},
	behavior: {
		entries: [
			{
				trigger: 'Klick auf das label „Mehr anzeigen“',
				effect:
					'Checkbox .z-wrappable__checkbox angehakt, Inhalt klappt auf (grid-template-rows 1fr), Beschriftung wechselt zu „Weniger anzeigen“',
				source: 'beides'
			},
			{
				trigger: 'Taste Leertaste auf der Checkbox',
				effect: 'wie Klick (natives Verhalten der Checkbox, ohne Skript)',
				source: 'beides',
				keys: [' ']
			},
			{
				trigger: 'Skript geladen, Text höchstens doppelt so hoch wie zugeklappt',
				effect:
					'Klasse z-wrappable--uninitialized bleibt: ganzer Text sichtbar, kein „Mehr anzeigen“',
				source: 'beides'
			},
			{
				trigger: 'Skript geladen, Text mehr als doppelt so hoch wie zugeklappt',
				effect:
					'z-wrappable--uninitialized entfernt, --grid-animate-height-min-fr am Inhalt gesetzt, z-wrappable--initializing für 100 ms (ohne Übergang)',
				source: 'beides'
			},
			{
				trigger: 'Skript geladen',
				effect: 'Klasse js am <html>; erst damit wirkt z-wrappable--uninitialized',
				source: 'paket'
			}
		],
		notHandled: [
			'kein aria-expanded: Die Checkbox meldet mit role="button" keinen Zustand (wie auf zeit.de)',
			'kein Fokuswechsel in den aufgeklappten Text',
			'Enter schaltet nicht um (Checkbox reagiert nur auf die Leertaste)'
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet wrappable.css (.wrappable*) und gespeicherte Themenseite mit Inline-Skript, beides vom 2026-11-30'
	}
};
