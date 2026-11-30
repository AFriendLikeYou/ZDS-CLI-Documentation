// @ts-check
// Markup nach der gespeicherten Newsletter-Seite von zeit.de (28.11.2026): .markup mit .markup__text.
// Aufklappbar wie auf der Themenseite (30.11.2026): .markup außen, darin .wrappable um .markup__text.

import { instantiate, listItems, nest } from '../../core/instantiate.js';
import wrappable from '../wrappable/wrappable.def.js';

/** Zeichen für HTML kodieren und Klammern schützen, damit instantiate darin nichts mehr füllt. */
const text = (/** @type {string} */ s) =>
	s
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('"', '&quot;')
		.replaceAll('{', '&#123;')
		.replaceAll('}', '&#125;');

/** @type {import('../../core/types.js').ComponentDef} */
const textBlock = {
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
	// Aufklappbar: Der Wrappable umhüllt nur die Textfläche, der Text Block bleibt außen und behält
	// seine Breite (in einem Wrappable schrumpfte er bei kurzem Text auf die Textbreite).
	derive: (values) => {
		const items = listItems(values.items).filter(Boolean);
		const own =
			values.content !== 'list' || !items.length
				? {}
				: {
						body: `${String(values.text ?? '').trim() ? '\t\t<p>{text}</p>\n' : ''}\t\t<ul>\n${items.map((i) => `\t\t\t<li>${text(i)}</li>`).join('\n')}\n\t\t</ul>\n`
					};
		if (values.collapsible !== true && values.collapsible !== 'true') return own;
		// Textfläche zwei Ebenen tiefer als ohne Wrappable: Zeilen des Inhalts neu einrücken.
		const option = /** @type {any} */ (textBlock.props.content).options[String(values.content)];
		const body = String(own.body ?? option?.vars?.body ?? '').replace(/^\t\t/gm, '\t');
		const textArea = `<div class="z-text-block__text">\n${body}</div>`;
		const shell = instantiate(wrappable, { id: String(values.collapsibleId ?? '') }).replaceAll(
			'{',
			'&#123;'
		);
		return {
			...own,
			inner: `${nest(shell, textArea)
				.split('\n')
				.map((line) => (line ? `\t${line}` : line))
				.join('\n')}\n`
		};
	},
	template: ['<div class="z-text-block{classes}">', '{inner}</div>'].join('\n'),
	props: {
		content: {
			type: 'enum',
			default: 'paragraph',
			description:
				'Absatz (paragraph): ein Satz oder kurzer Text. Mit Titel (titled): fette Zeile darüber. Liste (list): Aufzählung mit kleinen Quadraten als Punkten.',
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
				'Ausrichtung des Textes: center (mittig) wie unter einem Seitenkopf, left (links) für längere Texte, right (rechts).',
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
			description:
				'Der Text, ein oder wenige Sätze als reiner Text; der Baustein setzt ihn in einen Absatz (p).'
		},
		collapsible: {
			type: 'boolean',
			default: false,
			description:
				'Aufklappbar wie die Kernpunkte einer Themenseite auf zeit.de: Der Text steht in einem Wrappable, zugeklappt rund sechs Zeilen, darunter „Mehr anzeigen“; kurze Texte stehen ganz da. Wie live bleibt der Text Block außen.',
			vars: { inner: ['\t<div class="z-text-block__text">\n{body}\t</div>\n', ''] }
		},
		collapsibleId: {
			type: 'text',
			onlyWith: 'collapsible',
			default: 'z-wrappable-1',
			description: 'id der Checkbox im Wrappable (nur mit collapsible). Je Seite eindeutig.',
			internal: true
		},
		items: {
			type: 'text',
			onlyWith: { content: 'list' },
			list: ['Text'],
			default: '',
			description:
				'Nur content=list: die Listenpunkte als reiner Text, im Bauplan als Liste (["Erster Punkt", "Zweiter Punkt"]), als Text mit Semikolon getrennt („Erster Punkt; Zweiter Punkt“, ein Semikolon im Punkt als „\\;“). Leer: die Beispiel-Liste der Newsletter-Seite. Mit items und leerem text steht die Liste allein, wie die Kernpunkte auf einer Themenseite.'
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
	related: ['image-header', 'page-header', 'section', 'wrappable'],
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
export default textBlock;
