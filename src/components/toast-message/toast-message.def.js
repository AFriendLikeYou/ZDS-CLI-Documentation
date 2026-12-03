// @ts-check
// Markup aus den Klassen des zeit.de-CSS abgeleitet: Seiten von zeit.de ruft das Paket
// nicht ab, das echte Markup der Produktion ist deshalb nicht nachgemessen.
// Die Komponente heißt seit 26.11. überall „Toast Message“. Die Klassen bleiben z-notification…,
// denn so heißen sie im CSS, das zeit.de ausliefert; umbenennen hieße, zeit.de umzubauen.

/** Gefülltes Icon: Das CSS füllt .z-notification__icon mit der Textfarbe (fill, kein stroke).
 * viewBox gibt dem SVG ein Seitenverhältnis — ohne sie wäre es bei width: auto 300 px breit.
 * Das Lesezeichen (sonst ein Linien-Icon) erscheint so gefüllt — passend zu „gemerkt“. */
const ICON =
	'<svg class="z-notification__icon" viewBox="0 0 18 18" aria-hidden="true"><use href="#svg-bookmark"></use></svg>';
/** Linien-Icon vor der Nachricht, wie in Figma bei „Link kopiert“: als Linie gezeichnet, nicht gefüllt. */
const ICON_LINK =
	'<svg class="z-notification__icon z-notification__icon--stroke z-icon-stroke" viewBox="0 0 18 18" aria-hidden="true"><use href="#svg-link"></use></svg>';
/** Umfang 2π · 12 ≈ 76 — passt zu --z-stroke-dasharray im CSS. */
const RING =
	'<svg class="z-notification__close-ring" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12"></circle></svg>';
