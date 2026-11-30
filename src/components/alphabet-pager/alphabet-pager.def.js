// @ts-check
// Markup aus den Klassen des zeit.de-CSS abgeleitet (.alphabetpager, __list-item, __item):
// Seiten von zeit.de ruft das Paket nicht ab, das echte Markup ist nicht nachgemessen.

const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

/** Buchstaben als Links; der aktuelle trägt --current und aria-current. */
const letters = (/** @type {string} */ current) =>
	LETTERS.map((l) =>
		l === current
			? `\t\t<li class="z-alphabet-pager__list-item"><a class="z-alphabet-pager__item z-alphabet-pager__item--current" href="?buchstabe=${l}" aria-current="page">${l}</a></li>`
			: `\t\t<li class="z-alphabet-pager__list-item"><a class="z-alphabet-pager__item" href="?buchstabe=${l}">${l}</a></li>`
	).join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'alphabet-pager',
	name: 'Alphabet Pager',
	category: 'Navigation',
	level: 'molecule',
	root: 'z-alphabet-pager',
	extraClasses: [
		'z-alphabet-pager__list-item',
		'z-alphabet-pager__item',
		'z-alphabet-pager__item--current'
	],
	files: { css: 'alphabet-pager.css' },
	preview: 'fill',
	template: [
		'<nav aria-label="{label}">',
		'\t<ul class="z-alphabet-pager{classes}">',
		'{letters}',
		'\t</ul>',
		'</nav>'
	].join('\n'),
	props: {
		current: {
			type: 'enum',
			default: 'k',
			description:
				'Der Buchstabe der gerade gezeigten Liste, als Kleinbuchstabe a bis z (Vorgabe k): volle Textfarbe, die übrigen gedämpft.',
			// Alle 26 Buchstaben; K ist die Vorgabe der gespeicherten Seite und steht deshalb vorn.
			options: Object.fromEntries(
				['K', ...LETTERS.filter((l) => l !== 'K')].map((l) => [
					l.toLowerCase(),
					{ label: l, vars: { letters: letters(l) } }
				])
			)
		},
		label: {
			type: 'text',
			default: 'Themen von A bis Z',
			description: 'Name der Navigation für Screenreader (aria-label am <nav>).'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-alphabet-pager__item',
			note: 'Erzwungen am ersten Buchstaben.'
		},
		focus: {
			label: 'Focus',
			implemented: true,
			force: [':focus'],
			target: 'z-alphabet-pager__item',
			note: 'zeit.de setzt beim Fokus nur die Textfarbe; einen eigenen Fokusrahmen hat der Alphabet Pager nicht.'
		}
	},
	rules: [
		{
			id: 'alphabet-pager/current',
			fix: 'aria-current="page" ergänzen.',
			level: 'error',
			text: 'Der aktuelle Buchstabe trägt aria-current="page".',
			check: ({ byClass, line }) =>
				byClass('z-alphabet-pager__item--current')
					.filter((el) => el.getAttribute('aria-current') !== 'page')
					.map((el) => ({
						rule: 'alphabet-pager/current',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Aktueller Buchstabe ohne aria-current="page".',
						suggestion: 'aria-current="page" ergänzen.'
					}))
		},
		{
			id: 'alphabet-pager/nav',
			fix: '<nav aria-label="Themen von A bis Z"><ul class="z-alphabet-pager">…</ul></nav>',
			level: 'warn',
			text: 'Die Liste steht in einem <nav> mit aria-label.',
			check: ({ byClass, line }) =>
				byClass('z-alphabet-pager')
					.filter((el) => {
						const nav = el.parentNode;
						return !nav || nav.tagName?.toLowerCase() !== 'nav' || !nav.getAttribute('aria-label');
					})
					.map((el) => ({
						rule: 'alphabet-pager/nav',
						level: /** @type {const} */ ('warn'),
						line: line(el),
						message: '.z-alphabet-pager steht nicht direkt in einem <nav> mit aria-label.',
						suggestion:
							'<nav aria-label="Themen von A bis Z"><ul class="z-alphabet-pager">…</ul></nav>'
					}))
		}
	],
	related: ['pager'],
	anatomy: {
		parts: [
			{
				selector: '.z-alphabet-pager',
				label: 'Leiste',
				text: 'Eine Zeile, die auf schmalen Bildschirmen waagrecht scrollt.',
				properties: ['gap', 'overflow-x', 'white-space']
			},
			{
				selector: '.z-alphabet-pager__item--current',
				label: 'Aktueller Buchstabe',
				text: 'Volle Textfarbe.',
				properties: ['color']
			},
			{
				selector: '.z-alphabet-pager__item:not(.z-alphabet-pager__item--current)',
				css: '.z-alphabet-pager__item',
				label: 'Andere Buchstaben',
				text: 'Gedämpft (text-55), im Hover volle Textfarbe.',
				properties: ['color']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (centerpage.css, Klasse .alphabetpager), lokale Kopie vom 2026-11-27; Markup aus den Klassen abgeleitet'
	}
};
