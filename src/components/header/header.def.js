// @ts-check
// Markup nach der gespeicherten Politik-Seite von zeit.de (27.11.2026). Abweichungen des Pakets:
// Icons aus dem Sprite; der Konto-Knopf zeigt „Anmelden“ bzw. eingeloggt „Konto“ als Text (ein
// Personen-Icon fehlt im Icon-Paket); das Kontomenü besteht aus Button, Text Button und Button Group
// des Pakets; Logo-Überschrift
// abschaltbar. Das Logo ist das Sprite-Symbol svg-logo-zeit, das die Seite bereitstellt.
import { escapeHtml, instantiate, listEntries } from '../../core/instantiate.js';
import button from '../button/button.def.js';
import buttonGroup from '../button-group/button-group.def.js';
import textButton from '../text-button/text-button.def.js';

const icon = (/** @type {string} */ name, /** @type {string} */ cls) =>
	`<svg class="svg-symbol z-icon z-icon-stroke ${cls}" aria-hidden="true"><use href="#svg-${name}"></use></svg>`;

const indent = (/** @type {string} */ html, /** @type {number} */ tabs) =>
	html
		.split('\n')
		.map((l) => '\t'.repeat(tabs) + l)
		.join('\n');

const link = (/** @type {string} */ label, /** @type {string} */ path) =>
	`\t\t\t\t<li><a class="z-header__link" href="https://www.zeit.de/${path}">${label}</a></li>`;

const RESSORTS = [
	['Politik', 'politik/index'],
	['Wirtschaft', 'wirtschaft/index'],
	['Gesellschaft', 'gesellschaft/index'],
	['Feuilleton', 'feuilleton/index'],
	['Wissenschaft', 'wissenschaft/index'],
	['Digital', 'digital/index'],
	['Arbeit', 'arbeit/index'],
	['Campus', 'campus/index']
];
const FORMATS = [
	['Podcasts', 'podcasts/index'],
	['Video', 'video/index'],
	['Newsletter', 'newsletter/index'],
	['Schlagzeilen', 'news/index']
];

const MENU = [
	'\t\t<nav class="z-header__content z-header__content--main" id="{id}-menu" aria-label="Navigation" aria-hidden="{menuHidden}">',
	'\t\t\t<ul class="z-header__section">',
	'\t\t\t\t<li>',
	'\t\t\t\t\t<form class="z-header__search-form" role="search" aria-label="Suche" action="https://www.zeit.de/suche/index">',
	'\t\t\t\t\t\t<div class="z-header__search-container">',
	'\t\t\t\t\t\t\t<label for="{id}-query" class="visually-hidden">suchen</label>',
	'\t\t\t\t\t\t\t<input class="z-header__search-input" id="{id}-query" name="q" type="search" placeholder="Suche">',
	`\t\t\t\t\t\t\t<button class="z-header__search-button" type="submit" aria-label="Suche starten">${icon('search', 'z-header__search-icon')}</button>`,
	'\t\t\t\t\t\t</div>',
	'\t\t\t\t\t</form>',
	'\t\t\t\t</li>',
	'\t\t\t</ul>',
	'\t\t\t<ul class="z-header__section z-header__section--bold">',
	link('Startseite', 'index'),
	'\t\t\t</ul>',
	'\t\t\t<ul class="z-header__section z-header__section--split z-header__section--border z-header__section--bold">',
	...RESSORTS.map(([l, p]) => link(l, p)),
	'\t\t\t</ul>',
	'\t\t\t<ul class="z-header__section z-header__section--border z-header__section--bold">',
	...FORMATS.map(([l, p]) => link(l, p)),
	'\t\t\t</ul>',
	'\t\t</nav>'
].join('\n');

const ACCOUNT_OPEN =
	'\t\t<nav class="z-header__content z-header__content--account" id="{id}-account" aria-label="Nutzermenü" aria-hidden="{accountHidden}">';

const APPEARANCE = [
	'\t\t\t<ul class="z-header__section">',
	'\t\t\t\t<li>',
	// data-color-scheme-toggle: Daran erkennt button-group.js den Umschalter des Farbschemas.
	indent(
		instantiate(buttonGroup, { label: 'Erscheinungsbild' }).replace(
			'<ul class="z-button-group"',
			'<ul class="z-button-group" data-color-scheme-toggle'
		),
		5
	),
	'\t\t\t\t</li>',
	'\t\t\t</ul>',
	'\t\t</nav>'
];

