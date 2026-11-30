// @ts-check
// Fragebogen einer Autorin oder eines Autors nach der gespeicherten Autorenseite von zeit.de und ihrem
// Stylesheet (web.site/centerpage/author.css: .author-questions, 30.11.2026). Auf zeit.de steht er im
// Profil des Autorenkopfs unter der Biografie (.author-header__profile); im Paket an der Stelle
// „Fragebogen“ des Author Header (withQuestions=true).
// Abweichung des Pakets: Klassen mit z-.
import { listEntries } from '../../core/instantiate.js';
import { headingLevel } from '../heading-level.js';

/** Zeichen für HTML kodieren und Klammern schützen, damit instantiate darin nichts mehr füllt. */
const text = (/** @type {string} */ s) =>
	s
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('"', '&quot;')
		.replaceAll('{', '&#123;')
		.replaceAll('}', '&#125;');

/** „Frage|Antwort; …“ in Paare zerlegen; Paare ohne Antwort fallen weg. */
const pairs = (/** @type {unknown} */ list) =>
	listEntries(list ?? '').filter(([question, answer]) => question && answer);

const items = (/** @type {unknown} */ list) =>
	pairs(list)
		.map(([question, answer]) =>
			[
				`\t<{headingLevel} class="z-author-questions__title">${text(question)}</{headingLevel}>`,
				`\t<p class="z-author-questions__text">${text(answer)}</p>`
			].join('\n')
		)
		.join('\n');

// Die Fragen sind die festen Fragen von zeit.de; die Antworten sind Beispiele.
const SAMPLE = [
	'Das treibt mich an|Neugier',
	'Da komme ich her|Aus den Bergen.',
	'Dieses Ereignis hat mich journalistisch geprägt|Der Zerfall Jugoslawiens',
	'Diesem Thema widme ich die meiste Zeit|Krieg',
	'Das mache ich jenseits von meiner Arbeit|Ausspannen'
].join('; ');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'author-questions',
	name: 'Author Questions',
	category: 'Inhalt',
	level: 'molecule',
	root: 'z-author-questions',
	extraClasses: ['z-author-questions__title', 'z-author-questions__text'],
	files: { css: 'author-questions.css' },
	preview: 'fill',
	exampleTexts: ['Neugier', 'Aus den Bergen.', 'Der Zerfall Jugoslawiens', 'Ausspannen'],
	template: ['<div class="z-author-questions{classes}">', '{items}', '</div>'].join('\n'),
	derive: (values) => ({ items: items(values.questions) }),
	props: {
		questions: {
			type: 'text',
			list: ['Frage', 'Antwort'],
			default: SAMPLE,
			description:
				'Fragen und Antworten als Liste ([["Frage", "Antwort"], …] oder „Frage|Antwort; …“, ein Semikolon in der Antwort als „\\;“). zeit.de stellt sechs feste Fragen („Das treibt mich an“, „Da komme ich her“, „Dieses Ereignis hat mich journalistisch geprägt“, „Diesem Thema widme ich die meiste Zeit“, „Das mache ich jenseits von meiner Arbeit“, „Mit diesem Menschen hatte ich als Journalist einen unvergesslichen Moment“); Paare ohne Antwort fallen weg. Die Antworten der Vorgabe sind Beispiele.'
		},
		headingLevel: headingLevel(
			'h3',
			'Ebene der Fragen: h3 wie auf zeit.de im Profil des Autorenkopfs; sonst eine Stufe unter der Überschrift darüber.'
		)
	},
	states: { default: { label: 'Ruhe', implemented: true } },
	rules: [],
	anatomy: {
		parts: [
			{
				selector: '.z-author-questions__title',
				label: 'Frage',
				text: 'h3, 16 px, Textfarbe 70, ohne Abstand.',
				properties: ['font-size', 'color', 'margin']
			},
			{
				selector: '.z-author-questions__text',
				label: 'Antwort',
				text: '16 px, Zeilenhöhe 1,5, direkt unter der Frage.',
				properties: ['font-size', 'line-height', 'margin']
			}
		]
	},
	related: ['author-header'],
	provenance: {
		source:
			'zeit.de-Stylesheet author.css (.author-questions, .author-header__profile > *) und gespeicherte Autorenseite, beides vom 2026-11-30'
	}
};
