// @ts-check
// Kopf von Seiten, denen man folgen kann (Serie), nach zeit.de: Stylesheet
// web.core/standalone/centerpage-header-rebrush.css und gespeicherte Serienseite (30.11.2026).
// Abweichungen des Pakets: Klassen .centerpage-header-rebrush → .z-centerpage-header, der Knopf ist der
// Follow Button des Pakets. Die Autorenzeile (.centerpage-header-rebrush__author) steht im Stylesheet,
// ihr Markup lag nicht vor: nicht umgesetzt.

import { instantiate } from '../../core/instantiate.js';
import followButton from '../follow-button/follow-button.def.js';
import { imageSrc } from '../image-src.js';

const safe = (/** @type {string} */ s) => s.replaceAll('{', '&#123;').replaceAll('}', '&#125;');
const filled = (/** @type {unknown} */ v) => String(v ?? '').trim() !== '';

/**
 * Wortlaut je Art der Seite nach Figma „Center Pages“ (❖ CP-Elemente, Komponente Header): Zeile über
 * dem Titel und Beschriftung des Knopfs. Live belegt ist bisher nur die Serie.
 */
export const PAGE_KINDS = /** @type {const} */ ({
	Serie: 'Serie folgen',
	Kolumne: 'Kolumne folgen',
	Thema: 'Thema folgen',
	Ressort: 'Ressort folgen',
	Podcast: 'Podcast folgen',
	Newsletter: 'Abonnieren'
});
const FOLLOW_LABELS = new Set(['Folgen', 'Gefolgt', ...Object.values(PAGE_KINDS)]);

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'centerpage-header',
	name: 'Centerpage Header',
	category: 'Layout',
	level: 'organism',
	root: 'z-centerpage-header',
	extraClasses: [
		'z-centerpage-header__container',
		'z-centerpage-header__kicker',
		'z-centerpage-header__title',
		'z-centerpage-header__text',
		'z-centerpage-header__release-frequency',
		'z-centerpage-header__following',
		'z-centerpage-header__image'
	],
	files: { css: 'centerpage-header.css' },
	preview: 'fill',
	template: [
		'<div class="z-centerpage-header{classes}">',
		'\t<div class="z-centerpage-header__container">',
		'{kickerBlock}\t\t<h1 class="z-centerpage-header__title">{title}</h1>',
		'{textBlock}{frequencyBlock}{followBlock}\t</div>',
		'{imageBlock}</div>'
	].join('\n'),
	// Leere Angaben lassen ihre Zeile weg. Ein Bild gibt es nur mit sicherer Adresse.
	derive: (values) => {
		const src = imageSrc(values.imageSrc, '', '');
		return {
			kickerBlock: filled(values.kicker)
				? '\t\t<p class="z-centerpage-header__kicker">{kicker}</p>\n'
				: '',
			textBlock: filled(values.text) ? '\t\t<p class="z-centerpage-header__text">{text}</p>\n' : '',
			frequencyBlock: filled(values.frequency)
				? '\t\t<p class="z-centerpage-header__release-frequency">{frequency}</p>\n'
				: '',
			followBlock:
				values.follow === false || values.follow === 'false'
					? ''
					: `\t\t${safe(
							instantiate(followButton, {
								label: String(values.followLabel ?? 'Serie folgen'),
								followingLabel: 'Gefolgt'
							})
						).replace('z-follow-button', 'z-follow-button z-centerpage-header__following')}\n`,
			imageBlock: src
				? `\t<img class="z-centerpage-header__image" src="${safe(src)}" width="190" height="190" alt="{imageAlt}">\n`
				: ''
		};
	},
	props: {
		title: {
			type: 'text',
			example: true,
			length: { typical: 23, max: 34 },
			default: 'Serie: Zu Besuch',
			description:
				'Name der Serie; die h1 der Seite. Auf zeit.de steht die Art der Seite mit im Titel („Serie: Zu Besuch“).'
		},
		kicker: {
			type: 'text',
			default: '',
			description:
				'Kleine Zeile über dem Titel mit der Art der Seite: Serie, Kolumne, Thema, Ressort, Podcast oder Newsletter. Leer: die Zeile entfällt, wie auf der gespeicherten Seite.'
		},
		text: {
			type: 'text',
			example: true,
			default: '',
			description: 'Ein kurzer Absatz, worum es in der Serie geht. Leer: der Absatz entfällt.'
		},
		frequency: {
			type: 'text',
			example: true,
			default: '',
			description: 'Wie oft die Serie erscheint, etwa „Jeden Donnerstag“. Leer: die Zeile entfällt.'
		},
		follow: {
			type: 'boolean',
			default: true,
			description: 'Knopf zum Folgen (Follow Button) unter dem Text.'
		},
		followLabel: {
			type: 'text',
			default: 'Serie folgen',
			description:
				'Beschriftung des Knopfs: Art der Seite und „folgen“ (Serie folgen, Kolumne folgen, Thema folgen, Ressort folgen, Podcast folgen); beim Newsletter „Abonnieren“.'
		},
		imageSrc: {
			type: 'text',
			default: '',
			description:
				'Adresse eines quadratischen Bilds (https://…, Pfad oder data:image/…): 72 px, ab 48em 190 px, rechts. Leer oder unsicher: kein Bild, der Text nutzt die ganze Breite.'
		},
		imageAlt: {
			type: 'text',
			onlyWith: 'imageSrc',
			default: '',
			description: 'Beschreibung des Bilds; leer, wenn es nur schmückt.'
		}
	},
	states: { default: { label: 'Ruhe', implemented: true } },
	rules: [
		{
			id: 'centerpage-header/follow-label',
			fix: 'Beschriftung: Serie folgen, Kolumne folgen, Thema folgen, Ressort folgen, Podcast folgen oder Abonnieren.',
			level: 'warn',
			text: 'Der Knopf im Centerpage Header nennt die Art der Seite: „Serie folgen“, „Kolumne folgen“, „Thema folgen“, „Ressort folgen“, „Podcast folgen“; beim Newsletter „Abonnieren“. Nur „Folgen“ steht im Author Header.',
			check: ({ byClass, line }) =>
				byClass('z-centerpage-header__following')
					.filter((el) => {
						const label = el.text.replace(/\s+/g, ' ').trim();
						return label && !/^\[.*\]$/.test(label) && !FOLLOW_LABELS.has(label);
					})
					.map((el) => ({
						rule: 'centerpage-header/follow-label',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: `Knopf im Centerpage Header heißt „${el.text.replace(/\s+/g, ' ').trim()}“.`,
						suggestion:
							'Art der Seite und „folgen“, etwa „Serie folgen“; beim Newsletter „Abonnieren“.'
					}))
		},
		{
			id: 'centerpage-header/one',
			fix: 'Nur einen Kopf je Seite: Centerpage Header, Page Header, Author Header oder Image Header.',
			level: 'error',
			text: 'Der Centerpage Header trägt die h1 und steht einmal oben auf der Seite; kein Page Header, Author Header oder Image Header daneben.',
			check: ({ byClass, line }) => {
				const own = byClass('z-centerpage-header');
				const others = ['z-page-header', 'z-author-header', 'z-image-header'].flatMap((c) =>
					own.length ? byClass(c) : []
				);
				return [...own.slice(1), ...others].map((el) => ({
					rule: 'centerpage-header/one',
					level: /** @type {const} */ ('error'),
					line: line(el),
					message: 'Zweiter Seitenkopf neben dem Centerpage Header.',
					suggestion: 'Nur einen Kopf behalten.'
				}));
			}
		}
	],
	anatomy: {
		parts: [
			{
				selector: '.z-centerpage-header__title',
				label: 'Titel',
				text: '26 px, ab 48em 42 px, linksbündig.',
				properties: ['font-size', 'line-height']
			},
			{
				selector: '.z-centerpage-header',
				label: 'Kopf',
				text: 'Linie darunter, 32 px Abstand zum Inhalt; ab 48em Text links und Bild rechts.',
				properties: ['border-bottom', 'margin', 'padding']
			}
		]
	},
	related: ['page-header', 'author-header', 'image-header', 'follow-button'],
	provenance: {
		source:
			'zeit.de-Stylesheet (web.core/standalone/centerpage-header-rebrush.css) und gespeicherte Serienseite, beides vom 2026-11-30'
	}
};
