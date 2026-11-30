// @ts-check
// Karussell nach zeit.de (zon-carousel.css, <zon-carousel>): Folien in einer waagrechten Reihe zum
// Wischen, mit Einrasten, Verläufen an den Rändern und zwei Knöpfen zum Blättern. Umbenannt:
// zon-carousel → .z-carousel; die Knöpfe erzeugt zeit.de per Skript, hier stehen sie im Markup.

/** Knöpfe zum Blättern; die Galerie trägt dazu den Zähler „1/N“ (carousel.js füllt ihn). */
const CONTROLS =
	'\t<div class="z-carousel__slide-control-wrapper">\n\t\t<button type="button" class="z-carousel__direction-button z-carousel__direction-button--previous" aria-controls="{id}" aria-label="Zurück" disabled><svg class="svg-symbol z-icon z-icon-stroke z-carousel__direction-icon" aria-hidden="true"><use href="#svg-arrow-left"></use></svg></button>\n\t\t<button type="button" class="z-carousel__direction-button z-carousel__direction-button--next" aria-controls="{id}" aria-label="Weiter"><svg class="svg-symbol z-icon z-carousel__direction-icon" aria-hidden="true"><use href="#svg-arrow-right"></use></svg></button>\n\t</div>\n';
const GALLERY_CONTROLS =
	'\t<div class="z-carousel__slide-control-wrapper">\n\t\t<span class="z-carousel__meter" aria-live="polite"></span>\n\t\t<button type="button" class="z-carousel__direction-button z-carousel__direction-button--previous" aria-controls="{id}" aria-label="Zurück" disabled><svg class="svg-symbol z-icon z-icon-stroke z-carousel__direction-icon" aria-hidden="true"><use href="#svg-arrow-left"></use></svg></button>\n\t\t<button type="button" class="z-carousel__direction-button z-carousel__direction-button--next" aria-controls="{id}" aria-label="Weiter"><svg class="svg-symbol z-icon z-carousel__direction-icon" aria-hidden="true"><use href="#svg-arrow-right"></use></svg></button>\n\t</div>\n';
