// @ts-check
// Markup nach dem Fuß der gespeicherten Artikel von zeit.de (Artikel, Podcast-Artikel, 28.11.2026):
// .article-footer mit Seitennavigation („Startseite“), „Kommentieren“, Teilen, Drucken und
// Schlagwörtern und „Link kopieren“. Teilen ist das Popover (menu=share), die Schlagwörter sind Article Tags.
// Abweichungen des Pakets: Klassen auf z-, Kommentar-Link absolut (ein Anker #comments bräuchte den
// Kommentarbereich auf derselben Seite), Drucken und Link kopieren mit eigenem Skript; Link kopieren ist ein Button statt eines Links mit role=button.
import { instantiate } from '../../core/instantiate.js';
import popover from '../popover/popover.def.js';
import articleTags from '../article-tags/article-tags.def.js';
import { headingLevel } from '../heading-level.js';

const indent = (/** @type {string} */ html) =>
	html
		.split('\n')
		.map((l) => `\t${l}`)
		.join('\n');

const icon = (/** @type {string} */ name) =>
	`<svg class="svg-symbol z-icon z-icon-stroke" aria-hidden="true"><use href="#svg-${name}"></use></svg>`;

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'article-footer',
	name: 'Article Footer',
	category: 'Inhalt',
	level: 'organism',
	root: 'z-article-footer',
	extraClasses: [
		'z-article-footer__pagination',
		'z-article-footer__button',
		'z-article-footer__print',
		'z-article-footer__copy',
		'z-article-footer__copy-label',
		'z-button',
		'z-text-button',
		'visually-hidden'
	],
	files: { css: 'article-footer.css', js: 'article-footer.js' },
	preview: 'fill',
	template: [
		'<div class="z-article-footer{classes}">',
		'\t<nav class="z-article-footer__pagination" aria-label="Seitennavigation">',
		'\t\t<a class="z-article-footer__button z-button" href="{nextHref}">{nextLabel}</a>',
		'\t</nav>',
		`\t<a class="z-text-button" href="{commentsHref}" title="Zu den Kommentaren">${icon('comment')}<span>Kommentieren</span></a>`,
		// Überschrift des Teilen-Menüs auf der Ebene dieses Fußes (headingLevel).
		indent(instantiate(popover, { menu: 'share', shareUrl: '{shareUrl}' }))
			.replace('<h3 class="z-popover__headline">', '<{headingLevel} class="z-popover__headline">')
			.replace('</h3>', '</{headingLevel}>'),
		`\t<button type="button" class="z-text-button z-article-footer__copy" data-url="{articleUrl}">${icon('link')}<span class="z-article-footer__copy-label">Link kopieren</span></button><span class="visually-hidden" role="status"></span>`,
		`\t<button type="button" class="z-text-button z-article-footer__print">${icon('print')}Drucken</button>`,
		'{tags}</div>'
	].join('\n'),
	props: {
		withTags: {
			type: 'boolean',
			aliases: ['tags'],
			default: true,
			description:
				'Schlagwörter des Artikels (Article Tags) unter den Aktionen; welche, steht in tagLinks.',
			vars: { tags: ['', `${indent(instantiate(articleTags))}\n`] }
		},
		tagLinks: {
			type: 'text',
			onlyWith: 'withTags',
			example: true,
			list: ['Name', 'Adresse'],
			default: String(articleTags.props.tags.default),
			description:
				'Nur mit withTags: die Schlagwörter als Liste, je Eintrag Name und Adresse, wie tags bei Article Tags ([["Klimawandel", "https://www.zeit.de/thema/klimawandel"], …] oder „Klimawandel|https://www.zeit.de/thema/klimawandel; Energie|/thema/energie“). Die Vorgabe sind Beispiele aus einem Artikel über Gucci.'
		},
		headingLevel: headingLevel(
			'h3',
			'Ebene der Überschrift „Teilen“ im Menü, das auf dem Handy als Blatt aufgeht (ab 48em ausgeblendet): h3 wie auf zeit.de; eine Stufe unter der letzten Überschrift des Artikels.'
		),
		nextLabel: {
			type: 'text',
			default: 'Startseite',
			description:
				'Knopf am Ende des Artikels. Auf zeit.de bei einseitigen Artikeln „Startseite“ mit Link auf die Startseite.'
		},
		nextHref: {
			type: 'text',
			default: 'https://www.zeit.de/index',
			description:
				'Ziel des Knopfs nextLabel als Adresse (https://… oder Pfad); bei „Startseite“ die Startseite.'
		},
		commentsHref: {
			type: 'text',
			example: true,
			default: 'https://www.zeit.de/wirtschaft/2026-11/gucci-preise-luxus#comments',
			description:
				'Adresse des Kommentarbereichs, meist die Seite selbst mit #comments; nur so, wenn der Kommentarbereich auf der Seite steht.'
		},
		articleUrl: {
			type: 'text',
			example: true,
			default: 'https://www.zeit.de/wirtschaft/2026-11/gucci-preise-luxus',
			description: 'Adresse des Artikels, die „Link kopieren“ in die Zwischenablage legt.'
		},
		shareUrl: {
			type: 'text',
			example: true,
			default: 'https%3A%2F%2Fwww.zeit.de%2Fwirtschaft%2F2026-11%2Fgucci-preise-luxus',
			description: 'Adresse des Artikels für Teilen, URL-kodiert (encodeURIComponent).'
		}
	},
	// Eigene Schlagwörter statt der Beispiele; die Vorgabe bleibt die Variable des Schalters withTags.
	derive: (values) =>
		(values.withTags === true || values.withTags === 'true') &&
		values.tagLinks !== articleTags.props.tags.default
			? {
					tags: `${indent(instantiate(articleTags, { tags: /** @type {any} */ (values.tagLinks) }))}\n`
				}
			: {},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [],
	behavior: {
		entries: [
			{
				trigger: 'Klick auf „Drucken“',
				effect: 'Druckdialog des Browsers (window.print)',
				source: 'paket'
			},
			{
				trigger: 'Klick auf „Link kopieren“',
				effect:
					'Adresse aus data-url (sonst die der Seite) in die Zwischenablage; Knopf und Status daneben zeigen 2 s lang „Link kopiert“',
				source: 'paket'
			},
			{
				trigger: 'Klick auf „Teilen“',
				effect: 'Skript des Popovers: Liste der Plattformen öffnet (alles unter popover)',
				source: 'paket'
			}
		],
		notHandled: [
			'Das Skript von zeit.de (js-print-menu, js-copy-inline) lag nicht vor; Verhalten nach dem Markup',
			'Merken und Kommentieren: Die Seite verdrahtet Kommentarbereich und Merkliste selbst'
		]
	},
	related: ['article', 'article-header', 'article-tags', 'popover'],
	anatomy: {
		parts: [
			{
				selector: '.z-article-footer',
				label: 'Fuß',
				text: 'Knopf, Kommentieren, Teilen und Drucken in einer Reihe, 32 px Abstand oben und unten; auf dem Handy steht der Knopf voll breit darüber, Drucken entfällt.',
				properties: ['margin', 'gap']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (content.css: .article-footer, .article-pagination, .print-menu) und gespeicherte Artikel, alles vom 2026-11-28'
	}
};