const ACCOUNT = [
	ACCOUNT_OPEN,
	'\t\t\t<ul class="z-header__section z-header__section--border">',
	'\t\t\t\t<li>',
	indent(
		instantiate(button, { type: 'button', variant: 'primary', fullwidth: true, label: 'Anmelden' }),
		5
	),
	'\t\t\t\t</li>',
	'\t\t\t</ul>',
	...APPEARANCE
].join('\n');

/** Button des Pakets als Link: zeit.de setzt die Button-Klassen hier auf ein <a href>. */
const asLink = (/** @type {string} */ html, /** @type {string} */ href) =>
	html.replace(/^<button type="button"/, `<a href="${href}"`).replace(/<\/button>$/, '</a>');

/** Icon-Link im Nutzermenü: Text Button des Pakets als Link, Icon vor der Beschriftung. */
const iconLink = (
	/** @type {string} */ label,
	/** @type {string} */ href,
	/** @type {string} */ name,
	/** @type {boolean} */ stroke
) =>
	`\t\t\t\t<li>${instantiate(textButton, { element: 'link', href, label })
		.replace('class="z-text-button', 'class="z-header__icon-link z-text-button')
		.replace(
			`>${label}</a>`,
			`><svg class="svg-symbol z-icon${stroke ? ' z-icon-stroke' : ''}" aria-hidden="true"><use href="#svg-${name}"></use></svg><span>${label}</span></a>`
		)}</li>`;

const accountLink = (/** @type {string} */ label, /** @type {string} */ href) =>
	`\t\t\t\t<li><a class="z-header__link" href="${href}">${label}</a></li>`;

/** Nutzermenü eingeloggt, nach den eingeloggt gespeicherten Seiten „Verwalten“ und „Schlagzeilen“. */
const ACCOUNT_SIGNED_IN = [
	ACCOUNT_OPEN,
	'\t\t\t<ul class="z-header__section z-header__section--border">',
	'\t\t\t\t<li>',
	'\t\t\t\t\t<p class="z-header__promo-title" role="heading" aria-level="3"><span>{promoTitle}</span></p>',
	'\t\t\t\t\t<p class="z-header__promo-text">{promoText}</p>',
	indent(
		asLink(
			instantiate(button, { variant: 'zplus', fullwidth: true, label: 'Inhalte entdecken' }),
			'https://www.zeit.de/exklusive-zeit-artikel'
		),
		5
	),
	'\t\t\t\t</li>',
	'\t\t\t</ul>',
	'\t\t\t<ul class="z-header__section z-header__section--border">',
	iconLink('Merkliste', 'https://www.zeit.de/konto/listen/merkliste', 'bookmarks-filled', false),
	iconLink(
		'Gefolgte Inhalte',
		'https://www.zeit.de/gefolgte-inhalte/index',
		'checkmarks-filled',
		false
	),
	iconLink('Kommentare', 'https://profile.zeit.de/#comments', 'comment', true),
	'\t\t\t</ul>',
	'\t\t\t<ul class="z-header__section z-header__section--border">',
	'\t\t\t\t<li><p class="z-header__username" role="heading" aria-level="2">Ihr ZEIT Konto</p></li>',
	accountLink('Mein Konto', 'https://www.zeit.de/konto'),
	accountLink('E-Paper', 'https://premium.zeit.de/abo/diezeit'),
	accountLink('Ausgabenarchiv', 'https://www.zeit.de/archiv'),
	accountLink('Abmelden', 'https://meine.zeit.de/abmelden'),
	'\t\t\t</ul>',
	...APPEARANCE
].join('\n');

/** Abo-Link nur für Gäste; der Zeilenumbruch davor hält das Markup der Vorgabe unverändert. */
const SUBSCRIPTION_LINK =
	'\n\t\t\t<a class="z-header__subscription-link" href="https://premium.zeit.de/probe-abo"><span>Abo testen</span></a>';

