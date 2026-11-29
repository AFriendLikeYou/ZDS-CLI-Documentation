// @ts-check
// Markup nach der gespeicherten Artikelseite von zeit.de (28.11.2026). Abweichungen des Pakets:
// Pfeil aus dem Sprite, ohne Z+-Logo im Kicker.

const ITEMS = [
	[
		'Plünderungen in Frankreich',
		'Das ist alles nur geklaut',
		'zeit-magazin/leben/2026-10/pluenderungen'
	],
	[
		'Fast Fashion',
		'»Beim Anziehen geht keiner mehr Risiken ein«',
		'zeit-magazin/2026/38/fast-fashion'
	],
	['Tourauftakt von Harry Styles', 'Er glitzert nicht mehr', 'feuilleton/musik/2026-05/tourauftakt']
];

const items = ITEMS.map(([kicker, title, path]) =>
	[
		'\t<article class="z-topicbox__item">',
		`\t\t<a href="https://www.zeit.de/${path}">`,
		'\t\t\t<h3 class="z-topicbox__item-heading">',
		`\t\t\t\t<span class="z-topicbox__item-kicker">${kicker}</span><span class="visually-hidden">: </span>`,
		`\t\t\t\t<span class="z-topicbox__item-title">${title}</span>`,
		'\t\t\t</h3>',
		'\t\t</a>',
		'\t</article>'
	].join('\n')
).join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'topicbox',
	name: 'Topicbox',
	category: 'Inhalt',
	root: 'z-topicbox',
	extraClasses: [
		'z-topicbox__byline',
		'z-topicbox__heading',
		'z-topicbox__title',
		'z-topicbox__arrow',
		'z-topicbox__item',
		'z-topicbox__item-heading',
		'z-topicbox__item-kicker',
		'z-topicbox__item-title'
	],
	files: { css: 'topicbox.css' },
	preview: 'fill',
	template: [
		'<aside class="z-topicbox{classes}" aria-label="Mehr zum Thema: {topic}">',
		'\t<div class="z-topicbox__byline">Mehr zum Thema</div>',
		'\t<h2 class="z-topicbox__heading">',
		'\t\t<a class="z-topicbox__title" href="{href}">{topic}<svg class="svg-symbol z-icon z-topicbox__arrow" aria-hidden="true"><use href="#svg-chevron-right"></use></svg></a>',
		'\t</h2>',
		items,
		'</aside>'
	].join('\n'),
	props: {
		topic: {
			type: 'text',
			default: 'Gucci',
			description: 'Das Thema; zugleich Titel und Link auf die Themenseite.'
		},
		href: {
			type: 'text',
			default: 'https://www.zeit.de/thema/gucci',
			description: 'Adresse der Themenseite.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-topicbox__item-title',
			note: 'Titel werden grau (text-55).'
		}
	},
	rules: [
		{
			id: 'topicbox/landmark',
			fix: '<aside class="z-topicbox" aria-label="Mehr zum Thema: …">',
			level: 'warn',
			text: 'Die Themenbox ist ein <aside> mit Namen („Mehr zum Thema: Thema“): ergänzender Inhalt neben dem Artikel.',
			check: ({ byClass, line }) =>
				byClass('z-topicbox')
					.filter((el) => el.tagName.toLowerCase() !== 'aside' || !el.getAttribute('aria-label'))
					.map((el) => ({
						rule: 'topicbox/landmark',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: '.z-topicbox ist kein <aside> mit aria-label.',
						suggestion: '<aside class="z-topicbox" aria-label="Mehr zum Thema: …">'
					}))
		}
	],
	related: ['topic', 'teaser', 'article-tags'],
	anatomy: {
		parts: [
			{
				selector: '.z-topicbox',
				label: 'Box',
				text: 'Feine Linie oben und unten, kein Hintergrund.',
				properties: ['border-top', 'border-bottom', 'padding']
			},
			{
				selector: '.z-topicbox__title',
				label: 'Thema',
				text: '22 px, fett, mit Spitze (›); führt zur Themenseite.',
				properties: ['gap']
			},
			{
				selector: '.z-topicbox__item-kicker',
				label: 'Kicker',
				text: 'Rot (accent-100), 14 px.',
				properties: ['color']
			},
			{
				selector: '.z-topicbox__item-title',
				label: 'Titel',
				text: '18 px; im Hover grau.',
				properties: ['font-size', 'line-height', 'color']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (content.css, .topicbox/.topicbox-item) und gespeicherte Artikelseite, beides vom 2026-11-28'
	}
};
