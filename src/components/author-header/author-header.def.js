// @ts-check
// Markup und Maße nach der gespeicherten Autorenseite von zeit.de und ihrem Stylesheet
// (web.site/centerpage/author.css, 30.11.2026): Raster aus Info, Bild, Schwerpunkten, Profil, Folgen
// und Kontakt. Abweichungen des Pakets: Klassen mit z-, der Kontakt-Link heißt
// z-author-header__contact-link (zeit.de: .author-contact__link). Die Biografie steht ganz da; das
// Kürzen nach 300 Zeichen mit „weiterlesen“ macht auf zeit.de ein Skript in der Seite.

import { instantiate, listEntries } from '../../core/instantiate.js';
import followButton from '../follow-button/follow-button.def.js';
import { imageSrc } from '../image-src.js';
import topic from '../topic/topic.def.js';

const placeholder = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" width="460" height="460" viewBox="0 0 460 460"><rect width="100%" height="100%" fill="#d8d8d8"/></svg>'
)}`;

/** Icons für Plattformen, die das Paket kennt; andere Einträge stehen ohne Icon da. */
const PLATFORM_ICONS = /** @type {Record<string, string>} */ ({
	facebook: 'social-facebook',
	instagram: 'social-instagram',
	x: 'social-x',
	tiktok: 'social-tiktok',
	signal: 'social-signal',
	telegram: 'social-telegram',
	threema: 'social-threema',
	jabber: 'social-jabber',
	nachricht: 'mail',
	'e-mail': 'mail',
	'pgp-key': 'key'
});

/** „Name|Adresse; …“ in Paare zerlegen. Nur echte Ziele: http(s), mailto, Pfade, Anker. */
const pairs = (/** @type {unknown} */ list) =>
	listEntries(list ?? '').filter(
		([label, href]) => label && /^(https?:\/\/|mailto:|\/|#)/.test(href ?? '')
	);

/** Fertiges Markup gegen erneutes Füllen schützen und Zeichen für HTML kodieren. */
const safe = (/** @type {string} */ s) => s.replaceAll('{', '&#123;').replaceAll('}', '&#125;');
const text = (/** @type {string} */ s) =>
	safe(s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'));

const topicsBlock = (/** @type {unknown} */ list) => {
	const items = pairs(list);
	if (!items.length) return '';
	return [
		'\t<div class="z-author-header__topics">',
		'\t\t<span class="z-author-header__topics-title">Schwerpunkte</span>',
		...items.map(([label, href]) => `\t\t${safe(instantiate(topic, { label, href }))}`),
		'\t</div>\n'
	].join('\n');
};

const contactBlock = (/** @type {unknown} */ list) => {
	const items = pairs(list);
	if (!items.length) return '';
	return [
		'\t<div class="z-author-header__contact">',
		'\t\t<span class="z-author-header__contact-title">Kontakt und Plattformen</span>',
		...items.map(([label, href]) => {
			const icon = PLATFORM_ICONS[label.toLowerCase()];
			const svg = icon
				? `<svg class="svg-symbol z-icon" aria-hidden="true"><use href="#svg-${icon}"></use></svg> `
				: '';
			return `\t\t<a class="z-text-button z-author-header__contact-link" href="${text(href)}">${svg}<span>${text(label)}</span></a>`;
		}),
		'\t</div>\n'
	].join('\n');
};

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'author-header',
	name: 'Author Header',
	category: 'Inhalt',
	level: 'organism',
	root: 'z-author-header',
	extraClasses: [
		'z-author-header__info',
		'z-author-header__kicker',
		'z-author-header__name',
		'z-author-header__summary',
		'z-author-header__image',
		'z-author-header__topics',
		'z-author-header__topics-title',
		'z-author-header__profile',
		'z-author-header__following',
		'z-author-header__contact',
		'z-author-header__contact-title',
		'z-author-header__contact-link'
	],
	files: { css: 'author-header.css' },
	preview: 'fill',
	exampleTexts: ['Internationale Politik', 'Europa/Balkan'],
	template: [
		'<div class="z-author-header{classes}">',
		'\t<div class="z-author-header__info">',
		'{kickerBlock}\t\t<h1 class="z-author-header__name">{name}</h1>',
		'{roleBlock}\t</div>',
		'\t<div class="z-author-header__image">',
		'\t\t<img src="{image}" width="460" height="460" alt="{imageAlt}">',
		'\t</div>',
		'{topicsBlock}{bioBlock}{followBlock}{contactBlock}</div>'
	].join('\n'),
	// Leere Angaben lassen ihre Zeile ganz weg; das Bild fällt bei unsicherer Adresse auf den Platzhalter.
	derive: (values) => ({
		image: imageSrc(values.imageSrc, placeholder, placeholder),
		kickerBlock: String(values.kicker ?? '').trim()
			? '\t\t<p class="z-author-header__kicker">{kicker}</p>\n'
			: '',
		roleBlock: String(values.role ?? '').trim()
			? '\t\t<div class="z-author-header__summary">{role}</div>\n'
			: '',
		topicsBlock: topicsBlock(values.topics),
		// Profil: Biografie und, wie auf zeit.de, darunter die Stelle für den Fragebogen.
		bioBlock:
			String(values.bio ?? '').trim() ||
			values.withQuestions === true ||
			values.withQuestions === 'true'
				? `\t<div class="z-author-header__profile">\n${String(values.bio ?? '').trim() ? '\t\t<p>{bio}</p>\n' : ''}{questionsSlot}\t</div>\n`
				: '',
		followBlock:
			values.follow === false || values.follow === 'false'
				? ''
				: `\t<div class="z-author-header__following">\n\t\t${safe(instantiate(followButton, { label: 'Folgen', followingLabel: 'Gefolgt' }))}\n\t</div>\n`,
		contactBlock: contactBlock(values.contacts)
	}),
	props: {
		name: {
			type: 'text',
			example: true,
			default: 'Lena Hartmann',
			description: 'Name der Autorin oder des Autors; die h1 der Seite.'
		},
		kicker: {
			type: 'text',
			default: '',
			description:
				'Kleine Zeile über dem Namen, etwa „Autor:in“. Leer lassen, wenn sie nicht gebraucht wird; die gespeicherte Seite von zeit.de zeigt keine.'
		},
		role: {
			type: 'text',
			example: true,
			default: 'Redakteurin im Ressort Wirtschaft, DIE ZEIT',
			description: 'Funktion, eine Zeile unter dem Namen. Leer: die Zeile entfällt.'
		},
		bio: {
			type: 'text',
			example: true,
			default:
				'Lena Hartmann schreibt über Inflation, Energie und den Mittelstand. Sie kam 2019 zur ZEIT.',
			description:
				'Biografie als ein Absatz. Leer: der Absatz entfällt. zeit.de kürzt nach 300 Zeichen und zeigt den Rest nach „weiterlesen“; das Paket zeigt den Text ganz.'
		},
		topics: {
			type: 'text',
			default:
				'Internationale Politik|https://www.zeit.de/politik/ausland/index; Europa/Balkan|https://www.zeit.de/thema/europapolitik',
			list: ['Name', 'Adresse'],
			description:
				'Schwerpunkte als Liste, je Eintrag Name und Adresse ([["Europa", "/thema/europa"], …] oder „Name|Adresse; …“); jeder wird ein Topic. Leer: die Zeile entfällt. Auf zeit.de zwei bis drei.'
		},
		withQuestions: {
			type: 'boolean',
			default: false,
			description:
				'Stelle „Fragebogen“ im Profil unter der Biografie, wie auf zeit.de. Hinein gehört Author Questions (zds render author-header mit children {"Fragebogen": [author-questions]}).',
			vars: {
				questionsSlot: [
					'',
					'\t\t<!-- Fragebogen: Fragen und Antworten aus zds render author-questions -->\n'
				]
			}
		},
		follow: {
			type: 'boolean',
			default: true,
			description: 'Knopf „Folgen“ (Follow Button) unter der Biografie.'
		},
		contacts: {
			type: 'text',
			list: ['Name', 'Adresse'],
			default: 'Facebook|https://www.facebook.com/beispiel; X|https://x.com/beispiel',
			description:
				'Kontakt und Plattformen als Liste, je Eintrag Name und Adresse ([["X", "https://x.com/…"], …] oder „Name|Adresse; …“); Reihenfolge: Nachricht, anonymer Briefkasten, Plattformen nach Alphabet, PGP-Key, weitere Links. Bekannte Plattformen (Facebook, Instagram, X, Tiktok, Signal, Telegram, Threema, Jabber, Nachricht, PGP-Key) bekommen ihr Icon. Leer: die Zeile samt Linie entfällt.'
		},
		imageSrc: {
			type: 'text',
			default: '',
			description:
				'Adresse des Porträts (https://…, Pfad oder data:image/…), quadratisch; wird rund gezeigt, 72 px, ab 48em 190 px. Leer oder unsicher (javascript: und andere): grauer Platzhalter.'
		},
		imageAlt: {
			type: 'text',
			default: '',
			description: 'Auf zeit.de der Name der Person. Leer lassen, wenn das Bild nur schmückt.'
		}
	},
	states: { default: { label: 'Ruhe', implemented: true } },
	rules: [
		{
			id: 'author-header/one',
			fix: 'Nur einen Author Header je Seite; weitere Personen als Teaser (layout=cell, subject=author).',
			level: 'error',
			text: 'Der Author Header trägt die h1 und steht einmal oben auf der Seite, an Stelle des Page Header.',
			check: ({ byClass, line }) =>
				byClass('z-author-header')
					.slice(1)
					.map((el) => ({
						rule: 'author-header/one',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Zweiter Author Header auf der Seite.',
						suggestion: 'Nur einen behalten; weitere Personen als Teaser zeigen.'
					}))
		}
	],
	anatomy: {
		parts: [
			{
				selector: '.z-author-header__name',
				label: 'Name',
				text: '26 px, ab 48em 42 px, fett.',
				properties: ['font-size', 'line-height']
			},
			{
				selector: '.z-author-header__image img',
				label: 'Porträt',
				text: 'Rund, 72 px, ab 48em 190 px, rechts neben dem Text.',
				properties: ['width', 'border-radius']
			},
			{
				selector: '.z-author-header__contact',
				label: 'Kontakt und Plattformen',
				text: 'Eigene Zeile unter einer Linie, Links als Text Buttons.',
				properties: ['border-top', 'column-gap']
			}
		]
	},
	related: ['page-header', 'follow-button', 'topic', 'text-button', 'author-questions'],
	provenance: {
		source:
			'zeit.de-Stylesheet (web.site/centerpage/author.css) und gespeicherte Autorenseite, beides vom 2026-11-30'
	}
};
