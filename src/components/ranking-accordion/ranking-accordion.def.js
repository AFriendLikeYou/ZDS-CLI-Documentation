// @ts-check
// Ranglisten als Akkordeon nach zeit.de: Stylesheet centerpage.css (.cp-region--kpi-accordion,
// .kpi-area*) und gespeicherte Themenseite (30.11.2026). Jeder Abschnitt ist ein Accordion des
// Pakets (Klassen z-accordion*, Skript accordion.js) mit eigener Stelle für drei Teaser im Raster
// „first / second / third“. Abweichungen des Pakets: .cp-region--kpi-accordion.kpi-area →
// .z-ranking-accordion, .kpi-area__* → .z-ranking-accordion__*; die Rangzahl kommt aus dem Teaser
// layout=ranked (data-rank), nicht aus dem CSS-Zähler des Bereichs; geschlossene Inhalte ohne
// aria-hidden, weil das Accordion des Pakets es beim Öffnen nicht entfernt.
import { listItems } from '../../core/instantiate.js';
import { headingLevel } from '../heading-level.js';

const ARROW =
	'<svg class="z-accordion__arrow z-ranking-accordion__arrow" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m13 4-6 6-6-6"></path></svg>';

/** Zeichen für HTML kodieren und Klammern schützen, damit instantiate darin nichts mehr füllt. */
const text = (/** @type {string} */ s) =>
	s
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('"', '&quot;')
		.replaceAll('{', '&#123;')
		.replaceAll('}', '&#125;');

