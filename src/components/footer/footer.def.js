// @ts-check
// Markup nach dem Seitenfuß der gespeicherten Seiten von zeit.de (alle 13, 28.11.2026): Kopf mit Logo
// und „Nach oben“ (.footer__head), darunter die Verlagslinks (.publisher-links). Er steht in der
// Fußstelle der Page (z-page__footer, zeit.de .footer), unter den Brotkrumen. Abweichungen des Pakets:
// <nav> mit Namen statt <div>, „Nach oben“ als Knopf mit Skript statt Link auf #top, ohne Tracking-Attribute.

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'footer',
	name: 'Footer',
	category: 'Navigation',
	level: 'organism',
	root: 'z-footer',
	extraClasses: [
		'z-footer__head',
		'z-footer__brand',
		'z-footer__logo',
		'z-footer__top',
		'z-footer__top-text',
		'z-footer__top-arrow',
		'z-footer__top-icon',
		'z-footer__links',
		'z-footer__section',
		'z-footer__list-item',
		'z-footer__link',
		'z-button'
	],
	files: { css: 'footer.css', js: 'footer.js' },
	preview: 'fill',
	template: [
		'<div class="z-footer{classes}">',
		'\t<div class="z-footer__head">',
		'\t\t<a class="z-footer__brand" href="https://www.zeit.de/index" title="Nachrichten auf DIE ZEIT"><svg class="svg-symbol z-footer__logo" width="224" height="34" role="img" aria-label="DIE ZEIT"><use href="#svg-logo-zeit"></use></svg></a>',
		'\t\t<button type="button" class="z-footer__top" aria-label="Zurück nach oben"><span class="z-footer__top-text z-button">Nach oben</span><span class="z-footer__top-arrow"><svg class="svg-symbol z-icon z-icon-stroke z-footer__top-icon" aria-hidden="true"><use href="#svg-arrow-up"></use></svg></span></button>',
		'\t</div>',
		'\t<nav class="z-footer__links" aria-label="{label}">',
		'\t\t<ul class="z-footer__section">',
		'\t\t\t<li class="z-footer__list-item"><a class="z-footer__link" href="https://www.zeit.de/impressum/index">Impressum</a></li>',
		'\t\t\t<li class="z-footer__list-item"><a class="z-footer__link" href="https://www.zeit.de/hilfe/hilfe">Hilfe &amp; Kontakt</a></li>',
		'\t\t\t<li class="z-footer__list-item"><a class="z-footer__link" href="https://www.zeit-verlagsgruppe.de/">Unternehmen</a></li>',
		'\t\t\t<li class="z-footer__list-item"><a class="z-footer__link" href="https://www.zeit-verlagsgruppe.de/karriere/">Karriere</a></li>',
		'\t\t\t<li class="z-footer__list-item"><a class="z-footer__link" href="https://www.zeit-verlagsgruppe.de/presse/">Presse</a></li>',
		'\t\t\t<li class="z-footer__list-item"><a class="z-footer__link" href="https://jobs.zeit.de/">Jobs</a></li>',
		'\t\t\t<li class="z-footer__list-item"><a class="z-footer__link" href="https://shop.zeit.de/">Shop</a></li>',
		'\t\t\t<li class="z-footer__list-item"><a class="z-footer__link" href="https://zeitreisen.zeit.de/">ZEIT REISEN</a></li>',
		'\t\t\t<li class="z-footer__list-item"><a class="z-footer__link" href="https://inserieren.zeit.de/">Inserieren</a></li>',
		'\t\t\t<li class="z-footer__list-item"><a class="z-footer__link" href="https://www.zeit-verlagsgruppe.de/geschaeftskunden">Mediadaten</a></li>',
		'\t\t</ul>',
		'\t\t<ul class="z-footer__section">',
		'\t\t\t<li class="z-footer__list-item"><button type="button" class="z-footer__link">Bildrechte</button></li>',
		'\t\t\t<li class="z-footer__list-item"><a class="z-footer__link" href="https://www.zeit-verlagsgruppe.de/geschaeftskunden/nachdrucke-und-lizenzen/">Rechte &amp; Lizenzen</a></li>',
		'\t\t\t<li class="z-footer__list-item"><a class="z-footer__link" href="https://www.zeit.de/administratives/agb-kommentare-artikel">AGB</a></li>',
		'\t\t\t<li class="z-footer__list-item"><a class="z-footer__link" href="https://www.zeit.de/administratives/barrierefreiheitserklaerung">Erklärung zur Barrierefreiheit</a></li>',
		'\t\t\t<li class="z-footer__list-item"><a class="z-footer__link" href="https://datenschutz.zeit.de/zon">Datenschutz</a></li>',
		'\t\t\t<li class="z-footer__list-item"><a class="z-footer__link" href="https://datenschutz.zeit.de/zon#consentbutton">Privacy-Einstellungen</a></li>',
		'\t\t\t<li class="z-footer__list-item"><button type="button" class="z-footer__link">Cookies &amp; Tracking</button></li>',
		'\t\t\t<li class="z-footer__list-item"><a class="z-footer__link" href="https://premium.zeit.de/abo-kuendigen">Abo kündigen</a></li>',
		'\t\t</ul>',
		'\t</nav>',
		'</div>'
	].join('\n'),
	props: {
		label: {
			type: 'text',
			default: 'Verlag und Rechtliches',
			description: 'Name der Linkliste für Screenreader (aria-label am <nav>).'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [],
	behavior: {
		entries: [
			{
				trigger: 'Klick auf „Nach oben“',
				effect:
					'Sprung an den Seitenanfang ohne Animation, Fokus auf <main> (tabindex="-1" wird gesetzt)',
				source: 'paket'
			}
		]
	},
	related: ['page', 'breadcrumbs', 'header'],
	anatomy: {
		parts: [
			{
				selector: '.z-footer__head',
				label: 'Kopf',
				text: 'Linie oben, Logo links (22 px hoch, ab 48em 34 px), rechts „Nach oben“: auf dem Handy nur ein Pfeil, ab 48em ein Button.',
				properties: ['border-top', 'padding', 'margin-top']
			},
			{
				selector: '.z-footer__link',
				label: 'Link',
				text: '12 px in text-55, beim Zeigen text-100; 14 px Abstand nebeneinander, 16 px untereinander.',
				properties: ['color', 'padding-right', 'margin-bottom']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (footer.css) und Seitenfuß der gespeicherten Seiten, alles vom 2026-11-28'
	},
	// Figma: Komponenten-Set „Footer“ in der ZDS-Library
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=642-967'
	}
};
