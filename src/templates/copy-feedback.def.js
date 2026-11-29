// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'copy-feedback',
	title: 'Kopieren mit Bestätigung',
	kind: 'block',
	category: 'Aktionen',
	status: 'draft',
	keywords: ['kopieren', 'link kopieren', 'kopiert', 'einladungslink', 'teilen', 'zwischenablage'],
	description:
		'Ein Knopf, der einen Link in die Zwischenablage legt; danach erscheint kurz eine Toast Message „Link kopiert“. Die Meldung liegt in einem <template>.',
	uses: ['button', 'toast-message'],
	build: ({ render }) =>
		[
			'<div class="copy-feedback">',
			render('button', { label: 'Link kopieren' }),
			'<template>',
			render('toast-message', { type: 'success', message: 'Link kopiert', icon: false }),
			'</template>',
			'</div>',
			'<script type="module">',
			"\timport { showToastMessage } from '@zeitonline/zds/dist/components/toast-message/toast-message.js';",
			"\tfor (const root of document.querySelectorAll('.copy-feedback'))",
			"\t\troot.querySelector('.z-button').addEventListener('click', async () => {",
			'\t\t\tawait navigator.clipboard.writeText(location.href);',
			"\t\t\tshowToastMessage(root.querySelector('template').content.firstElementChild.cloneNode(true));",
			'\t\t});',
			'</script>'
		].join('\n')
};
