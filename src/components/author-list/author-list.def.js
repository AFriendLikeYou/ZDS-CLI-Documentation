// @ts-check
// Liste von Autorinnen und Autoren nach zeit.de: Stylesheet centerpage.css (.author-list,
// .zon-author-list__*) und gespeichertes Autorenverzeichnis (30.11.2026). Abweichungen des Pakets:
// Klassen .author-list und .zon-author-list__* → .z-author-list__*; das Bild steht direkt im
// Behälter (zeit.de lädt es per Skript nach).
import { listEntries } from '../../core/instantiate.js';

import { imageSrc } from '../image-src.js';
import { headingLevel } from '../heading-level.js';

/** Zeichen für HTML kodieren und Klammern schützen, damit instantiate darin nichts mehr füllt. */
const text = (/** @type {string} */ s) =>
	s
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('"', '&quot;')
		.replaceAll('{', '&#123;')
		.replaceAll('}', '&#125;');

/** „Name|Adresse|Funktion|Bild; …“ in Einträge zerlegen. Nur echte Ziele: http(s), Pfade, Anker. */
const entries = (/** @type {unknown} */ list) =>
	listEntries(list ?? '').filter(([name, href]) => name && /^(https?:\/\/|\/|#)/.test(href ?? ''));

const items = (/** @type {unknown} */ list) =>
	entries(list)
		.map(([name, href, role = '', image = '']) => {
			const src = imageSrc(image, '', '');
			return [
				'\t<li class="z-author-list__item">',
				`\t\t<a class="z-author-list__item-container" href="${text(href)}">`,
				src
					? `\t\t\t<div class="z-author-list__media-container"><img src="${text(src)}" width="64" height="64" alt=""></div>`
					: null,
				'\t\t\t<div class="z-author-list__text">',
				`\t\t\t\t<{headingLevel} class="z-author-list__name">${text(name)}</{headingLevel}>`,
				role ? `\t\t\t\t<p class="z-author-list__summary">${text(role)}</p>` : null,
				'\t\t\t</div>',
				'\t\t</a>',
				'\t</li>'
			]
				.filter((l) => l !== null)
				.join('\n');
		})
		.join('\n');

const SAMPLE =
	'Arif Abbas|/autoren/A/Arif_Abbas/index; Sasan Abdi-Herrle|/autoren/A/Sasan_Abdi-Herrle/index|Leiter der Redaktionsleitung, ZEIT.DE; Alexander Abdelilah|/autoren/A/Alexander_Abdelilah/index; Hamed Abdel-Samad|/autoren/A/Hamed_Abdel-Samad/index';

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'author-list',
	name: 'Author List',
	category: 'Navigation',
	level: 'molecule',
	root: 'z-author-list',
	extraClasses: [
		'z-author-list__item',
		'z-author-list__item-container',
		'z-author-list__media-container',
		'z-author-list__text',
		'z-author-list__name',
		'z-author-list__summary'
	],
	files: { css: 'author-list.css' },
	preview: 'fill',
	exampleTexts: ['Arif Abbas', 'Sasan Abdi-Herrle', 'Alexander Abdelilah', 'Hamed Abdel-Samad'],
	template: ['<ul class="z-author-list{classes}">', '{items}', '</ul>'].join('\n'),
	derive: (values) => ({ items: items(values.authors) }),
	props: {
		headingLevel: headingLevel(
			'h3',
			'Ebene der Namen: h3 unter einem Bereichstitel (h2), etwa im Autorenverzeichnis unter dem Buchstaben; h2 direkt unter der Seitenüberschrift.'
		),
		authors: {
			type: 'text',
			list: ['Name', 'Adresse', 'Funktion', 'Bild'],
			default: SAMPLE,
			description:
				'Einträge als Liste, je Eintrag Name, Adresse, Funktion und Bild ([["Name", "/autoren/x", "Redakteurin"], …] oder „Name|Adresse|Funktion|Bild; …“). Bilder als data:-Adresse nur in der Array-Form (sie enthalten ein Semikolon). Funktion und Bild dürfen fehlen: Auf zeit.de haben nur wenige Einträge eine Funktion (21 von 500) und noch weniger ein Bild. Adressen nur http(s), Pfade oder Anker; andere Einträge fallen weg. Kein Platzhalter-Bild für Einträge ohne Bild.'
		}
	},
	states: { default: { label: 'Ruhe', implemented: true } },
	rules: [
		{
			id: 'author-list/links',
			fix: 'Jeden Eintrag als Link auf die Seite der Person bauen: zds render author-list --set authors="Name|Adresse".',
			level: 'error',
			text: 'Jeder Eintrag der Author List ist ein Link auf die Seite der Person; der Name ist eine h3.',
			check: ({ byClass, line }) =>
				byClass('z-author-list__item')
					.filter((li) => !li.querySelector('a[href] .z-author-list__name'))
					.map((li) => ({
						rule: 'author-list/links',
						level: /** @type {const} */ ('error'),
						line: line(li),
						message: 'Eintrag der Author List ohne Link oder ohne Namen.',
						suggestion: 'Eintrag als „Name|Adresse“ über die Eigenschaft authors setzen.'
					}))
		}
	],
	anatomy: {
		parts: [
			{
				selector: '.z-author-list',
				label: 'Liste',
				text: 'Ab 48em zwei Spalten mit 32 px Abstand; ein Eintrag wird nie über zwei Spalten geteilt.',
				properties: ['column-count', 'column-gap']
			},
			{
				selector: '.z-author-list__item',
				label: 'Eintrag',
				text: 'Linie darüber, 16 px Abstand oben und unten.',
				properties: ['border-top', 'padding']
			},
			{
				selector: '.z-author-list__name',
				label: 'Name',
				text: '18 px, ab 48em 20 px.',
				properties: ['font-size', 'line-height']
			}
		]
	},
	related: ['alphabet-pager', 'pager', 'author-header', 'teaser'],
	provenance: {
		source:
			'zeit.de-Stylesheet centerpage.css (.author-list, .zon-author-list__*) und gespeichertes Autorenverzeichnis, beides vom 2026-11-30'
	}
};
