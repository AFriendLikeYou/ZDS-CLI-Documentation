// @ts-check
// Markup nach der gespeicherten Artikelseite von zeit.de (28.11.2026): eine Liste aus Topics mit
// versteckten Kommas, damit Screenreader die Schlagworte als Aufzählung lesen.
import { instantiate } from '../../core/instantiate.js';
import topic from '../topic/topic.def.js';

const TAGS = [
	['Mode', 'mode'],
	['Gucci', 'gucci'],
	['Christian Dior S.A.', 'dior'],
	['Prada', 'prada'],
	['Aktuelle Themen', 'index']
];

const items = TAGS.map(([label, slug], i) => {
	const link = instantiate(topic, { label, href: `https://www.zeit.de/thema/${slug}` });
	const comma = i < TAGS.length - 1 ? '<span class="visually-hidden">, </span>' : '';
	return `\t\t<li>${link}${comma}</li>`;
}).join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'article-tags',
	name: 'Article Tags',
	category: 'Navigation',
	root: 'z-article-tags',
	extraClasses: ['z-article-tags__list'],
	files: { css: 'article-tags.css' },
	preview: 'fill',
	template: [
		'<nav class="z-article-tags{classes}" aria-label="Schlagwörter">',
		'\t<ul class="z-article-tags__list">',
		items,
		'\t</ul>',
		'</nav>'
	].join('\n'),
	props: {},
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
