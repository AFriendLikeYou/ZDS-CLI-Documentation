// @ts-check
// Markup nach gespeicherten Seiten von zeit.de (Podcast-Artikel, Podcast-Übersicht, 28.11.2026):
// Menüs „Podcast abonnieren“ (.popover.js-show-podcast-feed) und „Teilen“ (Artikel, .js-sharing-menu). Abweichungen des Pakets: Klassen auf z-,
// Icons aus dem Sprite (für den RSS-Feed gibt es keins, dort steht link), type="button" am Auslöser.
import { headingLevel } from '../heading-level.js';
import {
	PLATFORM_EXAMPLE_HREFS,
	platformEntries,
	platformLinksProp
} from '../podcast-platforms.js';

const icon = (/** @type {string} */ name, /** @type {boolean} */ stroke) =>
	`<svg class="svg-symbol z-icon${stroke ? ' z-icon-stroke' : ''}" aria-hidden="true"><use href="#svg-${name}"></use></svg>`;

const link = (
	/** @type {string} */ href,
	/** @type {string} */ name,
	/** @type {boolean} */ stroke,
	/** @type {string} */ text
) =>
	`\t\t\t<li class="z-popover__item"><a class="z-popover__link" href="${href}">${icon(name, stroke)}${text}</a></li>`;

/** Podcast abonnieren: je Plattform ein Link (platformLinks); RSS-Feed und andere mit Link-Icon. */
const feed = (/** @type {unknown} */ list) =>
	platformEntries(list)
		.map(({ name, href, icon, rss }) =>
			link(
				href,
				rss ? 'link' : (icon ?? 'link'),
				rss || !icon,
				rss ? 'Podcast als RSS-Feed' : `Podcast bei ${name}`
			)
		)
		.join('\n');