const BOTTOM = { controlsTop: '', controlsBottom: CONTROLS };

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'carousel',
	name: 'Carousel',
	category: 'Layout',
	level: 'organism',
	root: 'z-carousel',
	extraClasses: [
		'z-carousel__scroll-container',
		'z-carousel__slide-control-wrapper',
		'z-carousel__direction-button',
		'z-carousel__direction-button--previous',
		'z-carousel__direction-button--next',
		'z-carousel__direction-icon',
		'z-carousel--at-start',
		'z-carousel--at-end',
		'z-carousel__meter'
	],
	files: { css: 'carousel.css', js: 'carousel.js' },
	preview: 'fill',
	template: [
		'<div class="z-carousel{classes} z-carousel--at-start" role="region" aria-roledescription="Karussell" aria-label="{label}">',
		'{controlsTop}\t<div class="z-carousel__scroll-container" id="{id}" tabindex="0">',
		'\t\t<!-- Inhalt: Folien, je ein Baustein, etwa zds render teaser --set layout=poster -->',
		'\t</div>',
		'{controlsBottom}</div>'
	].join('\n'),
	props: {
		label: {
			type: 'text',
			default: 'Neue Videos',
			description: 'Name des Karussells für Screenreader, meist die Überschrift des Bereichs.'
		},
		variant: {
			type: 'enum',
			default: 'default',
			description:
				'Breite der Folien: Standard (default) 320 von 343 px auf dem Handy und 320 von 892 px ab 48em (etwa drei Poster nebeneinander). Kiosk (kiosk) 12,25rem für Titelseiten. Kleine Poster (posterTiny) 12,5 bis 13,2rem (Podcast-Übersicht). Mit Poster-Teasern stellt sich die Breite von selbst auf 20 bis 22,5rem. Shop (shop): Folien 20rem auf allen Breiten, Platz unter den Folien und Verläufe in der Farbe background-10, für Shop Teaser (zon-carousel[variant=shop]). Einzeln (single): eine Folie über die ganze Breite. Galerie: einzeln, Knöpfe und Zähler „1/N“ über den Bildern, wie die Bildergalerien in Artikeln (zon-carousel variant=gallery).',
			options: {
				default: { label: 'Standard', vars: BOTTOM },
				kiosk: { label: 'Kiosk', class: 'z-carousel--kiosk', vars: BOTTOM },
				posterTiny: {
					label: 'Kleine Poster',
					aliases: ['poster-tiny'],
					class: 'z-carousel--poster-tiny',
					vars: BOTTOM
				},
				shop: { label: 'Shop', class: 'z-carousel--shop', vars: BOTTOM },
				single: { label: 'Einzeln', class: 'z-carousel--single', vars: BOTTOM },
				gallery: {
					label: 'Galerie',
					class: 'z-carousel--gallery',
					vars: { controlsTop: GALLERY_CONTROLS, controlsBottom: '' }
				}
			}
		},
		id: {
			type: 'text',
			default: 'carousel-1',
			description: 'id der Folienreihe, auf die die Knöpfe zeigen. Je Seite eindeutig.',
			internal: true
		}
	},
	states: {
		default: { label: 'Am Anfang', implemented: true },
		hover: {
			label: 'Hover',
			implemented: true,
			target: 'z-carousel__direction-button--next',
			values: {}
		}
	},
	rules: [
		{
			id: 'carousel/section-bleed',
			level: 'warn',
			text: 'Ein Karussell steht in einer Section mit width=bleed: Es bringt seinen Rand selbst mit und richtet die Folien an der Inhaltskante aus. In einer normalen Section wird es doppelt eingerückt.',
			fix: 'Die Section des Karussells mit width=bleed rendern (zds render section --set width=bleed).',
			check: ({ byClass, ancestor, line }) =>
				byClass('z-carousel')
					.filter((el) => {
						const section = ancestor(el, (n) => n.classList?.contains('z-section'));
						return section && !section.classList.contains('z-section--bleed');
					})
					.slice(0, 1)
					.map((el) => ({
						rule: 'carousel/section-bleed',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message:
							'Karussell in einer Section ohne width=bleed: die Folien werden doppelt eingerückt.',
						suggestion:
							'Die Section mit width=bleed rendern; Überschrift und Linie bleiben in der Inhaltsbreite.'
					}))
		},
		{
			id: 'carousel/label',
			level: 'error',
			text: 'Ein Karussell hat einen Namen (aria-label), meist die Überschrift des Bereichs; sonst hören Screenreader nur „Karussell“.',
			fix: 'label setzen: zds render carousel --set label="Neue Videos".',
			check: ({ byClass, line }) =>
				byClass('z-carousel')
					.filter((el) => !(el.getAttribute('aria-label') ?? '').trim())
					.map((el) => ({
						rule: 'carousel/label',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Karussell ohne Namen (aria-label).',
						suggestion: 'label setzen, etwa die Überschrift des Bereichs.'
					}))
		},
		{
			id: 'carousel/min-items',
			level: 'warn',
			text: 'Ein Karussell hat mindestens drei Einträge; mit einem oder zwei gibt es nichts zu wischen.',
			fix: 'Ab drei Einträgen ein Karussell; ein oder zwei Einträge als teaser untereinander in einer section.',
			// Ein leeres Karussell (frisch aus zds render, nur der Kommentar) bleibt still: Es wird noch gefüllt.
			check: ({ byClass, line }) =>
				byClass('z-carousel').flatMap((el) => {
					const slides =
						el
							.querySelector('.z-carousel__scroll-container')
							?.childNodes.filter((n) => /** @type {any} */ (n).tagName).length ?? 0;
					return slides > 0 && slides < 3
						? [
								{
									rule: 'carousel/min-items',
									level: /** @type {const} */ ('warn'),
									line: line(el),
									message: `Karussell mit ${slides} ${slides === 1 ? 'Eintrag' : 'Einträgen'}: Wischen lohnt erst ab drei.`,
									suggestion:
										'Die Einträge als teaser untereinander in eine section setzen oder auf mindestens drei ergänzen.'
								}
							]
						: [];
				})
		}
	],
	behavior: {
		entries: [
			{
				trigger: 'Klick auf „Weiter“ oder „Zurück“ (.z-carousel__direction-button)',
				effect: 'die Reihe scrollt um eine Folienbreite samt Abstand',
				source: 'beides'
			},
			{
				trigger: 'Laden, Scrollen, Wischen, Fenstergröße',
				effect:
					'am Anfang Klasse z-carousel--at-start und „Zurück“ disabled, am Ende z-carousel--at-end und „Weiter“ disabled',
				source: 'beides'
			},
			{
				trigger: 'Scrollen in der Galerie',
				effect: 'Zähler .z-carousel__meter zeigt „n/N“ der Folie, die am meisten Platz hat',
				source: 'beides'
			},
			{
				trigger: 'Folie zu weniger als einem Drittel sichtbar (IntersectionObserver)',
				effect:
					'inert und aria-hidden="true" an der Folie (nicht erreichbar); ab einem Drittel wieder erreichbar, ab 90 % data-visible="true"',
				source: 'beides'
			},
			{
				trigger: 'Alle Folien sichtbar',
				effect: 'die Knöpfe werden ausgeblendet (hidden an .z-carousel__slide-control-wrapper)',
				source: 'beides'
			},
			{
				trigger: 'Attribut wrapping, am Ende „Weiter“',
				effect: 'springt zur ersten Folie',
				source: 'zeit.de'
			},
			{
				trigger: 'Punkte unter dem Karussell (Radios, role="tab")',
				effect: 'Wahl eines Punkts scrollt zur Folie; aktiver Punkt aria-selected="true"',
				source: 'zeit.de'
			},
			{
				trigger: 'Attribut autoplay',
				effect:
					'Folien wechseln alle 7 s; Pause bei Fokus oder Zeiger, Knopf zum Stoppen, aus bei prefers-reduced-motion',
				source: 'zeit.de'
			}
		],
		notHandled: ['Fokus bleibt nach „Weiter“ und „Zurück“ auf dem Knopf', 'kein Pos1/Ende']
	},
	related: ['section', 'grid', 'teaser'],
	provenance: {
		source:
			'zeit.de-Stylesheet zon-carousel.css (<zon-carousel>, __scroll-container, __slide-control-wrapper, __direction-button), lokale Kopie vom 2026-11-28 nach der gespeicherten Seite video-seite.html; Element umbenannt in .z-carousel, Knöpfe im Markup statt per Skript erzeugt'
	}
};
