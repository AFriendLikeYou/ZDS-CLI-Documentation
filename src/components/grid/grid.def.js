// @ts-check
// Raster für Bausteine nebeneinander nach zeit.de (centerpage.css: .cp-region--duo,
// .cp-region__grid mit 40-60 und 50-50, .zon-teaser--standard mit auto-fit): auf dem Handy
// untereinander, ab 48em nebeneinander, Abstand --z-ds-space-xl.

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'grid',
	name: 'Grid',
	category: 'Layout',
	level: 'layout',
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
				'Aufteilung ab 48em: halves zwei gleiche Spalten, narrowWide und wideNarrow 40 zu 60, auto so viele Spalten, wie mit mindestens 15rem passen (autoNarrow: 10rem), featured links der erste Baustein über zwei Zeilen und rechts die nächsten zwei untereinander (wie „Meistgelesene Artikel“). Auf dem Handy untereinander, auto bleibt flexibel.',
			options: {
				halves: { label: '50 / 50', class: 'z-grid--halves' },
				narrowWide: { label: '40 / 60', aliases: ['narrow-wide'], class: 'z-grid--narrow-wide' },
				wideNarrow: { label: '60 / 40', aliases: ['wide-narrow'], class: 'z-grid--wide-narrow' },
				auto: { label: 'Automatisch', class: 'z-grid--auto' },
				autoNarrow: {
					label: 'Automatisch, schmal',
					aliases: ['auto-narrow'],
					class: 'z-grid--auto-narrow'
				},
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
		},
		{
			id: 'grid/columns-fit',
			level: 'warn',
			text: 'Die Zahl der Bausteine passt zur Aufteilung: featured genau drei (einer groß, zwei daneben), narrowWide und wideNarrow genau zwei, halves eine gerade Zahl. Sonst bleibt neben dem letzten Baustein eine Lücke oder er rutscht in eine falsche Spalte.',
			fix: 'Bausteine ergänzen oder weglassen; für eine freie Zahl gleicher Einträge columns=auto oder autoNarrow.',
			exceptions: [
				'auto und autoNarrow: Dort bleibt eine unvollständige letzte Zeile links stehen, das ist gewollt.'
			],
			check: ({ byClass, line }) =>
				byClass('z-grid').flatMap((grid) => {
					const n = grid.children.length;
					// Leeres Raster (Beispiel ohne Inhalt): noch nichts zu zählen
					if (n === 0) return [];
					const has = (/** @type {string} */ c) => grid.classList.contains(`z-grid--${c}`);
					const want = has('featured')
						? n === 3
							? ''
							: 'genau drei'
						: has('narrow-wide') || has('wide-narrow')
							? n === 2
								? ''
								: 'genau zwei'
							: has('halves') && n % 2 === 1 && n > 1
								? 'eine gerade Zahl'
								: '';
					if (!want) return [];
					return [
						{
							rule: 'grid/columns-fit',
							level: /** @type {const} */ ('warn'),
							line: line(grid),
							message: `${n} Bausteine im Grid, die Aufteilung braucht ${want}.`,
							suggestion:
								'Bausteine ergänzen oder weglassen; für eine freie Zahl gleicher Einträge columns=auto (zds render grid --set columns=auto).'
						}
					];
				})
		},
		{
			id: 'grid/form-fields',
			level: 'warn',
			text: 'Formulare stehen einspaltig. In eine Reihe kommen höchstens zwei Freitext-Felder, und nur, wenn sie zusammen eine Angabe bilden (von und bis, PLZ und Ort). Drei und mehr nur in einer Gruppe mit legend (Tag, Monat, Jahr) oder als kurze Werte in autoNarrow.',
			fix: 'Felder untereinander in einen Stack (gap=medium); Paare in grid columns=halves, kurze Werte in columns=autoNarrow, zusammengehörige in fieldset mit legend.',
			exceptions: [
				'columns=autoNarrow für kurze Werte (Jahr, PLZ, Menge).',
				'Felder in einem gemeinsamen fieldset mit legend: Sie bilden eine Angabe.'
			],
			check: ({ byClass, ancestor, line }) =>
				byClass('z-grid')
					.filter((grid) => !grid.classList.contains('z-grid--auto-narrow'))
					.flatMap((grid) => {
						const free = grid.children.filter((col) =>
							col
								.querySelectorAll('textarea, input')
								.some(
									(f) =>
										f.tagName === 'TEXTAREA' ||
										(!f.getAttribute('inputmode') &&
											/^(?:text|email|search|tel|url|password|)$/i.test(
												f.getAttribute('type') ?? ''
											))
								)
						);
						if (free.length < 3) return [];
						if (ancestor(grid, (n) => n.tagName === 'FIELDSET')) return [];
						return [
							{
								rule: 'grid/form-fields',
								level: /** @type {const} */ ('warn'),
								line: line(grid),
								message: `${free.length} Freitext-Felder nebeneinander: Man übersieht Felder und füllt in falscher Reihenfolge aus.`,
								suggestion:
									'Felder untereinander (zds render stack --set gap=medium); nur zusammengehörige Paare in grid columns=halves, kurze Werte in autoNarrow.'
							}
						];
					})
		}
	],
	related: ['section', 'page'],
	provenance: {
		source:
			'zeit.de-Stylesheet centerpage.css (.cp-region--duo, .cp-region__grid, .zon-teaser--standard), lokale Kopie vom 2026-11-27; Klassen umbenannt in .z-grid'
	}
};