/** Ein Abschnitt je Titel; der erste offen wie auf zeit.de. */
const sections = (/** @type {unknown} */ list, /** @type {string} */ prefix) =>
	listItems(list)
		.filter(Boolean)
		.map((title, i) => {
			const n = i + 1;
			const open = i === 0;
			const trigger = text(`${prefix}-trigger-${n}`);
			const panel = text(`${prefix}-panel-${n}`);
			return [
				`\t<section class="z-accordion z-ranking-accordion__section${open ? ' is-active' : ''}">`,
				'\t\t<{headingLevel} class="z-accordion__title z-ranking-accordion__title">',
				`\t\t\t<button class="z-accordion__button z-ranking-accordion__button" type="button" id="${trigger}" aria-expanded="${open}" aria-controls="${panel}">${text(title)}${ARROW}</button>`,
				'\t\t</{headingLevel}>',
				`\t\t<div class="z-accordion__content z-ranking-accordion__content" role="region" aria-labelledby="${trigger}" id="${panel}">`,
				'\t\t\t<div class="z-ranking-accordion__teasers">',
				`\t\t\t\t<!-- Rangliste${n}: drei Teaser aus zds render teaser --set layout=ranked --set rank=1 … 3, Platz 1 mit Bild -->`,
				'\t\t\t</div>',
				'\t\t</div>',
				'\t</section>'
			].join('\n');
		})
		.join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'ranking-accordion',
	name: 'Ranking Accordion',
	category: 'Inhalt',
	level: 'organism',
	root: 'z-ranking-accordion',
	extraClasses: [
		'z-ranking-accordion__section',
		'z-ranking-accordion__title',
		'z-ranking-accordion__button',
		'z-ranking-accordion__arrow',
		'z-ranking-accordion__content',
		'z-ranking-accordion__teasers'
	],
	files: { css: 'ranking-accordion.css', js: 'ranking-accordion.js' },
	preview: 'fill',
	template: ['<div class="z-ranking-accordion{classes}">', '{sectionsHtml}', '</div>'].join('\n'),
	derive: (values) => ({
		sectionsHtml: sections(values.sections, String(values.idPrefix || 'z-ranking-accordion'))
	}),
	props: {
		sections: {
			type: 'text',
			example: false,
			list: ['Titel'],
			default: 'Meistgelesen; Beliebt bei Abonnenten; Meistkommentiert; Weitere Themen',
			description:
				'Titel der Abschnitte als Liste (["Meistgelesen", …] oder mit Semikolon getrennt); je Titel ein Akkordeon-Kopf mit einer Stelle „Rangliste1“, „Rangliste2“ … für drei Teaser. Der erste Abschnitt ist offen. Vorgabe: die vier Abschnitte der Themenseite auf zeit.de.'
		},
		headingLevel: headingLevel(
			'h2',
			'Ebene der Abschnittstitel („Meistgelesen“ …): h2 wie auf zeit.de, wenn die Ranglisten ein eigener Bereich sind; h3 unter einem Bereichstitel. Die Teaser darin eine Ebene tiefer setzen.'
		),
		idPrefix: {
			type: 'text',
			default: 'kpi-accordion',
			description:
				'Anfang der ids von Knöpfen und Inhalten („…-trigger-1“, „…-panel-1“). Je Seite eindeutig.',
			internal: true
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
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
			id: 'ranking-accordion/three-ranked',
			fix: 'Je Abschnitt drei Teaser aus zds render teaser --set layout=ranked --set rank=1 bis 3, Platz 1 mit Bild.',
			level: 'warn',
			text: 'Jeder Abschnitt des Ranking Accordion zeigt genau drei Teaser mit layout=ranked, wie auf zeit.de.',
			check: ({ byClass, line }) =>
				byClass('z-ranking-accordion__teasers')
					.filter((box) => {
						const kids = box.childNodes.filter((/** @type {any} */ n) => n.nodeType === 1);
						// Leere Stelle (nur der Kommentar aus zds render) ist noch nicht gebaut, kein Befund.
						if (!kids.length) return false;
						return (
							kids.length !== 3 ||
							kids.some((/** @type {any} */ n) => !n.classList.contains('z-teaser--ranked'))
						);
					})
					.map((box) => ({
						rule: 'ranking-accordion/three-ranked',
						level: /** @type {const} */ ('warn'),
						line: line(box),
						message: 'Abschnitt der Rangliste ohne genau drei Teaser layout=ranked.',
						suggestion:
							'Je Abschnitt drei Teaser aus zds render teaser --set layout=ranked --set rank=1 bis 3, Platz 1 mit Bild.'
					}))
		}
	],
	related: ['accordion', 'teaser', 'grid'],
	anatomy: {
		parts: [
			{
				selector: '.z-ranking-accordion',
				label: 'Bereich',
				text: 'Eigener Bereich ohne Linie davor, oben und unten großer Abstand (xxl); auf dem Handy mit Seitenrand.',
				properties: ['margin', 'padding']
			},
			{
				selector: '.z-ranking-accordion__title',
				label: 'Kopf',
				text: 'Überschrift h2, 22 px, Linie darüber, Inhaltsbreite 55,75 rem.',
				properties: ['border-top', 'font-size', 'max-width']
			},
			{
				selector: '.z-ranking-accordion__teasers',
				label: 'Raster',
				text: 'Handy: drei Teaser untereinander. Ab 48em Platz 1 links über zwei Zeilen, Platz 2 und 3 rechts untereinander; Spalten 32, Zeilen 24 px.',
				properties: ['grid-template-areas', 'column-gap', 'row-gap', 'padding-bottom']
			}
		]
	},
	behavior: {
		entries: [
			{
				trigger: 'Klick auf einen Kopf .z-accordion__button',
				effect:
					'Abschnitt klappt auf oder zu (Accordion: is-active an der Sektion, aria-expanded am Knopf)',
				source: 'beides'
			},
			{
				trigger: 'Taste Enter oder Leertaste auf einem Kopf',
				effect: 'wie Klick (der Kopf ist ein <button>)',
				source: 'beides',
				keys: ['Enter', ' ']
			},
			{
				trigger: 'Ein Abschnitt öffnet sich',
				effect:
					'die anderen Abschnitte im selben .z-ranking-accordion schließen (is-active weg, aria-expanded="false"); immer nur einer offen',
				source: 'beides'
			},
			{
				trigger: 'Ein Abschnitt öffnet sich, der Bereich steht oben außerhalb des Bildes',
				effect: 'der Bereich scrollt ins Bild (scrollIntoView)',
				source: 'beides'
			},
			{
				trigger: 'Umschalten',
				effect: 'aria-hidden am Inhalt (entfernt offen, "true" zu)',
				source: 'zeit.de'
			}
		],
		notHandled: [
			'kein Escape zum Schließen',
			'keine Pfeiltasten, Pos1/Ende zwischen den Köpfen',
			'kein Fokuswechsel beim Öffnen oder Schließen'
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet centerpage.css (.cp-region--kpi-accordion, .kpi-area*), gespeicherte Themenseite und Akkordeon-Skript von zeit.de (Wrapper schließt die anderen), alles vom 2026-11-30'
	}
};
