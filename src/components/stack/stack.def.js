// @ts-check
// Bausteine untereinander mit festem Abstand (wie Astryx VStack). Auf zeit.de gibt es dafür keine
// eigene Klasse; die Abstände kommen aus der Skala, die zeit.de selbst nutzt (--z-ds-space-…).

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'stack',
	name: 'Stack',
	category: 'Layout',
	root: 'z-stack',
	extraClasses: [],
	files: { css: 'stack.css' },
	template: [
		'<div class="z-stack{classes}">',
		'\t<!-- Inhalt: Bausteine untereinander -->',
		'</div>'
	].join('\n'),
	props: {
		direction: {
			type: 'enum',
			default: 'vertical',
			description:
				'vertical untereinander; horizontal nebeneinander mit Umbruch, etwa eine Reihe aus Hauptknopf und leisem Knopf.',
			options: {
				vertical: { label: 'Untereinander' },
				horizontal: { label: 'Nebeneinander', class: 'z-stack--horizontal' }
			}
		},
		gap: {
			type: 'enum',
			default: 'medium',
			description:
				'Abstand zwischen den Bausteinen: small (0,75rem) für eng Zusammengehöriges wie Feld und Häkchen, medium (1rem) für Einstellungen und Formularzeilen, large (2rem) für eigenständige Blöcke.',
			options: {
				small: { label: 'Eng', class: 'z-stack--small' },
				medium: { label: 'Mittel' },
				large: { label: 'Weit', class: 'z-stack--large' }
			}
		},
		stretch: {
			type: 'boolean',
			default: false,
			description:
				'Bausteine auf volle Breite ziehen (etwa Felder). Ohne bleiben Knöpfe und Schalter so breit wie ihr Inhalt.',
			class: 'z-stack--stretch'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'stack/no-teasers',
			level: 'warn',
			text: 'Keine Teaser in einen Stack setzen: Teaser bringen ihren Abstand nach unten selbst mit, im Stack verdoppelt er sich.',
			fix: 'Teaser direkt untereinander in den Abschnitt setzen (wie Block teaser-list).',
			check: ({ byClass, line }) =>
				byClass('z-stack').flatMap((stack) =>
					stack.childNodes
						.filter((n) => /** @type {any} */ (n).classList?.contains('z-teaser'))
						.slice(0, 1)
						.map((n) => ({
							rule: 'stack/no-teasers',
							level: /** @type {const} */ ('warn'),
							line: line(/** @type {any} */ (n)),
							message: 'Teaser im Stack: der Abstand zwischen den Teasern verdoppelt sich.',
							suggestion:
								'Stack weglassen und die Teaser direkt untereinander setzen (Block teaser-list).'
						}))
				)
		}
	],
	related: ['section', 'grid'],
	provenance: {
		source: 'Neu im Paket (2026-11-27), nach Astryx VStack; Abstände aus der zeit.de-Skala'
	}
};
