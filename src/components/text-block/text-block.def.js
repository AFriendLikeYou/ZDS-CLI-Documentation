// @ts-check
// Markup nach der gespeicherten Newsletter-Seite von zeit.de (28.11.2026): .markup mit .markup__text.

/** Zeichen für HTML kodieren und Klammern schützen, damit instantiate darin nichts mehr füllt. */
const text = (/** @type {string} */ s) =>
	s
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('"', '&quot;')
		.replaceAll('{', '&#123;')
		.replaceAll('}', '&#125;');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'text-block',
	name: 'Text Block',
	category: 'Inhalt',
	level: 'molecule',
	root: 'z-text-block',
	extraClasses: [
		'z-text-block--left',
		'z-text-block--right',
		'z-text-block__text',
		'z-text-block__title'
	],
	files: { css: 'text-block.css' },
	preview: 'fill',
	// Eigene Listenpunkte (items) ersetzen die Beispiel-Liste; ohne text entfällt der Absatz davor.
	derive: (values) => {
		const items = String(values.items ?? '')
			.split(';')
			.map((x) => x.trim())
			.filter(Boolean);
		if (values.content !== 'list' || !items.length) return {};
		const lead = String(values.text ?? '').trim() ? '\t\t<p>{text}</p>\n' : '';
		return {
			body: `${lead}\t\t<ul>\n${items.map((i) => `\t\t\t<li>${text(i)}</li>`).join('\n')}\n\t\t</ul>\n`
		};
	},
	template: [
		'<div class="z-text-block{classes}">',
		'\t<div class="z-text-block__text">',
		'{body}\t</div>',
		'</div>'
	].join('\n'),
	props: {
		content: {
			type: 'enum',
			default: 'paragraph',
			description:
				'Absatz: ein Satz oder kurzer Text. Mit Titel: fette Zeile darüber. Liste: Aufzählung mit kleinen Quadraten als Punkten.',
			options: {
				paragraph: { label: 'Absatz', vars: { body: '\t\t<p>{text}</p>\n' } },
				titled: {
					label: 'Mit Titel',
					vars: {
						body: '\t\t<strong class="z-text-block__title">{title}</strong>\n\t\t<p>{text}</p>\n'
					}
				},
				list: {
					label: 'Liste',
					vars: {
						body: '\t\t<p>{text}</p>\n\t\t<ul>\n\t\t\t<li>Montag bis Freitag am Morgen</li>\n\t\t\t<li>Kostenlos und jederzeit abbestellbar</li>\n\t\t\t<li>Mehr dazu im <a href="https://www.zeit.de/newsletter/index">Newsletter-Überblick</a></li>\n\t\t</ul>\n'
					}
				}
			}
		},
		align: {
			type: 'enum',
			default: 'center',
			description:
				'Ausrichtung des Textes: mittig wie unter einem Seitenkopf, links für längere Texte.',
			options: {
				center: { label: 'Mittig' },
				left: { label: 'Links', class: 'z-text-block--left' },
				right: { label: 'Rechts', class: 'z-text-block--right' }
			}
		},
		title: {
			type: 'text',
			onlyWith: { content: 'titled' },
			default: 'Newsletter der ZEIT',
			description: 'Fette Zeile über dem Text (nur bei content=titled).'
		},
		text: {
			type: 'text',
			default: 'Abonnieren Sie hier die Newsletter der ZEIT.',
			description: 'Der Text, ein oder wenige Sätze.'
		},
		items: {
			type: 'text',
			onlyWith: { content: 'list' },
			default: '',
			description:
				'Nur content=list: die Listenpunkte, durch Semikolon getrennt („Erster Punkt; Zweiter Punkt“), als reiner Text. Leer: die Beispiel-Liste der Newsletter-Seite. Mit items und leerem text steht die Liste allein, wie die Kernpunkte auf einer Themenseite.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'text-block/no-headings',
			fix: 'Für Überschriften die Komponente des Seitenkopfs oder eine Section nehmen; im Text Block nur den Titel (strong).',
			level: 'warn',
			text: 'Ein Text Block enthält Absätze und Listen, keine Überschriften (h1–h6): Der Titel ist eine fette Zeile, keine Überschrift.',
			check: ({ byClass, line }) =>
				byClass('z-text-block')
					.filter((el) => el.querySelector('h1, h2, h3, h4, h5, h6'))
					.map((el) => ({
						rule: 'text-block/no-headings',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: 'Überschrift im Text Block.',
						suggestion:
							'Für Überschriften die Komponente des Seitenkopfs oder eine Section nehmen; im Text Block nur den Titel (strong).'
					}))
		}
	],
	related: ['image-header', 'page-header', 'section'],
	anatomy: {
		parts: [
			{
				selector: '.z-text-block',
				label: 'Text',
				text: 'Serifenschrift, 18 px, Zeilenabstand 1,5; höchstens 41,25 rem breit, mittig.',
				properties: ['font-size', 'line-height', 'max-width', 'text-align']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (markup.css, Block .markup) und gespeicherte Newsletter-Seite, beides vom 2026-11-28'
	}
};