/** Linien-Icon: Das Sprite trägt keine Strichfarbe, die setzt z-icon-stroke. */
const CROSS =
	'<svg class="z-notification__close-cross z-icon-stroke" viewBox="0 0 18 18" aria-hidden="true"><use href="#svg-close"></use></svg>';

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'toast-message',
	name: 'Toast Message',
	category: 'Rückmeldung',
	level: 'molecule',
	root: 'z-notification',
	extraClasses: [
		'z-notification--paused',
		'z-notification__icon',
		'z-notification__icon--stroke',
		'z-notification__message',
		'z-notification__action-btn',
		'z-notification__close-btn',
		'z-notification__close-btn--timer',
		'z-notification__close-ring',
		'z-notification__close-cross',
		'z-notification-inline',
		'z-notification-live-region'
	],
	files: { css: 'toast-message.css', js: 'toast-message.js' },
	// Die Meldung ist am Fenster festgemacht (position: fixed) — die Vorschau braucht einen Rahmen.
	preview: 'frame',
	template: [
		'<div class="z-notification{classes}" popover="manual">',
		'{icon}\t<span class="z-notification__message">{message}</span>',
		'{action}\t<button class="z-notification__close-btn{timer}" type="button" aria-label="Hinweis schließen">',
		`\t\t{ring}${CROSS}`,
		'\t</button>',
		'</div>'
	].join('\n'),
	props: {
		type: {
			type: 'enum',
			default: 'info',
			description:
				'Art der Rückmeldung; bestimmt die Hintergrundfarbe: info neutral, success Erfolg, warning Warnung (mit schwarzer Schrift), error Fehler.',
			options: {
				info: { label: 'Info', class: 'z-notification--info' },
				// figma: false = steht im CSS von zeit.de, kommt in Figma aber nicht vor (dort gibt es nur
				// die Standardfassung und Fehler). Die Doku-Website blendet diese Werte aus.
				success: { label: 'Erfolg', class: 'z-notification--success', figma: false },
				warning: { label: 'Warnung', class: 'z-notification--warning', figma: false },
				error: { label: 'Fehler', class: 'z-notification--error' }
			}
		},
		position: {
			type: 'enum',
			default: 'bottom',
			description:
				'Wo die Meldung am Fensterrand erscheint: bottom unten mittig, top oben mittig, topRight oben rechts.',
			options: {
				bottom: { label: 'Unten', class: 'z-notification--bottom' },
				top: { label: 'Oben', class: 'z-notification--top' },
				topRight: {
					label: 'Oben rechts',
					aliases: ['top-right'],
					class: 'z-notification--top-right'
				}
			}
		},
		icon: {
			type: 'boolean',
			default: true,
			description:
				'Icon vor der Nachricht. Das CSS füllt die Form mit der Textfarbe: geschlossene Formen wie das Lesezeichen gehen, reine Linien (Häkchen, Kreuz) nicht.',
			vars: { icon: ['', '\t{iconSvg}\n'] }
		},
		iconName: {
			type: 'enum',
			default: 'bookmark',
			description:
				'Welches Icon vor der Nachricht steht, passend zum Anlass: bookmark (gefüllt) für Gemerktes, link (Linie) für „Link kopiert“. Wirkt nur mit icon.',
			options: {
				bookmark: { label: 'Lesezeichen', vars: { iconSvg: ICON } },
				link: { label: 'Link', vars: { iconSvg: ICON_LINK } }
			}
		},
		withAction: {
			type: 'boolean',
			aliases: ['action'],
			default: false,
			description:
				'Link zu einer Folgeaktion, beschriftet mit actionLabel; die Adresse ist ein Beispiel (Merkliste).',
			vars: {
				action: [
					'',
					'\t<a class="z-notification__action-btn" href="https://www.zeit.de/konto/merkliste">{actionLabel}</a>\n'
				]
			}
		},
		actionLabel: {
			type: 'text',
			onlyWith: 'withAction',
			default: 'Merkliste öffnen',
			description:
				'Beschriftung der Action (nur mit withAction): Verb plus Ziel, höchstens zwei Wörter, nie „OK“. „Rückgängig“ ist die Ausnahme.'
		},
		countdown: {
			type: 'boolean',
			default: false,
			description:
				'Schließt nach 4 Sekunden von selbst (toast-message.js); ein Ring um das Kreuz zeigt die verbleibende Zeit.',
			vars: {
				timer: ['', ' z-notification__close-btn--timer'],
				ring: ['', RING]
			}
		},
		message: {
			type: 'text',
			default: 'Zur Merkliste hinzugefügt',
			description: 'Eine Zeile: was gerade passiert ist, nicht was man tun soll.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		linkHover: {
			label: 'Link Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-notification__action-btn',
			values: { withAction: true }
		},
		closeFocus: {
			label: 'Schließen Fokus',
			implemented: true,
			force: [':focus-visible'],
			target: 'z-notification__close-btn'
		}
	},
	rules: [
		{
			id: 'toast-message/in-template',
			fix: 'In <template id="…"> legen; beim Anlass klonen und showToastMessage(klon) aus toast-message.js aufrufen.',
			level: 'warn',
			text: 'Auf einer ganzen Seite liegt die Toast Message in einem <template> und erscheint erst beim Anlass (showToastMessage). Fest im Dokument bleibt sie sichtbar stehen.',
			check: ({ byClass, line, ancestor, root }) =>
				root.querySelector('html, body')
					? byClass('z-notification')
							.filter((el) => !ancestor(el, (n) => n.tagName === 'TEMPLATE'))
							.map((el) => ({
								rule: 'toast-message/in-template',
								level: /** @type {const} */ ('warn'),
								line: line(el),
								message: 'Toast Message steht fest in der Seite und bleibt sichtbar.',
								suggestion:
									'In <template id="…"> legen; beim Anlass klonen und showToastMessage(klon) aus toast-message.js aufrufen.'
							}))
					: []
		},
		{
			id: 'toast-message/close-label',
			fix: 'aria-label="Hinweis schließen" setzen.',
			level: 'error',
			text: 'Der Schließen-Knopf zeigt nur ein Kreuz und braucht deshalb einen Namen (aria-label).',
			check: ({ byClass, line }) =>
				byClass('z-notification__close-btn')
					.filter((el) => !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby'))
					.map((el) => ({
						rule: 'toast-message/close-label',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Schließen-Knopf ohne Namen: Screenreader sagen nur „Taste“.',
						suggestion: 'aria-label="Hinweis schließen" setzen.'
					}))
		},
		{
			id: 'toast-message/popover',
			fix: 'popover="manual" ergänzen und mit showPopover() bzw. toast-message.js zeigen.',
			level: 'warn',
			text: 'Als popover="manual" zeigen: Dann liegt die Meldung über allem und wird von keinem Container abgeschnitten.',
			check: ({ byClass, line }) =>
				byClass('z-notification')
					.filter((el) => !el.hasAttribute('popover'))
					.map((el) => ({
						rule: 'toast-message/popover',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: '.z-notification ohne popover-Attribut.',
						suggestion:
							'popover="manual" ergänzen und mit showPopover() bzw. toast-message.js zeigen.'
					}))
		},
		{
			id: 'toast-message/countdown-with-action',
			fix: 'Countdown weglassen, solange die Meldung einen Link enthält.',
			level: 'warn',
			text: 'Mit Link keinen Countdown: Wer noch liest, verpasst sonst die Folgeaktion.',
			check: ({ byClass, line }) =>
				byClass('z-notification')
					.filter(
						(el) =>
							el.querySelector('.z-notification__action-btn') &&
							el.querySelector('.z-notification__close-btn--timer')
					)
					.map((el) => ({
						rule: 'toast-message/countdown-with-action',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: 'Link und Countdown in derselben Meldung.',
						suggestion: 'Countdown weglassen, solange die Meldung einen Link enthält.'
					}))
		},
		{
			id: 'toast-message/action-not-ok',
			fix: 'Verb plus Ziel schreiben („Merkliste öffnen“, „Neu laden“) oder die Action weglassen.',
			level: 'warn',
			text: 'Die Action heißt nie „OK“ oder „Okay“: Das schließt nur, und dafür gibt es das Kreuz.',
			check: ({ byClass, line }) =>
				byClass('z-notification__action-btn')
					.filter((el) => /^\s*(ok|okay)\s*[.!]?\s*$/i.test(el.textContent ?? ''))
					.map((el) => ({
						rule: 'toast-message/action-not-ok',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: 'Action „OK“ schließt nur.',
						suggestion:
							'Verb plus Ziel schreiben („Merkliste öffnen“, „Neu laden“) oder die Action weglassen.'
					}))
		},
		{
			id: 'toast-message/action-length',
			fix: 'Kürzen, etwa „Merkliste öffnen“ statt „Zur Merkliste wechseln und ansehen“.',
			level: 'warn',
			text: 'Die Action hat höchstens zwei Wörter und bricht nicht um.',
			check: ({ byClass, line }) =>
				byClass('z-notification__action-btn')
					.filter((el) => (el.textContent ?? '').trim().split(/\s+/).filter(Boolean).length > 2)
					.map((el) => ({
						rule: 'toast-message/action-length',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: 'Action mit mehr als zwei Wörtern.',
						suggestion:
							'Kürzen, etwa „Merkliste öffnen“ statt „Zur Merkliste wechseln und ansehen“.'
					}))
		},
		{
			id: 'toast-message/message-wording',
			fix: 'Kurz sagen, was passiert ist: „Zur Merkliste hinzugefügt“. Dass es geklappt hat, zeigt schon die Meldung.',
			level: 'warn',
			text: 'Die Nachricht sagt, was passiert ist (Objekt plus Partizip: „Link kopiert“), ohne „erfolgreich“ und ohne „wurde“.',
			check: ({ byClass, line }) =>
				byClass('z-notification__message')
					.filter((el) => /erfolgreich|\bwurde\b/i.test(el.textContent ?? ''))
					.map((el) => ({
						rule: 'toast-message/message-wording',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: 'Nachricht mit „erfolgreich“ oder „wurde“.',
						suggestion:
							'Kurz sagen, was passiert ist: „Zur Merkliste hinzugefügt“. Dass es geklappt hat, zeigt schon die Meldung.'
					}))
		},
		{
			id: 'toast-message/warning-contrast',
			fix: 'Für Warnungen bis zur Korrektur des Tokens type=error oder type=info nehmen.',
			level: 'warn',
			text: 'Typ Warnung vorerst meiden: Im hellen Modus steht weiße Schrift auf Gelb (Kontrast 1,3 : 1, nötig 4,5 : 1).'
			// Ohne automatische Prüfung: Der Fehler steckt im CSS, nicht in der Verwendung.
		},
		{
			id: 'toast-message/live-region',
			fix: 'toast-message.js einbinden und showToastMessage() nutzen; die Ansage kommt dann von selbst.',
			level: 'warn',
			text: 'Die Nachricht zusätzlich über eine Live-Region ansagen (.z-notification-live-region); toast-message.js erledigt das.'
		}
	],
	anatomy: {
		values: { icon: true, withAction: true },
		parts: [
			{
				selector: '.z-notification',
				label: 'Fläche',
				text: 'So breit wie der Inhalt, höchstens Fensterbreite minus Rand; rechts Platz für das Kreuz.',
				properties: ['background-color', 'border-radius', 'padding-block', 'padding-inline']
			},
			{
				selector: '.z-notification__icon',
				label: 'Icon',
				text: '18 px hoch, gefüllt in der Textfarbe.',
				properties: ['height', 'fill']
			},
			{
				selector: '.z-notification__message',
				label: 'Nachricht (Event-Text)',
				text: 'Sagt, was passiert ist, in einer Zeile, höchstens zwei. Fett, nimmt den freien Platz. In Figma: bricht um und wird nie abgeschnitten.',
				properties: ['font-weight', 'flex']
			},
			{
				selector: '.z-notification__action-btn',
				label: 'Action',
				text: 'Unterstrichener Link zur Folgeaktion, höchstens zwei Wörter, mit Verb und Ziel („Merkliste öffnen“). Nie „OK“.',
				properties: ['color', 'text-decoration']
			},
			{
				selector: '.z-notification__close-btn',
				label: 'Schließen (X)',
				text: '26 × 26 px, rechts innen, für Screenreader „Hinweis schließen“; mit Countdown läuft ein Ring darum (Timer).',
				properties: ['width', 'height', 'right']
			}
		]
	},
	behavior: {
		entries: [
			{
				trigger: 'showToastMessage(element) aufrufen',
				effect:
					'Meldung als Popover gezeigt (showPopover) und über die Live-Region .z-notification-live-region (aria-live="polite") angesagt',
				source: 'beides'
			},
			{
				trigger: 'Meldung mit Countdown-Knopf gezeigt',
				effect: 'schließt nach --z-notification-duration (sonst 4 s)',
				source: 'beides'
			},
			{
				trigger: 'Klick auf das Kreuz .z-notification__close-btn',
				effect:
					'Meldung schließt und wird entfernt; lag der Fokus darin, geht er zurück an das Element davor',
				source: 'beides'
			},
			{
				trigger: 'Zeiger auf der Meldung',
				effect: 'Countdown hält an (Klasse z-notification--paused), danach läuft die Restzeit',
				source: 'beides'
			},
			{
				trigger: 'Fokus in der Meldung',
				effect: 'Countdown hält an, wie beim Zeiger',
				source: 'paket'
			},
			{
				trigger: 'Vierte Meldung an derselben Position',
				effect:
					'die älteste wird entfernt (höchstens drei); ältere rücken um ihre Höhe + 8 px vom Rand weg',
				source: 'beides'
			},
			{
				trigger: 'Fehlermeldung (z-notification--error)',
				effect:
					'Ansage über eine eigene Region .z-notification-live-region--assertive mit role="alert" und aria-live="assertive"',
				source: 'beides'
			},
			{
				trigger: 'Erste Meldung ohne gespeicherte Dauer',
				effect: 'zweiter Hinweis „Automatisch ausblenden?“ mit Knopf „Konfigurieren“',
				source: 'zeit.de'
			}
		],
		notHandled: ['kein Escape zum Schließen']
	},
	related: ['button', 'icon'],
	// Variablen, an denen die Komponente „Toast“ in Figma hängt (abgelesen am 02.12.2026). Zielbild:
	// Das CSS nutzt noch die Namen von zeit.de, siehe „Noch nicht umgesetzt“ in der Redaktion.
	figmaTokens: {
		read: '2026-12-02',
		note: 'Die Sammlungen heißen in Figma noch „Primitives (will be removed)“ und „Semantic (will be neu gebindet)“; die Namen können sich ändern.',
		groups: [
			{
				group: 'Farben',
				tokens: [
					{
						name: 'color/surface/inverse/overlay',
						use: 'Fläche',
						light: '#232323',
						dark: '#ffffff'
					},
					{
						name: 'color/surface/error',
						use: 'Fläche bei Fehler, über der Fläche',
						light: 'rgb(191 64 64 / 0.4)',
						dark: 'rgb(241 54 56 / 0.4)'
					},
					{
						name: 'color/text/on-tint-inverse/primary',
						use: 'Event-Text',
						light: '#ffffff',
						dark: '#252525'
					},
					{
						name: 'color/text/on-tint-inverse/secondary',
						use: 'Action',
						light: 'rgb(255 255 255 / 0.8)',
						dark: 'rgb(0 0 0 / 0.8)'
					},
					{
						name: 'color/Icon/on-tint-inverse/secondary',
						use: 'Icon, Kreuz, Timer',
						light: 'rgb(255 255 255 / 0.8)',
						dark: 'rgb(0 0 0 / 0.8)'
					},
					{
						name: 'Color/White/40%',
						use: 'Ring des Timers (Grund)',
						light: 'rgb(255 255 255 / 0.4)',
						dark: 'rgb(255 255 255 / 0.4)'
					}
				]
			},
			{
				group: 'Abstände',
				tokens: [
					{ name: 'dimension/16', use: 'Innenabstand, alle vier Seiten', light: '16px' },
					{ name: 'dimension/8', use: 'Abstand zwischen den Teilen', light: '8px' },
					{ name: 'space/12', use: 'Abstand Text zu Kreuz ab 520 px', light: '12px' },
					{ name: 'space/8', use: 'Abstand Text zu Kreuz unter 520 px', light: '8px' }
				]
			},
			{
				group: 'Schrift',
				tokens: [
					{ name: 'Label / Regular / 14px', use: 'Action (Textstil)', light: '14px' },
					{ name: 'Tablet Gothic Bold 14', use: 'Event-Text (ohne Textstil)', light: '14px' }
				]
			},
			{
				group: 'Radien und Schatten',
				tokens: [
					{ name: 'radius/4', use: 'Fläche', light: '4px' },
					{ name: 'Status Message', use: 'Schatten (Effektstil)' }
				]
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (base.css), übernommen am 2026-10-13; Markup aus den Klassen abgeleitet'
	}
};
