// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'confirm-delete',
	title: 'Löschen mit Nachfrage',
	kind: 'block',
	category: 'Dialog',
	status: 'draft',
	keywords: [
		'löschen',
		'entfernen',
		'nachfrage',
		'bestätigen',
		'wirklich',
		'konto löschen',
		'dialog',
		'warnung'
	],
	description:
		'Ein Knopf, der nichts sofort löscht, sondern ein Modal öffnet: Frage als Titel, die Folge als Unterzeile, Abbrechen und die Aktion. Das Modal steht geschlossen in der Seite und öffnet sich mit showModal().',
	uses: ['button', 'modal'],
	build: ({ render }) =>
		[
			'<div class="confirm-delete">',
			render('button', { label: 'Konto löschen' }),
			render('modal', {
				open: false,
				id: 'loeschen-titel',
				title: 'Wirklich löschen?',
				subtitle: 'Das lässt sich nicht rückgängig machen.',
				text: 'Ihr Konto und alle gespeicherten Artikel werden gelöscht.',
				actionLabel: 'Löschen'
			}),
			'</div>',
			'<script type="module">',
			"\tfor (const root of document.querySelectorAll('.confirm-delete')) {",
			"\t\tconst dialog = root.querySelector('dialog');",
			"\t\troot.querySelector(':scope > .z-button').addEventListener('click', () => dialog.showModal());",
			"\t\tfor (const b of dialog.querySelectorAll('.z-modal__close-button, .z-modal__footer .z-button:not(.z-button--primary)'))",
			"\t\t\tb.addEventListener('click', () => dialog.close());",
			'\t}',
			'</script>'
		].join('\n')
};
