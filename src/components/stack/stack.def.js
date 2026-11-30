// @ts-check
// Bausteine untereinander mit festem Abstand (wie Astryx VStack). Auf zeit.de gibt es dafür keine
// eigene Klasse; die Abstände kommen aus der Skala, die zeit.de selbst nutzt (--z-ds-space-…).

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'stack',
	name: 'Stack',
	category: 'Layout',
	level: 'layout',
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
			id: 'stack/stretch-parent',
			level: 'warn',
			text: 'stretch wirkt auf die Kinder eines Stacks. Steht ein Stack mit stretch in einem Stack ohne stretch, bleibt er selbst so schmal wie sein Inhalt (Runde 20: Ergebnisbalken in 180 von 660 px).',
			fix: 'stretch auch am äußeren Stack setzen (zds render stack --set stretch=true).',
			check: ({ byClass, line }) =>
				byClass('z-stack--stretch')
					.filter((/** @type {any} */ el) => {
						const c = el.parentNode?.classList;
						return (
							c?.contains('z-stack') &&
							!c.contains('z-stack--stretch') &&
							!c.contains('z-stack--horizontal')
						);
					})
					.slice(0, 3)
					.map((/** @type {any} */ el) => ({
						rule: 'stack/stretch-parent',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message:
							'Stack mit stretch in einem Stack ohne stretch: Er bleibt so schmal wie sein Inhalt.',
						suggestion:
							'stretch auch am äußeren Stack setzen (zds render stack --set stretch=true), sonst schrumpfen Listen und Balken auf die Textbreite.'
					}))
		},
		{
			id: 'stack/no-teasers',
			level: 'warn',
			text: 'Keine Liste von Teasern in einen Stack setzen: Teaser bringen ihren Abstand nach unten selbst mit, zwischen zwei Teasern im Stack verdoppelt er sich. Ein einzelner Teaser mit Tag oder Button darunter (eine Kachel) ist erlaubt.',
			fix: 'Zwei oder mehr Teaser direkt untereinander in den Abschnitt setzen (wie Block teaser-list) oder in ein Grid.',
			check: ({ byClass, line }) =>
				byClass('z-stack').flatMap((stack) =>
					[stack.childNodes.filter((n) => /** @type {any} */ (n).classList?.contains('z-teaser'))]
						.filter((teasers) => teasers.length >= 2)
						.map(([n]) => ({
							rule: 'stack/no-teasers',
							level: /** @type {const} */ ('warn'),
							line: line(/** @type {any} */ (n)),
							message: 'Mehrere Teaser im Stack: der Abstand zwischen den Teasern verdoppelt sich.',
							suggestion:
								'Stack weglassen und die Teaser direkt untereinander in den Abschnitt setzen (Block teaser-list) oder in ein Grid.'
						}))
				)
		}
	],
	related: ['section', 'grid'],
	provenance: {
		source: 'Neu im Paket (2026-11-27), nach Astryx VStack; Abstände aus der zeit.de-Skala'
	}
};