/** Teilen: Ziele wie auf zeit.de; die Seite setzt die Adresse des Artikels ein ({shareUrl}). */
const SHARE = [
	link(
		'https://www.facebook.com/sharer/sharer.php?u={shareUrl}',
		'social-facebook',
		false,
		'Facebook'
	),
	link('https://twitter.com/intent/tweet?url={shareUrl}', 'social-x', false, 'X'),
	link(
		'https://share.flipboard.com/bookmarklet/popout?v=2&amp;url={shareUrl}',
		'social-flipboard',
		false,
		'Flipboard'
	),
	link('whatsapp://send?text={shareUrl}', 'social-whatsapp', false, 'WhatsApp'),
	link('https://t.me/share/url?url={shareUrl}', 'social-telegram', false, 'Telegram'),
	link('fb-messenger://share/?link={shareUrl}', 'social-messenger', false, 'Facebook Messenger'),
	link('mailto:?body={shareUrl}', 'mail', true, 'E-Mail')
].join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'popover',
	name: 'Popover',
	category: 'Aktionen',
	level: 'molecule',
	root: 'z-popover',
	// Die Plattform-Adressen der Vorgabe gehören zu „Alles gesagt?“: check meldet sie auf fertigen Seiten.
	exampleTexts: PLATFORM_EXAMPLE_HREFS,
	extraClasses: [
		'z-popover__trigger',
		'z-popover__modal',
		'z-popover__header',
		'z-popover__header--mobile',
		'z-popover__headline',
		'z-popover__close-button',
		'z-popover__items',
		'z-popover__item',
		'z-popover__link',
		'z-text-button',
		'z-text-button--icon'
	],
	files: { css: 'popover.css', js: 'popover.js' },
	// Geöffnet liegt der Dialog über dem Auslöser; die Vorschau braucht Platz darüber.
	preview: 'frame',
	template: [
		'<div class="z-popover{classes}">',
		`\t<button type="button" class="z-text-button z-popover__trigger" aria-haspopup="dialog" aria-expanded="{expanded}">{triggerIcon}{triggerText}</button>`,
		'\t<dialog class="z-popover__modal" aria-label="{menuTitle}"{openAttr}>',
		'\t\t<form method="dialog" class="z-popover__header z-popover__header--mobile">',
		'\t\t\t<{headingLevel} class="z-popover__headline">{menuTitle}</{headingLevel}>',
		`\t\t\t<button type="submit" class="z-popover__close-button z-text-button z-text-button--icon" aria-label="Schließen">${icon('close', true)}</button>`,
		'\t\t</form>',
		'\t\t<ul class="z-popover__items">',
		'{items}',
		'\t\t</ul>',
		'\t</dialog>',
		'</div>'
	].join('\n'),
	derive: (values) => {
		const share = values.menu === 'share';
		return {
			feedItems: share ? '' : feed(values.platformLinks),
			triggerText: values.label ? '{label}' : share ? 'Teilen' : 'Abonnieren',
			menuTitle: values.title ? '{title}' : share ? 'Teilen' : 'Podcast abonnieren'
		};
	},
	props: {
		menu: {
			type: 'enum',
			default: 'podcastFeed',
			description:
				'Welches Menü. Podcast abonnieren (podcastFeed): Spotify, Apple Podcasts, Deezer, RSS-Feed (am Podcast Player). Teilen (share): Facebook, X, Flipboard, WhatsApp, Telegram, Messenger, E-Mail (in den Aktionen eines Artikels).',
			options: {
				podcastFeed: {
					label: 'Podcast abonnieren',
					vars: { triggerIcon: icon('podcast-subscribe', true), items: '{feedItems}' }
				},
				share: { label: 'Teilen', vars: { triggerIcon: icon('share', true), items: SHARE } }
			}
		},
		platformLinks: { ...platformLinksProp(), onlyWith: { menu: 'podcastFeed' } },
		shareUrl: {
			type: 'text',
			example: true,
			onlyWith: { menu: 'share' },
			default: 'https%3A%2F%2Fwww.zeit.de%2Fwirtschaft%2F2026-11%2Fgucci-preise-luxus',
			description:
				'Nur Teilen: Adresse des Artikels, URL-kodiert (encodeURIComponent), für die Teilen-Links.'
		},
		open: {
			type: 'boolean',
			default: false,
			description:
				'Geöffnet ausliefern, nur für Vorschau und Doku. Auf Seiten geschlossen lassen; popover.js öffnet ihn beim Klick (Handy als Blatt von unten, ab 48em als Sprechblase über dem Auslöser).',
			vars: { openAttr: ['', ' open'], expanded: ['false', 'true'] }
		},
		headingLevel: headingLevel(
			'h3',
			'Ebene der Überschrift im Blatt auf dem Handy (ab 48em ausgeblendet): h3 wie auf zeit.de, wenn der Popover in einem Abschnitt mit h2 steht; sonst eine Stufe unter der Überschrift darüber.'
		),
		label: {
			type: 'text',
			default: '',
			description: 'Text des Auslösers, kurz. Leer: „Abonnieren“ bzw. „Teilen“, je nach menu.'
		},
		title: {
			type: 'text',
			default: '',
			description:
				'Name des Menüs: Überschrift im Blatt auf dem Handy und Name des Dialogs (aria-label). Leer: „Podcast abonnieren“ bzw. „Teilen“.'
		}
	},
	states: {
		default: { label: 'Geschlossen', implemented: true },
		open: { label: 'Offen', implemented: true, values: { open: true } }
	},
	rules: [
		{
			id: 'popover/expanded',
			fix: 'Den Auslöser mit aria-haspopup="dialog" und aria-expanded versehen; popover.js hält aria-expanded aktuell.',
			level: 'error',
			text: 'Der Auslöser sagt, dass er einen Dialog öffnet und ob der offen ist.',
			check: ({ byClass, line }) =>
				byClass('z-popover__trigger')
					.filter(
						(b) =>
							b.getAttribute('aria-haspopup') !== 'dialog' ||
							!['true', 'false'].includes(b.getAttribute('aria-expanded') ?? '')
					)
					.map((b) => ({
						rule: 'popover/expanded',
						level: /** @type {const} */ ('error'),
						line: line(b),
						message: 'Popover-Auslöser ohne aria-haspopup="dialog" oder aria-expanded.',
						suggestion:
							'Den Auslöser mit aria-haspopup="dialog" und aria-expanded versehen; popover.js hält aria-expanded aktuell.'
					}))
		},
		{
			id: 'popover/dialog-name',
			fix: 'Dem <dialog> ein aria-label geben, gleichlautend mit der Überschrift.',
			level: 'error',
			text: 'Der Dialog hat einen Namen; die Überschrift ist ab 48em ausgeblendet.',
			check: ({ byClass, line }) =>
				byClass('z-popover__modal')
					.filter((d) => !(d.getAttribute('aria-label') ?? '').trim())
					.map((d) => ({
						rule: 'popover/dialog-name',
						level: /** @type {const} */ ('error'),
						line: line(d),
						message: 'Popover-Dialog ohne aria-label.',
						suggestion: 'Dem <dialog> ein aria-label geben, gleichlautend mit der Überschrift.'
					}))
		}
	],
	behavior: {
		entries: [
			{
				trigger: 'Klick auf den Auslöser .z-popover__trigger (zu)',
				effect:
					'unter 48em öffnet der Dialog mit showModal() als Blatt, ab 48em mit show() als Sprechblase',
				source: 'beides'
			},
			{
				trigger: 'Klick auf den Auslöser (zu)',
				effect:
					'aria-expanded="true" am Auslöser, Fokus auf den ersten Link oder Knopf im Dialog (nicht Schließen)',
				source: 'paket'
			},
			{
				trigger: 'Klick auf den Auslöser (offen)',
				effect: 'Dialog schließt',
				source: 'beides'
			},
			{
				trigger: 'Klick neben den Dialog oder auf den Hintergrund des Blatts',
				effect: 'offene Popover schließen',
				source: 'beides'
			},
			{
				trigger: 'Taste Escape',
				effect: 'alle offenen Popover schließen, auch die Sprechblase',
				source: 'paket',
				keys: ['Escape']
			},
			{
				trigger: 'Dialog geschlossen (close)',
				effect:
					'aria-expanded="false" am Auslöser; lag der Fokus im Dialog oder nirgends, geht er an den Auslöser',
				source: 'paket'
			},
			{
				trigger: 'Klick irgendwo, auch in den Dialog',
				effect: 'Dialog schließt (auch beim Klick auf einen Link darin)',
				source: 'zeit.de'
			},
			{
				trigger: 'Öffnen auf dem Handy',
				effect: 'Klasse no-scroll am <html>, bis der Dialog schließt',
				source: 'beides'
			},
			{
				trigger: 'Öffnen ab Tablet, mehr als zwei Links',
				effect: 'der letzte Link bekommt autofocus',
				source: 'zeit.de'
			},
			{
				trigger: 'Fensterbreite wechselt über die Tablet-Grenze (48em)',
				effect: 'offener Dialog schließt',
				source: 'beides'
			}
		],
		notHandled: [
			'keine Fokusfalle in der Sprechblase (nicht modal)',
			'keine Pfeiltasten zwischen den Links',
			'kein Schließen bei Fokusverlust',
			'die Regel für no-scroll steht in header.css (in dist/zds.css enthalten); ohne sie bleibt die Klasse wirkungslos'
		]
	},
	related: ['text-button', 'modal', 'podcast-header'],
	anatomy: {
		parts: [
			{
				selector: '.z-popover__trigger',
				label: 'Auslöser',
				text: 'Text Button mit Icon.',
				properties: ['color']
			},
			{
				selector: '.z-popover__items',
				label: 'Liste',
				text: 'Ab 48em eine Sprechblase mit Spitze, mindestens 250 px breit; auf dem Handy ein Blatt von unten.',
				properties: ['background-color', 'border-radius', 'min-width']
			},
			{
				selector: '.z-popover__link',
				label: 'Eintrag',
				text: '14 px mit Icon, 14 px Abstand oben und unten, Linie zwischen den Einträgen.',
				properties: ['font-size', 'padding', 'gap']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (base.css, .popover) und gespeicherte Seiten (Podcast-Artikel, Podcast-Übersicht), alles vom 2026-11-28'
	}
};
