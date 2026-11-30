// @ts-check
// CSS aus content.css von zeit.de (Block .quote, 28.11.2026). Für das Markup liegt keine
// gespeicherte Seite mit Zitat vor: figure, blockquote und figcaption sind die Wahl des Pakets.

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'quote',
	name: 'Quote',
	category: 'Inhalt',
	level: 'molecule',
	root: 'z-quote',
	extraClasses: [
		'z-quote--centered',
		'z-quote--centered-with-divider',
		'z-quote__text',
		'z-quote__source'
	],
	files: { css: 'quote.css' },
	preview: 'fill',
	template: [
		'<figure class="z-quote{classes}">',
		'\t<blockquote class="z-quote__text">{text}</blockquote>',
		'{sourceLine}</figure>'
	].join('\n'),
	props: {
		align: {
			type: 'enum',
			default: 'left',
			description:
				'Ausrichtung: left (Links) wie der Text des Artikels, center (Mittig) oder divider (Mittig mit Linien) mittig mit feinen Linien darüber und darunter.',
			options: {
				left: { label: 'Links' },
				center: { label: 'Mittig', aliases: ['centered'], class: 'z-quote--centered' },
				divider: {
					label: 'Mittig mit Linien',
					class: 'z-quote--centered-with-divider'
				}
			}
		},
		withSource: {
			type: 'boolean',
			default: true,
			description: 'Zeile darunter, von wem das Zitat stammt.',
			vars: {
				sourceLine: ['', '\t<figcaption class="z-quote__source">{source}</figcaption>\n']
			}
		},
		text: {
			type: 'text',
			example: true,
			default: 'Schlaf ist keine Zeitverschwendung, sondern die Voraussetzung für alles andere',
			description:
				'Das Zitat, ein Satz oder zwei, ohne Anführungszeichen: » und « setzt die Komponente.'
		},
		source: {
			type: 'text',
			example: true,
			default: 'Marlene Kröger, Schlafforscherin',
			description: 'Wer es gesagt hat, mit Funktion. Der Gedankenstrich davor kommt von selbst.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'quote/no-quotation-marks',
			fix: 'Die Anführungszeichen aus dem Text nehmen; » und « setzt die Komponente.',
			level: 'warn',
			text: 'Der Text eines Zitats steht ohne eigene Anführungszeichen: » und « setzt die Komponente, sonst stehen sie doppelt.',
			check: ({ byClass, line }) =>
				byClass('z-quote__text')
					.filter((el) => /^\s*[„“"»«‚‘']|[“”"»«‘’']\s*$/.test(el.text))
					.map((el) => ({
						rule: 'quote/no-quotation-marks',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: 'Zitat mit eigenen Anführungszeichen; sie stehen doppelt.',
						suggestion: 'Die Anführungszeichen aus dem Text nehmen; » und « setzt die Komponente.'
					}))
		}
	],
	related: ['article', 'box', 'text-block'],
	anatomy: {
		parts: [
			{
				selector: '.z-quote__text',
				label: 'Zitat',
				text: 'Serifenschrift kursiv, 22 px, ab 980 px 24 px; » und « kommen aus dem CSS.',
				properties: ['font-size', 'font-style', 'line-height']
			},
			{
				selector: '.z-quote__source',
				label: 'Quelle',
				text: 'Tablet Gothic 16 px in zweiter Textfarbe, mit Gedankenstrich davor (nicht bei mittig).',
				properties: ['font-size', 'color', 'margin-top']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (content.css, Block .quote) vom 2026-11-28; Markup ohne gespeicherte Vorlage, vom Paket gewählt'
	}
};
