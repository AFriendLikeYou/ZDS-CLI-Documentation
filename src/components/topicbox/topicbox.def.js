// @ts-check
// Markup nach der gespeicherten Artikelseite von zeit.de (28.11.2026). Abweichungen des Pakets:
// Pfeil aus dem Sprite, ohne Z+-Logo im Kicker.
import { listEntries } from '../../core/instantiate.js';
import { headingLevel, nextLevel } from '../heading-level.js';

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

/** Vorgabe der Eigenschaft items als Text: „Spitzmarke|Titel|Adresse; …“. */
const SAMPLE = ITEMS.map(
	([kicker, title, path]) => `${kicker}|${title}|https://www.zeit.de/${path}`
).join('; ');

/** Zeichen für HTML kodieren und Klammern schützen, damit instantiate darin nichts mehr füllt. */
const text = (/** @type {string} */ s) =>
	s
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('"', '&quot;')
		.replaceAll('{', '&#123;')
		.replaceAll('}', '&#125;');

/** Einträge aus „Spitzmarke|Titel|Adresse; …“. Nur echte Ziele: http(s), Pfade, Anker. */
const items = (/** @type {unknown} */ list) =>
	listEntries(list ?? '')
		.filter(([, title, href]) => title && /^(https?:\/\/|\/|#)/.test(href ?? ''))
		.map(([kicker, title, href]) =>
			[
				'\t<article class="z-topicbox__item">',
				`\t\t<a href="${text(href)}">`,
				'\t\t\t<{itemHeadingLevel} class="z-topicbox__item-heading">',
				kicker
					? `\t\t\t\t<span class="z-topicbox__item-kicker">${text(kicker)}</span><span class="visually-hidden">: </span>`
					: null,
				`\t\t\t\t<span class="z-topicbox__item-title">${text(title)}</span>`,
				'\t\t\t</{itemHeadingLevel}>',
				'\t\t</a>',
				'\t</article>'
			]
				.filter((l) => l !== null)
				.join('\n')
		)
		.join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'topicbox',
	// Die drei Artikel der Vorgabe sind Beispiele: check meldet sie auf fertigen Seiten.
	exampleTexts: ITEMS.flatMap(([kicker, title]) => [kicker, title]),
	name: 'Topicbox',
	category: 'Inhalt',
	level: 'molecule',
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
		'\t<{headingLevel} class="z-topicbox__heading">',
		'\t\t<a class="z-topicbox__title" href="{href}">{topic}<svg class="svg-symbol z-icon z-topicbox__arrow" aria-hidden="true"><use href="#svg-chevron-right"></use></svg></a>',
		'\t</{headingLevel}>',
		'{itemsBlock}',
		'</aside>'
	].join('\n'),
	derive: (values) => ({ itemsBlock: items(values.items) }),
	props: {
		items: {
			type: 'text',
			list: ['Spitzmarke', 'Titel', 'Adresse'],
			default: SAMPLE,
			description:
				'Die Artikel als Liste, je Eintrag Spitzmarke, Titel und Adresse ([["Spitzmarke", "Titel", "/adresse"], …] oder „Spitzmarke|Titel|Adresse; …“); auf zeit.de drei. Die Spitzmarke darf leer bleiben ("" bzw. „|Titel|Adresse“). Adressen nur http(s), Pfade oder Anker; andere Einträge fallen weg. Die Vorgabe sind Beispiele aus einem Artikel über Gucci.'
		},
		topic: {
			type: 'text',
			example: true,
			default: 'Gucci',
			description:
				'Das Thema selbst, etwa „Pendeln“; zugleich Titel und Link auf die Themenseite. „Mehr zum Thema“ setzt der Baustein davor, nicht hier eintragen.'
		},
		headingLevel: headingLevel(
			'h2',
			'Ebene der Themenüberschrift: h2 wie auf zeit.de, wenn die Box neben dem Artikeltext steht; h3 in einem Abschnitt mit eigener h2. Die Titel der Artikel darin stehen eine Ebene tiefer (h3 bzw. h4).',
			(level) => ({ itemHeadingLevel: nextLevel(level) })
		),
		href: {
			type: 'text',
			example: true,
			default: 'https://www.zeit.de/thema/gucci',
			description: 'Adresse der Themenseite (https://… oder Pfad), Ziel des Thema-Titels mit Pfeil.'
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
