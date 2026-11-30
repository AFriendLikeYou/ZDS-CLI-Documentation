// @ts-check
// Markup nach der gespeicherten Artikelseite von zeit.de (28.11.2026): eine Liste aus Topics mit
// versteckten Kommas, damit Screenreader die Schlagworte als Aufzählung lesen.
import { instantiate, listEntries } from '../../core/instantiate.js';
import topic from '../topic/topic.def.js';

/** Beispiel-Schlagwörter des Gucci-Artikels; „Aktuelle Themen“ führt auf die Themenübersicht. */
const SAMPLE = ['Mode', 'Gucci', 'Christian Dior S.A.', 'Prada'];

/** Vorgabe wie auf zeit.de, Format wie topicLinks im Header: „Name|Adresse; …“. */
const TAGS = [
	['Mode', 'mode'],
	['Gucci', 'gucci'],
	['Christian Dior S.A.', 'dior'],
	['Prada', 'prada'],
	['Aktuelle Themen', 'index']
]
	.map(([label, slug]) => `${label}|https://www.zeit.de/thema/${slug}`)
	.join('; ');

/** „Name|Adresse; …“ in Paare zerlegen. Nur echte Ziele: http(s), Pfade, Anker; kein javascript:. */
const tagPairs = (/** @type {unknown} */ list) =>
	listEntries(list ?? '').filter(
		([label, href]) => label && /^(https?:\/\/|\/|#)/.test(href ?? '')
	);

/** Topics mit versteckten Kommas. Klammern kodiert, damit instantiate darin nichts mehr füllt. */
const items = (/** @type {unknown} */ list) => {
	const pairs = tagPairs(list);
	return pairs
		.map(([label, href], i) => {
			const link = instantiate(topic, { label, href })
				.replaceAll('{', '&#123;')
				.replaceAll('}', '&#125;');
			const comma = i < pairs.length - 1 ? '<span class="visually-hidden">, </span>' : '';
			return `\t\t<li>${link}${comma}</li>`;
		})
		.join('\n');
};

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'article-tags',
	name: 'Article Tags',
	category: 'Navigation',
	level: 'molecule',
	root: 'z-article-tags',
	extraClasses: ['z-article-tags__list'],
	files: { css: 'article-tags.css' },
	exampleTexts: SAMPLE,
	preview: 'fill',
	template: [
		'<nav class="z-article-tags{classes}" aria-label="Schlagwörter">',
		'\t<ul class="z-article-tags__list">',
		'{items}',
		'\t</ul>',
		'</nav>'
	].join('\n'),
	derive: (values) => ({ items: items(values.tags) }),
	props: {
		tags: {
			type: 'text',
			example: true,
			list: ['Name', 'Adresse'],
			default: TAGS,
			description:
				'Schlagwörter als Liste, je Eintrag Name und Adresse, wie topicLinks im Header ([["Klimawandel", "https://www.zeit.de/thema/klimawandel"], ["Energie", "/thema/energie"]] oder „Klimawandel|https://www.zeit.de/thema/klimawandel; Energie|/thema/energie“). Adressen nur http(s), Pfade oder Anker; andere Einträge fallen weg. Die Vorgabe sind Beispiele aus einem Artikel über Gucci.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'article-tags/topics',
			fix: 'Jedes Schlagwort als <a class="z-topic" href="/thema/…" rel="tag"> in einem <li>.',
			level: 'error',
			text: 'Die Schlagworte sind Topics (a.z-topic mit rel="tag"), je eines in einem <li>.',
			check: ({ byClass, line }) =>
				byClass('z-article-tags__list')
					.flatMap((list) => list.querySelectorAll('li'))
					.filter((li) => !li.querySelector('a.z-topic'))
					.map((li) => ({
						rule: 'article-tags/topics',
						level: /** @type {const} */ ('error'),
						line: line(li),
						message: 'Listeneintrag ohne Topic.',
						suggestion:
							'Jedes Schlagwort als <a class="z-topic" href="/thema/…" rel="tag"> in einem <li>.'
					}))
		}
	],
	related: ['topic', 'breadcrumbs'],
	anatomy: {
		parts: [
			{
				selector: '.z-article-tags__list',
				label: 'Reihe',
				text: 'Topics mit 8 px Abstand, umbrechend.',
				properties: ['gap', 'flex-flow']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (content.css, Block .article-tags) und gespeicherte Artikelseite, beides vom 2026-11-28; Schlagworte aus Topic'
	}
};
