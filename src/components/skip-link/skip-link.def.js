// @ts-check
// Markup nach den gespeicherten Seiten von zeit.de (alle 13, 28.11.2026): <a class="skiplink" href="#main">
// als erstes Element der Seite. Abweichungen des Pakets: Klasse z-skip-link, Fokusfarbe als Token
// statt #355bde, ohne id="top" (Nach oben im Footer braucht kein Sprungziel).

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'skip-link',
	name: 'Skip Link',
	category: 'Navigation',
	level: 'atom',
	root: 'z-skip-link',
	extraClasses: [],
	files: { css: 'skip-link.css' },
	// Im Rahmen: Die Doku-Seite hat kein Ziel #main, und der Link liegt oben links über allem.
	preview: 'frame',
	template: '<a class="z-skip-link{classes}" href="#{target}">{label}</a>',
	props: {
		target: {
			type: 'text',
			default: 'main',
			description:
				'id des Hauptinhalts, ohne #. Passt zur Vorgabe von mainId der Page (<main id="main">).'
		},
		label: {
			type: 'text',
			default: 'Zum Inhalt springen',
			description: 'Text des Links; erscheint erst, wenn er mit der Tastatur den Fokus bekommt.'
		}
	},
	states: {
		default: { label: 'Versteckt', implemented: true },
		focus: {
			label: 'Fokus',
			implemented: true,
			force: [':focus', ':focus-visible']
		}
	},
	rules: [
		{
			id: 'skip-link/first',
			fix: 'Den Skip Link als erstes Element in body setzen, vor den Header.',
			level: 'warn',
			text: 'Der Skip Link ist das erste, was die Tastatur erreicht.',
			check: ({ byClass, line }) =>
				byClass('z-skip-link')
					.filter((a) => {
						let prev = a.previousElementSibling;
						while (prev && /^(script|style|link|svg|template)$/i.test(prev.tagName ?? ''))
							prev = prev.previousElementSibling;
						return Boolean(prev);
					})
					.map((a) => ({
						rule: 'skip-link/first',
						level: /** @type {const} */ ('warn'),
						line: line(a),
						message: 'Vor dem Skip Link steht schon etwas.',
						suggestion: 'Den Skip Link als erstes Element in body setzen, vor den Header.'
					}))
		}
	],
	related: ['page', 'header'],
	anatomy: {
		parts: [
			{
				selector: '.z-skip-link',
				label: 'Link',
				text: 'Unsichtbar, bis er per Tastatur den Fokus bekommt; dann blaue Fläche mit weißem Text oben links.',
				properties: ['clip-path', 'background-color', 'padding']
			}
		]
	},
	provenance: {
		source: 'zeit.de-Stylesheet (base.css, .skiplink) und gespeicherte Seiten, alles vom 2026-11-28'
	}
};
