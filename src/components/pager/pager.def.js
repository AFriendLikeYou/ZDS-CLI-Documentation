// @ts-check
// Markup nach der gespeicherten Suchseite von zeit.de (27.11.2026). Abweichung des Pakets:
// <nav> mit aria-label statt <div> und aria-current an der aktuellen Seite (zeit.de hat beides nicht).

/** Seitenzahlen: die aktuelle als Text mit aria-current, die übrigen als Links. */
const page = (/** @type {number} */ n, /** @type {number} */ current) =>
	n === current
		? `\t\t<li class="z-pager__page z-pager__page--current"><span aria-current="page">${n}</span></li>`
		: `\t\t<li class="z-pager__page"><a href="?p=${n}">${n}</a></li>`;

/**
 * Welche Zahlen stehen: immer die erste und die letzte, dazu ein Fenster um die aktuelle Seite (am
 * Anfang und am Ende fünf Zahlen, wie auf zeit.de „1 2 3 4 5 … 99“ und in Figma). Lücken werden zu „…“.
 */
const pages = (/** @type {number} */ current, /** @type {number} */ total) => {
	const shown = new Set([1, total]);
	const from = current <= 3 ? 1 : current >= total - 2 ? total - 4 : current - 1;
	const to = current <= 3 ? 5 : current >= total - 2 ? total : current + 1;
	for (let n = Math.max(1, from); n <= Math.min(total, to); n++) shown.add(n);
	const list = [...shown].sort((x, y) => x - y);
	return list
		.flatMap((n, i) =>
			i > 0 && n - list[i - 1] > 1
				? ['\t\t<li class="z-pager__page" aria-hidden="true"><span>…</span></li>', page(n, current)]
				: [page(n, current)]
		)
		.join('\n');
};

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'pager',
	name: 'Pager',
	category: 'Navigation',
	level: 'molecule',
	root: 'z-pager',
	extraClasses: ['z-pager__pages', 'z-pager__page', 'z-pager__page--current', 'z-pager__volume'],
	files: { css: 'pager.css' },
	preview: 'fill',
	template: ['<nav class="z-pager{classes}" aria-label="{label}">', '{list}{more}</nav>'].join(
		'\n'
	),
	derive: (values) => {
		// format number lässt „3,5“ zu; ganze Seiten, mindestens 1.
		const whole = (/** @type {unknown} */ v) =>
			Math.round(Number(String(v).replace(',', '.'))) || 1;
		const total = Math.max(1, whole(values.total));
		const current = Math.min(total, Math.max(1, whole(values.current)));
		return {
			pages: pages(current, total),
			nextButton:
				current < total
					? `\t<a class="z-button z-button--primary" href="?p=${current + 1}">Nächste Seite</a>\n`
					: ''
		};
	},
	props: {
		layout: {
			type: 'enum',
			default: 'pages',
			description:
				'pages: Seitenzahlen und „Nächste Seite“. volume: nur ein Link zum vorigen Jahrgang („Jahrgang 2025 ›“), wie im Archiv auf zeit.de (.area-pagination); page und next gelten dann nicht.',
			options: {
				pages: {
					label: 'Seitenzahlen',
					vars: { list: '\t<ul class="z-pager__pages">\n{pages}\n\t</ul>\n', more: '{nextLink}' }
				},
				volume: {
					label: 'Voriger Jahrgang',
					class: 'z-pager--volume',
					vars: {
						list: '',
						more: '\t<a class="z-text-button z-text-button--unpadded z-pager__volume" href="https://www.zeit.de/2025/index">Jahrgang 2025 <svg class="svg-symbol z-icon" aria-hidden="true"><use href="#svg-chevron-right"></use></svg></a>\n'
					}
				}
			}
		},
		current: {
			type: 'text',
			format: 'number',
			default: '1',
			description:
				'Aktuelle Seite. Ihre Zahl steht in voller Textfarbe, die übrigen gedämpft; auf der letzten Seite fällt „Nächste Seite“ weg.'
		},
		total: {
			type: 'text',
			format: 'number',
			default: '12',
			description:
				'Anzahl der Seiten. Bis sechs stehen alle Zahlen, darüber die erste, die letzte und ein Fenster um die aktuelle, dazwischen „…“.'
		},
		next: {
			type: 'boolean',
			default: true,
			description:
				'Button „Nächste Seite“ rechts neben den Zahlen. Auf der letzten Seite weglassen.',
			vars: {
				nextLink: ['', '{nextButton}']
			}
		},
		label: {
			type: 'text',
			default: 'Seiten',
			description: 'Name der Navigation für Screenreader (aria-label am <nav>).'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		hover: {
			label: 'Hover',
			implemented: false,
			note: 'Im CSS umgesetzt (Link wird text-100), aber die Seitenlinks tragen keine eigene Klasse, deshalb kann die Vorschau den Hover nicht erzwingen.'
		}
	},
	rules: [
		{
			id: 'pager/nav',
			fix: '<nav class="z-pager" aria-label="Seiten">…</nav>',
			level: 'error',
			text: 'Der Pager ist eine Navigation: ein <nav> mit aria-label.',
			check: ({ byClass, line }) =>
				byClass('z-pager')
					.filter((el) => el.tagName.toLowerCase() !== 'nav' || !el.getAttribute('aria-label'))
					.map((el) => ({
						rule: 'pager/nav',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: '.z-pager ist kein <nav> mit aria-label.',
						suggestion: '<nav class="z-pager" aria-label="Seiten">…</nav>'
					}))
		},
		{
			id: 'pager/current',
			fix: '<li class="z-pager__page z-pager__page--current"><span aria-current="page">3</span></li>',
			level: 'error',
			text: 'Die aktuelle Seite trägt aria-current="page" — sonst hören Screenreader nicht, wo man ist.',
			check: ({ byClass, line }) =>
				byClass('z-pager__page--current')
					.filter((el) => !el.querySelector('[aria-current="page"]'))
					.map((el) => ({
						rule: 'pager/current',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Aktuelle Seite ohne aria-current="page".',
						suggestion:
							'<li class="z-pager__page z-pager__page--current"><span aria-current="page">3</span></li>'
					}))
		}
	],
	related: ['button', 'alphabet-pager'],
	anatomy: {
		parts: [
			{
				selector: '.z-pager',
				label: 'Leiste',
				text: 'Feine Linie oben, Zahlen links, Button rechts.',
				properties: ['border-top', 'gap', 'padding-top']
			},
			{
				selector: '.z-pager__page--current',
				label: 'Aktuelle Seite',
				text: 'Volle Textfarbe, kein Link.',
				properties: ['color']
			},
			{
				selector: '.z-pager__page:not(.z-pager__page--current)',
				css: '.z-pager__page',
				label: 'Andere Seiten',
				text: 'Gedämpft (text-40), im Hover volle Textfarbe.',
				properties: ['color']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheet (centerpage.css, Klasse .pager) und gespeicherte Suchseite, beides vom 2026-11-27'
	},
	// Figma: Komponenten-Set „Pagination“ in der ZDS-Library
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=4439-19505'
	}
};
