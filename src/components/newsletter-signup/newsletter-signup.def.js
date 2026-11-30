// @ts-check
// Markup nach der gespeicherten Artikelseite und der Newsletter-Seite von zeit.de (28.11.2026).
// Abweichungen des Pakets: Platzhalterbild, Häkchen aus dem Sprite, ohne Bildnachweis.

import { IMAGE_SRC_DESCRIPTION, imageSrc } from '../image-src.js';
import { headingLevel } from '../heading-level.js';

const placeholder = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="100%" height="100%" fill="#d8d8d8"/></svg>'
)}`;

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'newsletter-signup',
	name: 'Newsletter Signup',
	category: 'Inhalt',
	level: 'molecule',
	root: 'z-newsletter-signup',
	extraClasses: [
		'z-newsletter-signup--article',
		'z-newsletter-signup--centerpage',
		'z-newsletter-signup__content',
		'z-newsletter-signup__media',
		'z-newsletter-signup__media-item',
		'z-newsletter-signup__container',
		'z-newsletter-signup__kicker',
		'z-newsletter-signup__headline',
		'z-newsletter-signup__text',
		'z-newsletter-signup__form',
		'z-newsletter-signup__button',
		'z-newsletter-signup__icon',
		'z-newsletter-signup__error'
	],
	files: { css: 'newsletter-signup.css' },
	preview: 'fill',
	template: [
		'<aside class="z-newsletter-signup{classes}" aria-label="Newsletteranmeldung">',
		'\t<div class="z-newsletter-signup__content">',
		'\t\t<figure class="z-newsletter-signup__media">',
		`\t\t\t<img class="z-newsletter-signup__media-item" src="{mediaSrc}" width="240" height="240" alt="">`,
		'\t\t</figure>',
		'\t\t<div class="z-newsletter-signup__container">',
		'\t\t\t<span class="z-newsletter-signup__kicker">Newsletter</span>',
		'\t\t\t<{headingLevel} class="z-newsletter-signup__headline">{name}</{headingLevel}>',
		'\t\t\t<p class="z-newsletter-signup__text">{text}</p>',
		'\t\t\t<form class="z-newsletter-signup__form" aria-label="Abonnieren Sie unseren Newsletter" action="{actionHref}" method="POST">',
		'\t\t\t\t<button class="z-newsletter-signup__button z-button" type="submit" value="subscribe"{subscribedAttr}><svg class="svg-symbol z-icon z-icon-stroke z-newsletter-signup__icon" aria-hidden="true"><use href="#svg-checkmark"></use></svg><span>{buttonLabel}</span></button>',
		'\t\t\t\t<div class="z-newsletter-signup__error" aria-atomic="true" aria-live="polite"></div>',
		'\t\t\t</form>',
		'\t\t</div>',
		'\t</div>',
		'</aside>'
	].join('\n'),
	// Eigenes Bild statt des Platzhalters; nur sichere Adressen (image-src.js).
	derive: (values) => ({ mediaSrc: imageSrc(values.imageSrc, placeholder, placeholder) }),
	props: {
		context: {
			type: 'enum',
			default: 'article',
			description:
				'Im Artikel (article): so breit wie die Textspalte (41,25 rem). Liste (centerpage): auf einer Übersicht wie der Newsletter-Seite, mehrere untereinander mit je einer Linie dazwischen.',
			options: {
				article: { label: 'Im Artikel', class: 'z-newsletter-signup--article' },
				centerpage: { label: 'Liste', class: 'z-newsletter-signup--centerpage' }
			}
		},
		subscribed: {
			type: 'boolean',
			default: false,
			description:
				'Schon abonniert: Der Knopf verliert seine Fläche, zeigt ein Häkchen und „Abonniert“. Setzt auf zeit.de das Skript nach der Anmeldung.',
			vars: {
				subscribedAttr: ['', ' data-subscribed="true"'],
				buttonLabel: ['Abonnieren', 'Abonniert']
			}
		},
		name: {
			type: 'text',
			example: true,
			default: 'Was jetzt, America?',
			description: 'Name des Newsletters, als Überschrift.'
		},
		headingLevel: headingLevel(
			'h2',
			'Ebene der Überschrift (Name des Newsletters): h2 als eigener Bereich, h3 unter einem Bereichstitel.'
		),
		text: {
			type: 'text',
			example: true,
			default:
				'Jeden Freitag bekommen Sie im »Was jetzt, America?«-Newsletter unsere Einordnung zur Lage in den USA.',
			description: 'Ein, zwei Sätze: was drinsteht und wann er kommt.'
		},
		actionHref: {
			type: 'text',
			aliases: ['action'],
			example: true,
			default: 'https://newsletter.zeit.de/subscribe/was-jetzt-america',
			description: 'Adresse, an die das Formular die Anmeldung schickt.'
		},
		imageSrc: {
			type: 'text',
			default: '',
			description: `${IMAGE_SRC_DESCRIPTION} Hier das Bild des Newsletters; es schmückt nur (alt="").`
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		subscribed: { label: 'Abonniert', implemented: true, values: { subscribed: true } },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-newsletter-signup__button',
			note: 'Hover und Fokus kommen vom Button.'
		}
	},
	rules: [
		{
			id: 'newsletter-signup/live-error',
			fix: 'Das Fehlerfeld als <div class="z-newsletter-signup__error" aria-live="polite" aria-atomic="true"> im Formular lassen.',
			level: 'error',
			text: 'Das Fehlerfeld meldet Fehler beim Anmelden für Screenreader (aria-live="polite"); es bleibt im Markup, auch wenn es leer ist.',
			check: ({ byClass, line }) =>
				byClass('z-newsletter-signup__form')
					.filter((form) => {
						const error = form.querySelector('.z-newsletter-signup__error');
						return !error || error.getAttribute('aria-live') !== 'polite';
					})
					.map((form) => ({
						rule: 'newsletter-signup/live-error',
						level: /** @type {const} */ ('error'),
						line: line(form),
						message: 'Formular ohne Fehlerfeld mit aria-live="polite".',
						suggestion:
							'Das Fehlerfeld als <div class="z-newsletter-signup__error" aria-live="polite" aria-atomic="true"> im Formular lassen.'
					}))
		}
	],
	related: ['button', 'teaser'],
	anatomy: {
		parts: [
			{
				selector: '.z-newsletter-signup__content',
				label: 'Fläche',
				text: 'Linie oben und unten; im Artikel so breit wie die Textspalte.',
				properties: ['border-top', 'border-bottom', 'max-width', 'padding']
			},
			{
				selector: '.z-newsletter-signup__media',
				label: 'Bild',
				text: 'Kreis rechts, 80 px, ab 768 px 120 px; der Text fließt daneben.',
				properties: ['width', 'height', 'border-radius', 'float']
			},
			{
				selector: '.z-newsletter-signup__headline',
				label: 'Name',
				text: '22 px, unter der Zeile „Newsletter“ in 14 px.',
				properties: ['font-size', 'line-height']
			},
			{
				selector: '.z-newsletter-signup__button',
				label: 'Knopf',
				text: 'Button „Abonnieren“; abonniert ohne Fläche mit Häkchen.',
				properties: ['gap']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (newslettersignup.css) und gespeicherte Artikel- und Newsletter-Seite, alles vom 2026-11-28'
	}
};
