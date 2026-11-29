// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'faq',
	title: 'FAQ-Abschnitt',
	kind: 'block',
	category: 'Inhalt',
	status: 'draft',
	keywords: ['faq', 'häufige fragen', 'fragen und antworten', 'hilfe', 'aufklappen', 'support'],
	description:
		'Abschnitt mit Überschrift „Häufige Fragen“, darunter Fragen als Aufklapper untereinander (Überschriftenebene h3) und am Ende eine leise Aktion zum Weiterfragen. Fragen und Antworten sind Platzhalter, die die Redaktion füllt.',
	uses: ['section', 'accordion', 'button'],
	build: ({ render, nest }) =>
		nest(render('section', { title: 'Häufige Fragen', headingId: 'faq-titel' }), [
			render('accordion', {
				title: '[Frage 1]',
				content: '[Antwort der Redaktion]',
				id: 'faq-panel-1',
				headingLevel: 'h3'
			}),
			render('accordion', {
				title: '[Frage 2]',
				content: '[Antwort der Redaktion]',
				id: 'faq-panel-2',
				headingLevel: 'h3'
			}),
			render('button', { label: 'Weitere Frage stellen' })
		])
};
