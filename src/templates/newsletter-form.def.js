// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'newsletter-form',
	title: 'Newsletter mit E-Mail-Feld',
	kind: 'block',
	category: 'Formular',
	status: 'draft',
	keywords: [
		'newsletter',
		'anmeldung',
		'anmelden',
		'abonnieren',
		'e-mail',
		'eintragen',
		'datenschutz'
	],
	description:
		'Für Leser ohne Konto: E-Mail-Feld mit Hinweis, Häkchen für den Datenschutz, darunter der Absenden-Knopf als einzige Hauptaktion. Die Bestätigung liegt als Toast Message in einem <template> und erscheint erst nach dem Absenden. Für angemeldete Leser wie auf zeit.de (ein Knopf „Abonnieren“) gibt es die Komponente newsletter-signup.',
	uses: ['stack', 'input', 'checkbox', 'button', 'toast-message'],
	build: ({ render, nest }) =>
		[
			'<div class="newsletter-form">',
			'<form action="#newsletter" method="post">',
			nest(render('stack'), [
				render('input', {
					id: 'newsletter-email',
					label: 'E-Mail-Adresse',
					type: 'email',
					placeholder: 'name@beispiel.de',
					hint: true,
					hintText: 'Einmal pro Woche, jederzeit abbestellbar.',
					errorText: 'Bitte eine gültige E-Mail-Adresse eingeben.',
					required: true
				}),
				render('checkbox', { label: 'Ich habe die Datenschutzhinweise gelesen.', required: true }),
				render('button', { type: 'submit', variant: 'primary', label: 'Anmelden' })
			]),
			'</form>',
			'<template>',
			// Ohne Symbol: Das Lesezeichen wäre für eine Bestätigung falsch, ein Häkchen kann die Meldung nicht.
			render('toast-message', { type: 'success', message: 'Anmeldung gesendet', icon: false }),
			'</template>',
			'</div>',
			'<script type="module">',
			"\timport { showToastMessage } from '@zeitonline/zds/dist/components/toast-message/toast-message.js';",
			"\tfor (const root of document.querySelectorAll('.newsletter-form'))",
			"\t\troot.querySelector('form').addEventListener('submit', (event) => {",
			'\t\t\t// Hier die Anmeldung an den Server schicken; nach Erfolg die Bestätigung zeigen.',
			'\t\t\tevent.preventDefault();',
			"\t\t\tshowToastMessage(root.querySelector('template').content.firstElementChild.cloneNode(true));",
			'\t\t});',
			'</script>'
		].join('\n')
};
