// @ts-check
// Raster für Bausteine nebeneinander nach zeit.de (centerpage.css: .cp-region--duo,
// .cp-region__grid mit 40-60 und 50-50, .zon-teaser--standard mit auto-fit): auf dem Handy
// untereinander, ab 48em nebeneinander, Abstand --z-ds-space-xl.

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'grid',
	name: 'Grid',
	category: 'Layout',
	root: 'z-grid',
	extraClasses: [],
	files: { css: 'grid.css' },
	template: [
		'<div class="z-grid{classes}">',
		'\t<!-- Inhalt: je Spalte ein Baustein aus zds render -->',
		'</div>'
	].join('\n'),
	props: {
		columns: {
			type: 'enum',
			default: 'halves',
			description:
				'Aufteilung ab 48em: halves zwei gleiche Spalten, narrow-wide und wide-narrow 40 zu 60, auto so viele Spalten, wie mit mindestens 15rem passen (auto-narrow: 10rem), featured links der erste Baustein über zwei Zeilen und rechts die nächsten zwei untereinander (wie „Meistgelesene Artikel“). Auf dem Handy untereinander, auto bleibt flexibel.',
			options: {
				halves: { label: '50 / 50', class: 'z-grid--halves' },
				'narrow-wide': { label: '40 / 60', class: 'z-grid--narrow-wide' },
				'wide-narrow': { label: '60 / 40', class: 'z-grid--wide-narrow' },
				auto: { label: 'Automatisch', class: 'z-grid--auto' },
				'auto-narrow': { label: 'Automatisch, schmal', class: 'z-grid--auto-narrow' },
				featured: { label: 'Eins groß, zwei daneben', class: 'z-grid--featured' }
			}
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'grid/no-standard-teaser',
			level: 'warn',
			text: 'Keine Standard-Teaser in Rasterspalten: Sie stellen Bild und Text selbst nebeneinander und zerfallen in einer Spalte.',
			fix: 'Standard-Teaser in voller Breite untereinander (Block teaser-list); in Spalten nur Listen-Teaser.',
			check: ({ byClass, ancestor, line }) =>
				byClass('z-teaser--standard')
					.filter((t) => ancestor(t, (n) => n.classList?.contains('z-grid')))
					.slice(0, 1)
					.map((t) => ({
						rule: 'grid/no-standard-teaser',
						level: /** @type {const} */ ('warn'),
						line: line(t),
						message:
							'Standard-Teaser in einer Rasterspalte: Bild und Text passen dort nicht nebeneinander.',
						suggestion:
							'Den Teaser in voller Breite setzen (Block teaser-list) oder in der Spalte layout: list nehmen.'
					}))
		}
	],
	related: ['section', 'page'],
	provenance: {
		source:
			'zeit.de-Stylesheet centerpage.css (.cp-region--duo, .cp-region__grid, .zon-teaser--standard), lokale Kopie vom 2026-11-27; Klassen umbenannt in .z-grid'
	}
};
