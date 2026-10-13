// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'faq',
	title: 'FAQ-Abschnitt',
	description: 'Überschrift, zwei Aufklapper und eine Aktion zum Weiterfragen.',
	uses: ['accordion', 'button'],
	build: ({ render }) =>
		[
			'<section class="faq">',
			'\t<h2>Häufige Fragen</h2>',
			render('accordion', {
				titel: 'Wie kündige ich mein Abo?',
				inhalt:
					'Schreiben Sie an abo@zeit.de oder nutzen Sie das Kündigungsformular in Ihrem Kundenkonto.',
				panelId: 'faq-panel-1'
			}),
			render('accordion', {
				titel: 'Kann ich mein Abo pausieren?',
				inhalt: '[ANTWORT DER REDAKTION]',
				panelId: 'faq-panel-2'
			}),
			render('button', { label: 'Weitere Frage stellen' }),
			'</section>'
		].join('\n')
};
