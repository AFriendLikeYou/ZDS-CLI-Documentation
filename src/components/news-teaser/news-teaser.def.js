// @ts-check
// Markup nach der gespeicherten Startseite von zeit.de (Bereich „Schlagzeilen“, 28.11.2026):
// <article class="zon-newsteaser"> mit Kicker, Titel und Zeit. Abweichung des Pakets: Klassen auf z-.
import { headingLevel } from '../heading-level.js';

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'news-teaser',
	name: 'News Teaser',
	category: 'Inhalt',
	level: 'molecule',
	root: 'z-news-teaser',
	extraClasses: [
		'z-news-teaser__link',
		'z-news-teaser__heading',
		'z-news-teaser__kicker',
		'z-news-teaser__title',
		'z-news-teaser__time'
	],
	files: { css: 'news-teaser.css' },
	template: [
		'<article class="z-news-teaser{classes}">',
		'\t<a class="z-news-teaser__link" href="{href}">',
		'\t\t<{headingLevel} class="z-news-teaser__heading"><span class="z-news-teaser__kicker">{kicker}</span>: <span class="z-news-teaser__title">{title}</span></{headingLevel}>',
		'\t</a>',
		'\t<time class="z-news-teaser__time" datetime="{datetime}">{time}</time>',
		'</article>'
	].join('\n'),
	props: {
		kicker: {
			type: 'text',
			example: true,
			default: 'Arbeitsmarkt',
			description:
				'Thema der Meldung in einem oder wenigen Wörtern, ohne Doppelpunkt; den Doppelpunkt vor dem Titel setzt der Baustein.'
		},
		title: {
			type: 'text',
			example: true,
			default: 'Schweitzer sorgt sich um Jobchancen junger Leute',
			description:
				'Schlagzeile der Meldung als ein Satz ohne Schlusspunkt; steht hinter Spitzmarke und Doppelpunkt.'
		},
		headingLevel: headingLevel(
			'h3',
			'Ebene der Überschrift aus Spitzmarke und Titel: h3 in einer Liste unter einem Bereichstitel (h2), h2 direkt unter der Seitenüberschrift.'
		),
		time: {
			type: 'text',
			example: true,
			default: 'vor 9 Minuten',
			description: 'Wann die Meldung kam, relativ („vor 9 Minuten“).'
		},
		datetime: {
			type: 'text',
			example: true,
			default: '2026-11-27T21:12:44+01:00',
			description: 'Derselbe Zeitpunkt maschinenlesbar (ISO 8601).'
		},
		href: {
			type: 'text',
			example: true,
			default:
				'https://www.zeit.de/news/2026-11/27/schweitzer-sorgt-sich-um-jobchancen-junger-leute',
			description: 'Adresse der Meldung (https://… oder Pfad), Ziel des ganzen Eintrags.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-news-teaser__heading'
		}
	},
	rules: [],
	related: ['teaser', 'grid', 'section'],
	anatomy: {
		parts: [
			{
				selector: '.z-news-teaser__heading',
				label: 'Schlagzeile',
				text: 'Kicker und Titel in einer Zeile, 18 px fett; beim Zeigen text-55.',
				properties: ['font-size', 'font-weight', 'color']
			},
			{
				selector: '.z-news-teaser__time',
				label: 'Zeit',
				text: '14 px in text-55, inline direkt unter der Schlagzeile.',
				properties: ['font-size', 'color', 'margin-top']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (centerpage.css, .zon-newsteaser) und gespeicherte Startseite, alles vom 2026-11-28'
	}
};
