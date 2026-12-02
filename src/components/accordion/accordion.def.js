// @ts-check
const ARROW =
	'<svg class="z-accordion__arrow" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m13 4-6 6-6-6"></path></svg>';

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'accordion',
	name: 'Accordion',
	category: 'Inhalt',
	level: 'molecule',
	root: 'z-accordion',
	extraClasses: [
		'z-accordion__title',
		'z-accordion__button',
		'z-accordion__arrow',
		'z-accordion__content',
		'is-active'
	],
	files: { css: 'accordion.css', js: 'accordion.js' },
	preview: 'fill',
	template: [
		'<section class="z-accordion{classes}">',
		'\t<{headingLevel} class="z-accordion__title">',
		'\t\t<button class="z-accordion__button" type="button" aria-expanded="{expanded}" aria-controls="{id}">',
		`\t\t\t{title}${ARROW}`,
		'\t\t</button>',
		'\t</{headingLevel}>',
		'\t<div class="z-accordion__content" id="{id}">',
		'\t\t<p>{text}</p>',
		'\t</div>',
		'</section>'
	].join('\n'),
	props: {
		open: {
			type: 'boolean',
			default: false,
			description: 'Startet geöffnet. Setzt is-active und aria-expanded gemeinsam.',
			class: 'is-active',
			vars: { expanded: ['false', 'true'] }
		},
		title: {
			type: 'text',
			example: true,
			default: 'Wie kündige ich mein Abo?',
			description: 'Muss den Inhalt verraten — zugeklappt ist er das Einzige, was man sieht.'
		},
		text: {
			type: 'text',
			aliases: ['content'],
			example: true,
			default:
				'Schreiben Sie an abo@zeit.de oder nutzen Sie das Kündigungsformular in Ihrem Kundenkonto.',
			description:
				'Der aufklappbare Inhalt als reiner Text, ein oder wenige Sätze; der Baustein setzt ihn in einen Absatz (p), Markup darin wird als Text ausgegeben.'
		},
		id: {
			type: 'text',
			default: 'z-accordion-panel-1',
			description: 'id der Inhaltsfläche, auf die aria-controls zeigt. Je Seite eindeutig.',
			internal: true
		},
		headingLevel: {
			type: 'enum',
			default: 'h2',
			description:
				'Überschriftenebene des Titels, eine Stufe unter der Überschrift darüber: unter einer h2 also h3.',
			options: {
				h2: { label: 'H2', vars: { headingLevel: 'h2' } },
				h3: { label: 'H3', vars: { headingLevel: 'h3' } },
				h4: { label: 'H4', vars: { headingLevel: 'h4' } }
			}
		}
	},
	states: {
		closed: { label: 'Zu', implemented: true },
		open: { label: 'Auf', implemented: true, values: { open: true } },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-accordion__button'
		},
		focus: {
			label: 'Focus',
			implemented: true,
			force: [':focus-visible'],
			target: 'z-accordion__button'
		}
	},
	rules: [
		{
			// Zusammenfassungen sollen ihren Anfang zeigen: Das Accordion versteckt alles bis auf die Überschrift.
			// Erkannt an der Überschrift („Zusammenfassung“, „Das Wichtigste“, „Kernpunkte“ …) oder an einer
			// Stichpunktliste ganz oben im Artikeltext.
			id: 'accordion/summary-wrappable',
			fix: 'Für eine Zusammenfassung mit sichtbarem Anfang den Text Block mit collapsible=true nehmen (Wrappable: „Mehr anzeigen“).',
			level: 'warn',
			text: 'Eine Zusammenfassung soll ihren Anfang zeigen; das Accordion versteckt alles bis auf die Überschrift. Dafür gibt es den Wrappable.',
			check: ({ byClass, line }) =>
				byClass('z-accordion').flatMap((section) => {
					const title = String(
						section.querySelector('.z-accordion__title, .z-accordion__button')?.textContent ?? ''
					);
					const content = section.querySelector('.z-accordion__content');
					const named =
						/zusammenfassung|das wichtigste|wichtigste in kürze|kernpunkte|überblick|kurz gesagt|auf einen blick/i.test(
							title
						);
					const parent = section.parentNode;
					const firstInArticle =
						!!parent?.classList?.contains('z-article__body') &&
						(parent.childNodes ?? []).find((/** @type {any} */ c) => c.nodeType === 1) === section;
					const bullets = !!content?.querySelector('ul, ol');
					if (!named && !(firstInArticle && bullets)) return [];
					return [
						{
							rule: 'accordion/summary-wrappable',
							level: /** @type {const} */ ('warn'),
							line: line(section),
							message:
								'Accordion als Zusammenfassung: Es versteckt alles bis auf die Überschrift. Eine Zusammenfassung soll ihren Anfang zeigen.',
							suggestion:
								'zds render text-block --set collapsible=true (Wrappable: zeigt den Anfang, darunter „Mehr anzeigen“)'
						}
					];
				})
		},
		{
			id: 'accordion/expanded-sync',
			fix: 'Beides gemeinsam setzen — offen: is-active + aria-expanded="true".',
			level: 'error',
			text: 'is-active an der Sektion und aria-expanded am Auslöser müssen dasselbe sagen.',
			check: ({ byClass, line }) =>
				byClass('z-accordion').flatMap((section) => {
					const button = section.querySelector('.z-accordion__button');
					if (!button) return [];
					const open = section.classList.contains('is-active');
					const expanded = button.getAttribute('aria-expanded') === 'true';
					return open === expanded
						? []
						: [
								{
									rule: 'accordion/expanded-sync',
									level: /** @type {const} */ ('error'),
									line: line(section),
									message: `is-active ist ${open ? 'gesetzt' : 'nicht gesetzt'}, aria-expanded sagt "${expanded}". Sehende und Screenreader erleben verschiedene Zustände.`,
									suggestion: 'Beides gemeinsam setzen — offen: is-active + aria-expanded="true".'
								}
							];
				})
		},
		{
			id: 'accordion/controls-target',
			fix: 'aria-controls="<id der .z-accordion__content>" setzen.',
			level: 'error',
			text: 'aria-controls muss auf die id einer vorhandenen Inhaltsfläche zeigen.',
			check: ({ byClass, line, root }) =>
				byClass('z-accordion__button').flatMap((button) => {
					const target = button.getAttribute('aria-controls');
					if (!target)
						return [
							{
								rule: 'accordion/controls-target',
								level: /** @type {const} */ ('warn'),
								line: line(button),
								message:
									'Auslöser ohne aria-controls (das Skript ergänzt es, das Markup sollte es mitbringen).',
								suggestion: 'aria-controls="<id der .z-accordion__content>" setzen.'
							}
						];
					return root.querySelector(`#${CSS_escape(target)}`)
						? []
						: [
								{
									rule: 'accordion/controls-target',
									level: /** @type {const} */ ('error'),
									line: line(button),
									message: `aria-controls="${target}" zeigt ins Leere.`,
									suggestion: 'Die id der Inhaltsfläche angleichen; ids je Seite eindeutig halten.'
								}
							];
				})
		},
		{
			id: 'accordion/heading',
			fix: 'Eine Überschrift passender Ebene verwenden: Eigenschaft headingLevel (h2, h3 oder h4), eine Stufe unter der Überschrift darüber.',
			level: 'warn',
			text: 'Der Titel ist eine Überschrift (h2–h6), damit die Überschriften-Navigation ihn findet.',
			check: ({ byClass, line }) =>
				byClass('z-accordion__title')
					.filter((el) => !/^h[2-6]$/i.test(el.tagName))
					.map((el) => ({
						rule: 'accordion/heading',
						level: 'warn',
						line: line(el),
						message: `.z-accordion__title auf <${el.tagName.toLowerCase()}>.`,
						suggestion:
							'Eine Überschrift passender Ebene verwenden: Eigenschaft headingLevel (h2, h3 oder h4), eine Stufe unter der Überschrift darüber.'
					}))
		}
	],
	anatomy: {
		values: { open: true },
		parts: [
			{
				selector: '.z-accordion__title',
				label: 'Titel',
				text: 'Überschrift (Standard h2, per headingLevel einstellbar) mit Trennlinie oben — gehört zur Dokumentgliederung.',
				properties: ['color', 'font-size', 'font-weight', 'line-height']
			},
			{
				selector: '.z-accordion__button',
				label: 'Auslöser',
				text: 'Natives <button> über die volle Breite; die ganze Zeile ist klickbar.',
				properties: ['padding', 'gap', 'justify-content']
			},
			{
				selector: '.z-accordion__arrow',
				label: 'Pfeil',
				text: 'Dreht sich, sobald aria-expanded="true" — Anzeige und Ansage hängen am selben Attribut.',
				properties: ['color']
			},
			{
				selector: '.z-accordion__content',
				// zeit.de blendet den Inhalt nur mit JavaScript aus — die Regel hängt an .js.
				css: '.js .z-accordion .z-accordion__content',
				label: 'Inhalt',
				text: 'Klappt über grid-template-rows auf; zugeklappt aus Tab-Reihenfolge und Vorlesepfad genommen.',
				properties: ['overflow', 'opacity', 'visibility', 'min-height']
			}
		]
	},
	behavior: {
		entries: [
			{
				trigger: 'Klick auf den Knopf .z-accordion__button',
				effect:
					'Klasse is-active an der Wurzel wechselt, aria-expanded am Knopf folgt ("true" offen, "false" zu)',
				source: 'beides'
			},
			{
				trigger: 'Taste Enter oder Leertaste auf dem Knopf',
				effect: 'wie Klick (der Knopf ist ein <button>, der Browser löst click aus)',
				source: 'beides',
				keys: ['Enter', ' ']
			},
			{
				trigger: 'Erster Klick, Markup ohne aria-controls',
				effect: 'Inhalt bekommt eine id, der Knopf aria-controls darauf',
				source: 'paket'
			},
			{
				trigger: 'Skript geladen',
				effect: 'Klasse js am <html>; erst damit klappt das CSS den Inhalt zu',
				source: 'paket'
			},
			{
				trigger: 'Umschalten',
				effect: 'aria-hidden am Inhalt (entfernt offen, "true" zu)',
				source: 'zeit.de'
			},
			{
				trigger: 'Ein Inhalt öffnet sich, mehrere im selben Wrapper',
				effect: 'die anderen schließen (immer nur einer offen)',
				source: 'zeit.de'
			},
			{
				trigger: 'Wrapper mit Klasse restore-state',
				effect: 'Zustand je Inhalt in localStorage, beim Laden wiederhergestellt',
				source: 'zeit.de'
			},
			{
				trigger: 'Laden mit data-expand-first-on-desktop="true"',
				effect: 'erster Inhalt offen, nur ab Tablet',
				source: 'zeit.de'
			}
		],
		notHandled: [
			'kein Escape zum Schließen',
			'keine Pfeiltasten, Pos1/Ende zwischen den Köpfen',
			'kein Fokuswechsel beim Öffnen oder Schließen'
		]
	},
	related: ['button'],
	provenance: { source: 'zeit.de-Stylesheet (base.css), wörtlich übernommen am 2026-10-02' }
};

/** Minimales CSS.escape-Äquivalent für ids in Selektoren (Node hat kein CSS.escape). */
function CSS_escape(id) {
	return id.replace(/([^a-zA-Z0-9_-])/g, '\\$1');
}