/** Vorgabe der Themenleiste wie auf zeit.de am 28.11.2026: „Name|Adresse“, durch Semikolon getrennt. */
const TOPICS =
	'Schwarz-rote Koalition|https://www.zeit.de/thema/schwarz-rote-koalition; Berlin|https://www.zeit.de/thema/berlin; Donald Trump|https://www.zeit.de/thema/donald-trump; Alle Themen|https://www.zeit.de/thema/index';

/** Liveblog vorn in der Leiste, gleiches Format; leer = kein Liveblog. */
const LIVEBLOG = 'Ukraine-Liveblog|https://www.zeit.de/politik/ausland/ukraine-liveblog';

/** „Name|Adresse; …“ in Paare zerlegen. Nur echte Ziele: http(s), Pfade, Anker; kein javascript:. */
const topicPairs = (/** @type {unknown} */ list) =>
	listEntries(list).filter(([label, href]) => label && /^(https?:\/\/|\/|#)/.test(href ?? ''));

/** Themen-Links; Name und Adresse escaped, weil sie nicht über die Texte von instantiate laufen. */
const topicItems = (/** @type {unknown} */ list) =>
	topicPairs(list)
		.map(
			([label, href]) =>
				`\t\t\t\t<li><a class="z-header__topics-link" href="${escapeHtml(href)}">${escapeHtml(label)}</a></li>`
		)
		.join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'header',
	name: 'Header',
	category: 'Navigation',
	level: 'organism',
	root: 'z-header',
	extraClasses: [
		'z-header--sticky',
		'z-header--transparent',
		'z-header__navigation',
		'z-header__area',
		'z-header__area--main',
		'z-header__area--logo',
		'z-header__area--account',
		'z-header__button',
		'z-header__button--main',
		'z-header__button--account',
		'z-header__menu-icon',
		'z-header__logo',
		'z-header__subscription-link',
		'z-header__content',
		'z-header__content--main',
		'z-header__content--account',
		'z-header__section',
		'z-header__section--bold',
		'z-header__section--split',
		'z-header__section--border',
		'z-header__section-headline',
		'z-header__search-form',
		'z-header__search-container',
		'z-header__search-input',
		'z-header__search-button',
		'z-header__search-icon',
		'z-header__link',
		'z-header__liveblogs-topics',
		'z-header__liveblog',
		'z-header__liveblog-prefix',
		'z-header__liveblog-badge',
		'z-header__topics',
		'z-header__topics-list',
		'z-header__topics-link',
		'z-header__promo-title',
		'z-header__promo-text',
		'z-header__icon-link',
		'z-header__username'
	],
	files: { css: 'header.css', js: 'header.js' },
	// Beispielthemen der Leiste (Vorgaben von liveblog und topicLinks): check meldet sie auf fertigen Seiten.
	exampleTexts: ['Ukraine-Liveblog', 'Schwarz-rote Koalition', 'Donald Trump'],
	preview: 'fill',
	template: [
		'<header class="z-header z-header--sticky{classes}">',
		'\t<div class="z-header__navigation">',
		'\t\t<div class="z-header__area z-header__area--main">',
		`\t\t\t<a class="z-header__button z-header__button--main" role="button" href="#{id}-menu" aria-controls="{id}-menu" aria-expanded="{menuExpanded}" title="Navigation">${icon('menu', 'z-header__menu-icon')}<span>Menü</span></a>`,
		'\t\t</div>',
		MENU,
		'\t\t<{logoTag} class="z-header__area z-header__area--logo"><a href="https://www.zeit.de/index"><svg class="svg-symbol z-header__logo" width="224" height="34" role="img" aria-label="{logoLabel}"><use href="#svg-logo-zeit"></use></svg></a></{logoTag}>',
		'\t\t<div class="z-header__area z-header__area--account">{subscriptionLink}',
		'\t\t\t<a class="z-header__button z-header__button--account" role="button" href="#{id}-account" aria-controls="{id}-account" aria-expanded="{accountExpanded}" title="Nutzermenü"><span>{accountLabel}</span></a>',
		'\t\t</div>',
		'{accountMenu}',
		'\t</div>',
		'{topicBar}</header>'
	].join('\n'),
	derive: (values) => {
		const [live] = topicPairs(String(values.liveblog ?? LIVEBLOG));
		return {
			topicItems: topicItems(values.topicLinks ?? TOPICS),
			liveblogNav: live
				? [
						'',
						'\t\t<nav class="z-header__liveblog" aria-label="Liveblogs">',
						'\t\t\t<span class="z-header__liveblog-prefix"><span class="z-header__liveblog-badge"></span></span>',
						`\t\t\t<ul class="z-header__topics-list"><li><a class="z-header__topics-link" href="${escapeHtml(live[1])}">${escapeHtml(live[0])}</a></li></ul>`,
						'\t\t</nav>'
					].join('\n')
				: ''
		};
	},
	props: {
		openMenu: {
			type: 'enum',
			aliases: ['open'],
			default: 'none',
			description:
				'Welches Menü offen ist: none keins, menu das Menü, account das Nutzermenü. Im Produkt öffnet und schließt das Skript die Menüs (header.js); offen gerendert nur für Vorschau und Doku.',
			options: {
				none: {
					label: 'Zu',
					vars: {
						menuHidden: 'true',
						menuExpanded: 'false',
						accountHidden: 'true',
						accountExpanded: 'false'
					}
				},
				menu: {
					label: 'Menü offen',
					vars: {
						menuHidden: 'false',
						menuExpanded: 'true',
						accountHidden: 'true',
						accountExpanded: 'false'
					}
				},
				account: {
					label: 'Nutzermenü offen',
					vars: {
						menuHidden: 'true',
						menuExpanded: 'false',
						accountHidden: 'false',
						accountExpanded: 'true'
					}
				}
			}
		},
		transparent: {
			type: 'boolean',
			default: false,
			description:
				'Durchsichtig über einem Bildkopf (article-header layout=fullwidth): weiße Schrift, keine Linie, Abo-Link als helle Fläche; liegt oben auf der Seite über dem Bild. Auf dem Handy wird der Kopf weiß, sobald ein Menü offen ist.',
			class: 'z-header--transparent'
		},
		signedIn: {
			type: 'boolean',
			default: false,
			description:
				'Eingeloggt wie auf zeit.de: kein „Abo testen“, der Konto-Knopf heißt „Konto“, das Nutzermenü zeigt den Dank an Abonnenten, Merkliste, Gefolgte Inhalte, Kommentare und die Konto-Links. Aus: Gäste mit „Abo testen“ und „Anmelden“.',
			vars: {
				subscriptionLink: [SUBSCRIPTION_LINK, ''],
				accountLabel: ['Anmelden', 'Konto'],
				accountMenu: [ACCOUNT, ACCOUNT_SIGNED_IN]
			}
		},
		promoTitle: {
			type: 'text',
			onlyWith: 'signedIn',
			example: false,
			default: 'Danke, dass Sie DIE ZEIT nutzen.',
			description: 'Nur mit signedIn: Überschrift des Danks im Nutzermenü.'
		},
		promoText: {
			type: 'text',
			onlyWith: 'signedIn',
			example: true,
			default:
				'Mit Ihrem Digital-Abonnement steht Ihnen das gesamte Angebot auf zeit.de offen. Eine Auswahl exklusiver Inhalte haben wir für Sie zusammengestellt.',
			description:
				'Nur mit signedIn: Text unter dem Dank, passend zum Abo der Leserin oder des Lesers (die Vorgabe gilt für ein Digital-Abo).'
		},
		withTopics: {
			type: 'boolean',
			aliases: ['topics'],
			default: true,
			description:
				'Leiste unter dem Kopf mit Liveblog und Themen-Links, wie auf den Übersichtsseiten von zeit.de.',
			vars: {
				topicBar: [
					'',
					[
						'\t<div class="z-header__liveblogs-topics">{liveblogNav}',
						'\t\t<nav class="z-header__topics" aria-label="Themen">',
						'\t\t\t<ul class="z-header__topics-list">',
						'{topicItems}',
						'\t\t\t</ul>',
						'\t\t</nav>',
						'\t</div>',
						''
					].join('\n')
				]
			}
		},
		liveblog: {
			type: 'text',
			example: true,
			onlyWith: 'withTopics',
			default: LIVEBLOG,
			description:
				'Nur mit withTopics: ein Liveblog vorn in der Leiste, mit rotem Punkt, als „Name|Adresse“. Leer lassen, wenn es keinen gibt.'
		},
		id: {
			type: 'text',
			default: 'z-header',
			description:
				'Präfix für die ids von Menü, Nutzermenü und Suchfeld ({id}-menu, {id}-account, {id}-query). Nur ändern, wenn zwei Köpfe auf einer Seite stehen.',
			internal: true
		},
		topicLinks: {
			type: 'text',
			example: true,
			onlyWith: 'withTopics',
			list: ['Name', 'Adresse'],
			default: TOPICS,
			description:
				'Nur mit withTopics: die Themen der Leiste als Liste, je Eintrag Name und Adresse, etwa [["Klima", "https://www.zeit.de/thema/klima"], ["Alle Themen", "https://www.zeit.de/thema/index"]] oder „Klima|https://www.zeit.de/thema/klima; Alle Themen|https://www.zeit.de/thema/index“. Die Vorgabe sind Beispielthemen von zeit.de; für eine echte Seite die eigenen setzen oder withTopics=false.'
		},
		logoHeading: {
			type: 'boolean',
			default: false,
			description:
				'Logo als Überschrift (h1) — auf Übersichtsseiten wie bei zeit.de, mit dem Seitentitel als Name. Auf Artikelseiten aus, dort ist die Überschrift des Artikels die h1.',
			vars: { logoTag: ['div', 'h1'] }
		},
		logoLabel: {
			type: 'text',
			default: 'DIE ZEIT',
			description:
				'Name des Logos für Screenreader. Mit logoHeading der Titel der Seite (zeit.de: „Politik - aktuelle Nachrichten und Reportagen“).'
		}
	},
	states: {
		default: { label: 'Zu', implemented: true },
		menu: { label: 'Menü offen', implemented: true, values: { openMenu: 'menu' } },
		account: { label: 'Nutzermenü offen', implemented: true, values: { openMenu: 'account' } },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-header__button',
			note: 'Erzwungen am Menü-Knopf: getönte Fläche.'
		}
	},
	rules: [
		{
			id: 'header/menu-sync',
			fix: 'aria-expanded am Knopf und aria-hidden am Menü gemeinsam umschalten (offen: true und false).',
			level: 'error',
			text: 'Menü-Knopf und Menü sagen dasselbe: aria-expanded="true" am Knopf heißt aria-hidden="false" am Menü, auf das aria-controls zeigt.',
			check: ({ byClass, line, root }) =>
				byClass('z-header__button').flatMap((btn) => {
					const id = btn.getAttribute('aria-controls');
					const menu = id ? root.querySelector(`#${id}`) : null;
					if (!menu) return [];
					const open = btn.getAttribute('aria-expanded') === 'true';
					const shown = menu.getAttribute('aria-hidden') === 'false';
					return open === shown
						? []
						: [
								{
									rule: 'header/menu-sync',
									level: /** @type {const} */ ('error'),
									line: line(btn),
									message: `aria-expanded="${btn.getAttribute('aria-expanded')}" am Knopf, aria-hidden="${menu.getAttribute('aria-hidden')}" am Menü.`,
									suggestion:
										'aria-expanded am Knopf und aria-hidden am Menü gemeinsam umschalten (offen: true und false).'
								}
							];
				})
		},
		{
			id: 'header/logo-name',
			fix: 'aria-label am Logo setzen: „DIE ZEIT“ oder, als Überschrift, den Seitentitel.',
			level: 'error',
			text: 'Das Logo hat einen Namen (aria-label); als Überschrift ist es der Titel der Seite.',
			check: ({ byClass, line }) =>
				byClass('z-header__logo')
					.filter((el) => !el.getAttribute('aria-label'))
					.map((el) => ({
						rule: 'header/logo-name',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Logo ohne aria-label.',
						suggestion:
							'aria-label am Logo setzen: „DIE ZEIT“ oder, als Überschrift, den Seitentitel.'
					}))
		}
	],
	behavior: {
		entries: [
			{
				trigger: 'Klick auf „Menü“ oder das Konto (.z-header__button mit aria-controls)',
				effect:
					'Menü öffnet oder schließt: aria-expanded am Knopf, aria-hidden am Menü, data-open am Kopf; der Sprung zum Anker unterbleibt',
				source: 'beides'
			},
			{
				trigger: 'Ein Menü öffnet, das andere ist offen',
				effect: 'das andere schließt (immer nur eins offen)',
				source: 'beides'
			},
			{
				trigger: 'Taste Enter auf dem Knopf',
				effect: 'wie Klick (der Knopf ist ein Link mit role="button"; das Skript löst click aus)',
				source: 'beides',
				keys: ['Enter']
			},
			{
				trigger: 'Taste Escape, ein Menü offen',
				effect: 'alle Menüs schließen, Fokus auf den Knopf des offenen Menüs',
				source: 'beides',
				keys: ['Escape']
			},
			{
				trigger: 'Klick außerhalb von .z-header__content',
				effect: 'alle Menüs schließen',
				source: 'beides'
			},
			{
				trigger: 'Öffnen',
				effect: '--nav-height am Kopf = Unterkante des Kopfs (Höhe des Menüs auf dem Handy)',
				source: 'beides'
			},
			{
				trigger: 'Leertaste auf dem Knopf',
				effect: 'wie Klick',
				source: 'beides',
				keys: [' ']
			},
			{
				trigger: 'Fokus verlässt das offene Menü (Tab)',
				effect: 'Menü schließt',
				source: 'beides'
			},
			{
				trigger: 'Öffnen',
				effect:
					'Klasse no-scroll am <html>, bis kein Menü mehr offen ist (die Seite dahinter scrollt nicht)',
				source: 'beides'
			},
			{
				trigger: 'Öffnen',
				effect:
					'prevent-click am Hauptinhalt und ein durchsichtiger Hintergrund (.navigation-backdrop) fangen den Klick daneben ab',
				source: 'zeit.de'
			},
			{
				trigger: 'Seite mit #<Menü-id> in der Adresse geladen',
				effect: 'Menü öffnet, Knopf bekommt den Fokus, die Raute verschwindet aus der Adresse',
				source: 'beides'
			},
			{
				trigger: 'Scrollen (klebender Kopf)',
				effect:
					'nur mit z-header--sticky: unterhalb des Kopfs (Höhe + 10 px) data-sticky="true"; ab 5 px hochscrollen blendet ihn ein (data-go="in"), runterscrollen aus (data-go="out"); scroll-padding-top = Kopfhöhe',
				source: 'beides'
			},
			{
				trigger: 'Fokus in den ausgeblendeten klebenden Kopf (Tab)',
				effect:
					'Kopf blendet sich ein (data-go="in"); ein versteckter fokussierter Kopf wäre nicht bedienbar',
				source: 'paket'
			},
			{
				trigger: 'Klick auf den Umschalter „Erscheinungsbild“',
				effect: 'siehe button-group: Farbschema am <html>, gespeichert in localStorage',
				source: 'beides'
			}
		],
		notHandled: [
			'keine Pfeiltasten im Menü',
			'keine Fokusfalle; das Menü wird nicht inert, nur aria-hidden',
			'Schließt das Menü, weil der Fokus es verlässt, bleibt der Fokus, wo er ist (zeit.de setzt ihn zurück auf das Element vor dem Öffnen)'
		]
	},
	related: ['button', 'button-group', 'search-form', 'page'],
	anatomy: {
		parts: [
			{
				selector: '.z-header__navigation',
				label: 'Leiste',
				text: 'Drei Spalten: Menü links, Logo in der Mitte, Abo und Konto rechts; feine Linie unten.',
				properties: ['grid-template-columns', 'border-bottom', 'padding']
			},
			{
				selector: '.z-header__logo',
				label: 'Logo',
				text: '22 px hoch, ab 768 px 34 px.',
				properties: ['height']
			},
			{
				selector: '.z-header__subscription-link',
				label: 'Abo-Link',
				text: 'Rot und fett, auf dem Handy ausgeblendet.',
				properties: ['color', 'font-weight']
			},
			{
				selector: '.z-header__liveblogs-topics',
				label: 'Themenleiste',
				text: 'Liveblog mit rotem Punkt, dann Themen-Links; waagrecht scrollbar.',
				properties: ['font-size', 'padding', 'overflow-x']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (navigation.css) und gespeicherte Politik-Seite, beides vom 2026-11-27; eingeloggtes Nutzermenü nach zwei eingeloggt gespeicherten Seiten (2026-11-30); Kontomenü aus Button, Text Button und Button Group'
	},
	// Figma: Komponenten-Set „Web Header“ in der ZDS-Library
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=672-624'
	}
};
