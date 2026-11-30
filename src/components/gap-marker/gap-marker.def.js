// @ts-check
// Sichtbare Lücke: steht dort, wo das Designsystem einen Baustein nicht hat. Neu im Paket
// (Entscheidung Sören 29.11.2026), nach dem Vorschlag „Fläche, Band, Reihe“.

const CONTACT = 'Bitte im Slack-Kanal #designsystem melden, bevor es gebaut wird.';

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'gap-marker',
	name: 'Gap Marker',
	category: 'Rückmeldung',
	level: 'tool',
	root: 'z-gap-marker',
	extraClasses: [
		'z-gap-marker--band',
		'z-gap-marker--inline',
		'z-gap-marker__title',
		'z-gap-marker__text',
		'z-gap-marker__contact'
	],
	files: { css: 'gap-marker.css' },
	preview: 'fill',
	template: '{body}',
	props: {
		layout: {
			type: 'enum',
			default: 'block',
			description:
				'Fläche (block): für einen ganzen Baustein, der fehlt, mit Beschreibung. Band (band): eine Zeile, so hoch wie ein schmales Element (Kursband, Leiste), damit das Layout schon stimmt. Reihe (inline): für ein fehlendes Teil neben anderen Bausteinen, etwa ein Menü neben einem Knopf.',
			options: {
				block: {
					label: 'Fläche',
					vars: {
						body: [
							'<div class="z-gap-marker" role="note" data-zds-gap="{name}">',
							'\t<p class="z-gap-marker__title">Fehlt im Designsystem: {name}</p>',
							'\t<p class="z-gap-marker__text">{description}</p>',
							'\t<p class="z-gap-marker__contact">{contact}</p>',
							'</div>'
						].join('\n')
					}
				},
				band: {
					label: 'Band',
					vars: {
						body: [
							'<div class="z-gap-marker z-gap-marker--band" role="note" data-zds-gap="{name}">',
							'\t<p class="z-gap-marker__title">Fehlt im Designsystem: {name}</p>',
							'\t<p class="z-gap-marker__contact">Slack #designsystem</p>',
							'</div>'
						].join('\n')
					}
				},
				inline: {
					label: 'Reihe',
					vars: {
						body: '<span class="z-gap-marker z-gap-marker--inline" role="note" data-zds-gap="{name}">Fehlt: {name} / Slack #designsystem</span>'
					}
				}
			}
		},
		name: {
			type: 'text',
			example: true,
			default: 'Börsenticker',
			description: 'Was fehlt, als Name eines Bausteins: „Börsenticker“, „Teilen-Menü“.'
		},
		description: {
			type: 'text',
			onlyWith: { layout: 'block' },
			example: true,
			default:
				'Kursband mit DAX, Dow Jones, Euro/Dollar, Bitcoin und Öl: Kurs, Veränderung in Prozent, steigend oder fallend.',
			description: 'Nur bei layout=block: was das Element können soll, in ein bis zwei Sätzen.'
		},
		contact: {
			type: 'text',
			onlyWith: { layout: 'block' },
			example: false,
			default: CONTACT,
			description:
				'Nur bei layout=block: an wen man sich wendet. Vorgabe ist der Slack-Kanal #designsystem.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'gap-marker/plain-text',
			level: 'warn',
			text: 'Eine Lücke steht als Gap Marker auf der Seite, nicht als Satz „Lücke: …“: So ist sie grau und gestrichelt nicht zu übersehen und nennt den Slack-Kanal.',
			fix: 'zds render gap-marker --set name="…" (MCP zds_render) an die Stelle setzen.',
			check: ({ root, line }) =>
				root
					.querySelectorAll('p, div, span, li')
					.filter(
						(/** @type {any} */ el) =>
							/^\s*Lücke\s*:/.test(el.text ?? '') &&
							!el.closest?.('.z-gap-marker') &&
							!el.querySelector('p, div, li')
					)
					.slice(0, 3)
					.map((/** @type {any} */ el) => ({
						rule: 'gap-marker/plain-text',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: `Lücke als einfacher Satz: „${String(el.text).trim().slice(0, 60)}“.`,
						suggestion:
							'Stattdessen zds render gap-marker --set name="…" --set description="…" (MCP zds_render), für eine Zeile layout=band, neben anderen Bausteinen layout=inline.'
					}))
		}
	],
	related: ['notice-box'],
	provenance: { source: 'Neu im Paket (2026-11-29), kein Vorbild auf zeit.de' }
};
