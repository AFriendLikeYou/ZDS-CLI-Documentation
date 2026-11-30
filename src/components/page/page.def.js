// @ts-check
// Seitenrahmen nach zeit.de (.page__content, base.css): höchstens 62,5rem breit, mittig, mit dem
// Hauptinhalt als <main>. Kopf und Fuß der Seite kommen als eigene Komponenten dazu.

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'page',
	name: 'Page',
	category: 'Layout',
	level: 'layout',
	root: 'z-page',
	extraClasses: ['z-page__main', 'z-page__footer'],
	files: { css: 'page.css' },
	template: [
		'<div class="z-page{classes}">',
		'\t<!-- Kopf: zuerst der Skip Link (zds render skip-link), dann der Seitenkopf (zds render header), beide vor main -->',
		'\t<main class="z-page__main" id="{mainId}">',
		'\t\t<!-- Inhalt: Abschnitte aus zds render section, ein Artikel aus zds render article -->',
		'\t</main>{footer}',
		'</div>'
	].join('\n'),
	props: {
		contentWidth: {
			type: 'enum',
			default: 'default',
			description:
				'Inhaltsbreite der ganzen Seite: Standard (default) 55,75rem; schmal (narrow) 46,25rem wie die Podcast-Serienseiten auf zeit.de (dort setzt die Seite --z-ds-content-width um). Gilt für alle Abschnitte darin.',
			options: {
				default: { label: 'Standard' },
				narrow: { label: 'Schmal', class: 'z-page--narrow' }
			}
		},
		withFooter: {
			type: 'boolean',
			default: true,
			description:
				'Seitenfuß nach main wie auf zeit.de (.footer): Seitenrand, 12 px Schrift, alles darin in Inhaltsbreite. Hinein kommen die Brotkrumen (zds render breadcrumbs, wo die Seite welche hat) und darunter der Footer (zds render footer). Aus nur, wenn die Seite in einem fremden Rahmen steht (App, eingebettete Seite).',
			vars: {
				footer: [
					'',
					'\n\t<footer class="z-page__footer">\n\t\t<!-- Fuß: Brotkrumen (zds render breadcrumbs), darunter der Footer (zds render footer) -->\n\t</footer>'
				]
			}
		},
		mainId: {
			type: 'text',
			default: 'main',
			description: 'id des Hauptinhalts, Ziel für den Link „Zum Inhalt springen“.',
			internal: true
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [
		{
			id: 'page/one-main',
			fix: 'Nur ein <main>; weitere Bereiche als <section> (zds render section).',
			level: 'error',
			text: 'Eine Seite hat genau einen Hauptinhalt (<main>).',
			check: ({ root, line }) => {
				const mains = root.querySelectorAll('main');
				return mains.length > 1
					? [
							{
								rule: 'page/one-main',
								level: /** @type {const} */ ('error'),
								line: line(mains[1]),
								message: `${mains.length}-mal <main> auf der Seite.`,
								suggestion: 'Nur ein <main>; weitere Bereiche als <section> (zds render section).'
							}
						]
					: [];
			}
		},
		{
			id: 'page/one-surface',
			level: 'warn',
			text: 'Höchstens eine Fläche je Seite außerhalb des Artikeltexts (Box, Notice Box, Printbox, eine Gruppe Kacheln). So halten es alle zeit.de-Vorlagen: Abstand und Linie trennen, die Fläche hebt das eine hervor, das ohne sie falsch gelesen würde.',
			fix: 'Das schwächste Mittel nehmen: Abstand, dann Linie, dann Section. Die Fläche nur für das eine, das ohne sie falsch gelesen würde.',
			exceptions: [
				'Kacheln (Teaser tile) im selben Behälter zählen zusammen als eine Fläche.',
				'Flächen im Artikeltext (z-article__body) zählen nicht.'
			],
			check: ({ root, ancestor, line }) => {
				const main = root.querySelector('main');
				if (!main) return [];
				const seen = new Set();
				const surfaces = main
					.querySelectorAll('.z-box, .z-notice-box, .z-teaser--printbox, .z-teaser--tile')
					.filter((el) => !ancestor(el, (n) => n.classList?.contains('z-article__body')))
					.filter((el) => !ancestor(el, (n) => n.classList?.contains('z-modal')))
					.filter((el) => {
						// Kacheln einer Reihe sind eine Fläche
						const key = el.classList.contains('z-teaser--tile') ? el.parentNode : el;
						if (seen.has(key)) return false;
						seen.add(key);
						return true;
					});
				return surfaces.length > 1
					? [
							{
								rule: 'page/one-surface',
								level: /** @type {const} */ ('warn'),
								line: line(surfaces[1]),
								message: `${surfaces.length} Flächen auf der Seite; jede weitere nimmt der ersten die Wirkung.`,
								suggestion:
									'Eine Fläche behalten; die übrigen Inhalte mit Abstand, Linie oder als eigene Section trennen (zds docs seiten-bauen, Abschnitt „Behälter“).'
							}
						]
					: [];
			}
		}
	],
	related: ['section', 'grid'],
	provenance: {
		source:
			'zeit.de-Stylesheet base.css (.page__content), lokale Kopie vom 2026-11-27; Klasse umbenannt in .z-page'
	}
};
