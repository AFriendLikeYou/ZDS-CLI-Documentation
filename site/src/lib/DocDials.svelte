<!--
  Regler zum Feinjustieren der Komponentenseite (DialKit). Jeder Regler setzt eine CSS-Variable
  auf <main>; die Werte bleiben im Browser gespeichert. „CSS kopieren“ legt den Variablenblock
  in die Zwischenablage, damit er nach app.css übernommen werden kann.
  „Hilfslinien“ zeigt über der Seite, was ein Regler bewegt (lib/doc-guides.js); „Vorschläge“
  schaltet Entwürfe zur Gliederung um, die noch nicht entschieden sind (Regeln unten im <style>).
  Einschalten: ?dials an die Adresse hängen (ausschalten: ?dials=0).
-->
<script>
	import { createDialKitController, DialRoot } from 'dialkit/svelte';
	import { drawGuides } from './doc-guides.js';

	const UNITS = /** @type {Record<string, string>} */ ({ leading: '', measure: 'ch' });
	// Gruppen mit Maßen: Schlüssel = Name der CSS-Variable ohne „--doc-“.
	const LAYOUT = ['Seite', 'Schrift', 'Abstände', 'Karten und Tabellen'];
	// Vorschläge zur Gliederung: Auswahl → Attribut data-p-… auf <main>.
	const PROPOSALS = /** @type {Record<string, string>} */ ({
		Kapitel: 'pChapter',
		Abschnitte: 'pSub',
		Bausteine: 'pBlocks',
		Bilder: 'pFigures',
		Paare: 'pPairs'
	});
	const pick = (/** @type {string[]} */ ...options) => ({
		type: /** @type {const} */ ('select'),
		options,
		default: options[0]
	});

	const dial = createDialKitController(
		'Doku-Layout',
		{
			Hilfslinien: {
				'Beim Verstellen zeigen': true,
				Abstände: false,
				Innenabstände: false,
				'Schrift und Maße': false,
				'Bausteine benennen': false
			},
			Vorschläge: {
				Kapitel: pick('Heute', 'Linie', 'Nummer'),
				Abschnitte: pick('Heute', 'Betont', 'Randspalte'),
				Bausteine: pick('Heute', 'Unterschieden'),
				Bilder: pick('Heute', 'Kompakt', 'Nebeneinander'),
				Paare: pick('Heute', 'Kompakt')
			},
			Seite: {
				width: [976, 720, 1280, 8],
				'pad-x': [48, 16, 96, 4],
				radius: [12, 0, 24, 1],
				'tabs-gap': [24, 8, 48, 2],
				'stage-h': [320, 200, 560, 10]
			},
			Schrift: {
				title: [32, 24, 56, 1],
				lead: [18, 14, 24, 1],
				h2: [22, 16, 32, 1],
				h3: [16, 13, 22, 1],
				body: [15, 13, 18, 0.5],
				leading: [1.7, 1.3, 2, 0.05],
				measure: [72, 50, 110, 1]
			},
			Abstände: {
				'section-gap': [64, 24, 120, 4],
				'h2-gap': [16, 4, 40, 2],
				'h3-top': [32, 8, 64, 2],
				'para-gap': [16, 4, 32, 2],
				'list-gap': [6, 0, 16, 1],
				'rule-gap': [16, 4, 40, 2],
				gap: [24, 8, 48, 2]
			},
			'Karten und Tabellen': {
				'card-pad': [20, 8, 40, 2],
				'cell-y': [12, 4, 24, 1],
				'cell-x': [16, 4, 32, 1]
			},
			'CSS kopieren': { type: 'action' },
			Zurücksetzen: { type: 'action' }
		},
		{
			id: 'zds-doc-layout',
			persist: true,
			defaultCollapsed: true,
			onAction: (/** @type {string} */ path) => {
				if (path === 'CSS kopieren') navigator.clipboard?.writeText(css()).catch(() => {});
				if (path === 'Zurücksetzen') {
					dial.resetValues();
				}
			}
		}
	);

	const group = (/** @type {string} */ name) => /** @type {any} */ (dial.values)[name];
	/** @returns {Record<string, number>} */
	const numbers = () => Object.assign({}, ...LAYOUT.map(group));
	/** @returns {[string, string][]} */
	const pairs = () =>
		Object.entries(numbers()).map(([key, v]) => [`--doc-${key}`, `${v}${UNITS[key] ?? 'px'}`]);
	const css = () =>
		`.site-main--component {\n${pairs()
			.map(([k, v]) => `\t${k}: ${v};`)
			.join('\n')}\n}`;

	// Nicht reaktiv: Merker für „welcher Regler wurde gerade bewegt“.
	/** @type {Record<string, number> | null} */
	let previous = null;
	/** @type {string | null} */
	let hot = null;
	let hotTimer = 0;
	let frame = 0;

	$effect(() => {
		const main = /** @type {HTMLElement | null} */ (
			document.querySelector('.site-main--component')
		);
		if (!main) return;
		const values = numbers();
		const guides = /** @type {Record<string, boolean>} */ ({ ...group('Hilfslinien') });
		const proposals = /** @type {Record<string, string>} */ ({ ...group('Vorschläge') });

		for (const [k, v] of pairs()) main.style.setProperty(k, v);
		for (const [label, name] of Object.entries(PROPOSALS)) {
			main.dataset[name] = String(proposals[label]).toLowerCase();
		}

		const layer = document.createElement('div');
		layer.className = 'doc-guides';
		layer.setAttribute('aria-hidden', 'true');
		main.append(layer);

		const draw = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() =>
				drawGuides(
					main,
					layer,
					{
						margins: guides['Abstände'],
						paddings: guides['Innenabstände'],
						type: guides['Schrift und Maße'],
						names: guides['Bausteine benennen']
					},
					values,
					hot
				)
			);
		};

		if (previous && guides['Beim Verstellen zeigen']) {
			const changed = Object.keys(values).find((k) => values[k] !== previous?.[k]);
			if (changed) {
				hot = changed;
				clearTimeout(hotTimer);
				hotTimer = window.setTimeout(() => {
					hot = null;
					draw();
				}, 1800);
			}
		}
		previous = values;
		draw();

		// Neu zeichnen, wenn sich die Seite ändert: Fensterbreite, Reiter, Plattform, nachgeladene Bilder.
		const resize = new ResizeObserver(draw);
		resize.observe(main);
		const mutate = new MutationObserver(draw);
		mutate.observe(main, {
			subtree: true,
			attributes: true,
			attributeFilter: ['hidden', 'data-platform', 'open']
		});
		return () => {
			cancelAnimationFrame(frame);
			resize.disconnect();
			mutate.disconnect();
			layer.remove();
		};
	});
</script>

<DialRoot position="bottom-right" />

<style>
	:global {
		/* ── Hilfslinien ────────────────────────────────────────────────────────────────────────
		   Feste Farben wie in den Entwicklerwerkzeugen der Browser: Orange = Außenabstand,
		   Grün = Innenabstand, Blau = Schrift und Maße, Violett = Baustein. Ein Werkzeug, kein
		   Teil der Seite, deshalb ohne --site-Rollen. */
		.site-main--component {
			position: relative;
		}
		.doc-guides {
			position: absolute;
			inset: 0;
			z-index: 4;
			pointer-events: none;
		}
		.doc-guides .g {
			position: absolute;
			box-sizing: border-box;
			font:
				500 10px/1 ui-monospace,
				'SF Mono',
				Menlo,
				monospace;
			--g: 245 138 31;
		}
		.doc-guides .g span {
			position: absolute;
			right: 0;
			top: 50%;
			translate: 0 -50%;
			padding: 3px 5px;
			border-radius: 3px;
			background: rgb(var(--g));
			color: #fff;
			white-space: nowrap;
		}
		.doc-guides .g--margin,
		.doc-guides .g--fixed {
			background: repeating-linear-gradient(
				-45deg,
				rgb(var(--g) / 0.34) 0 4px,
				rgb(var(--g) / 0.14) 4px 8px
			);
		}
		.doc-guides .g--fixed {
			--g: 120 120 120;
		}
		.doc-guides .g--pad {
			--g: 34 160 90;
			background: rgb(var(--g) / 0.26);
		}
		.doc-guides .g--pad span {
			top: 0;
			right: auto;
			left: 0;
			translate: 0 0;
		}
		.doc-guides .g--type {
			--g: 37 110 235;
			outline: 1px dashed rgb(var(--g) / 0.7);
		}
		.doc-guides .g--rule {
			--g: 37 110 235;
			background: rgb(var(--g));
		}
		.doc-guides :is(.g--type, .g--rule) span {
			top: 0;
			translate: 0 -100%;
			border-radius: 3px 3px 0 0;
		}
		.doc-guides .g--name {
			--g: 140 70 220;
			outline: 1.5px solid rgb(var(--g) / 0.8);
			outline-offset: 2px;
		}
		.doc-guides .g--name span {
			top: -2px;
			right: auto;
			left: -2px;
			translate: 0 -100%;
			border-radius: 3px 3px 0 0;
		}
		.doc-guides .g.is-hot {
			z-index: 1;
			outline: 2px solid rgb(var(--g));
		}
		.doc-guides .g--margin.is-hot,
		.doc-guides .g--pad.is-hot {
			background: rgb(var(--g) / 0.5);
		}

		/* ── Vorschläge zur Gliederung (noch nicht entschieden) ───────────────────────────────── */

		/* Kapitel „Linie“ und „Nummer“: Jedes Kapitel beginnt mit einer Linie über die ganze Breite
		   und einer deutlich größeren Überschrift. */
		.site-main--component:is([data-p-chapter='linie'], [data-p-chapter='nummer'])
			.doc-pane
			.section {
			margin-top: calc(var(--doc-section-gap) + 8px);
			padding-top: 48px;
			border-top: 1px solid var(--site-border);
		}
		.site-main--component:is([data-p-chapter='linie'], [data-p-chapter='nummer'])
			.doc-pane
			> .section:first-child {
			margin-top: 16px;
			border-top: 0;
		}
		.site-main--component:is([data-p-chapter='linie'], [data-p-chapter='nummer'])
			.doc-pane
			.section
			> h2 {
			margin-bottom: 24px;
			font-size: calc(var(--doc-h2) + 8px);
			letter-spacing: -0.015em;
		}
		.site-main--component[data-p-chapter='nummer'] {
			counter-reset: chapter;
		}
		/* Gezählt wird am Abschnitt, nicht an der Überschrift: Die Randspalte macht den Abschnitt zum
		   Container, und darin gesetzte Zähler gelten nur innerhalb. */
		.site-main--component[data-p-chapter='nummer'] .doc-pane .section {
			counter-increment: chapter;
		}
		.site-main--component[data-p-chapter='nummer'] .doc-pane .section > h2::before {
			content: counter(chapter, decimal-leading-zero);
			display: block;
			margin-bottom: 12px;
			font-size: 13px;
			font-weight: 500;
			letter-spacing: 0;
			font-variant-numeric: tabular-nums;
			color: var(--site-muted);
		}

		/* Abschnitte „Betont“: größere Zwischenüberschrift, mehr Luft und eine feine Linie davor. */
		.site-main--component[data-p-sub='betont'] .doc-pane .prose > h3 {
			margin-top: calc(var(--doc-h3-top) + 16px);
			padding-top: 28px;
			border-top: 1px solid color-mix(in srgb, var(--site-border) 60%, transparent);
			font-size: calc(var(--doc-h3) + 3px);
		}

		/* Abschnitte „Randspalte“: Die Zwischenüberschrift steht links, der Inhalt rechts daneben.
		   Die Elemente sind Geschwister, deshalb ein Raster: h3 in Spalte 1, alles danach in Spalte 2;
		   was vor der ersten h3 steht, läuft über beide Spalten. Im Raster fallen Außenabstände nicht
		   zusammen, darum hier ein einheitlicher Abstand nach unten. */
		@media (min-width: 1000px) {
			.site-main--component[data-p-sub='randspalte'] .doc-pane .prose:has(> h3) {
				display: grid;
				grid-template-columns: 208px minmax(0, 1fr);
				column-gap: 32px;
				container-type: inline-size;
			}
			.site-main--component[data-p-sub='randspalte'] .doc-pane .prose:has(> h3) > * {
				grid-column: 2;
				min-width: 0;
			}
			.site-main--component[data-p-sub='randspalte']
				.doc-pane
				.prose:has(> h3)
				> :not(h3):not(h3 ~ *) {
				grid-column: 1 / -1;
			}
			.site-main--component[data-p-sub='randspalte'] .doc-pane .prose:has(> h3) > h3 ~ * {
				margin-top: 0;
				margin-bottom: var(--doc-gap);
			}
			.site-main--component[data-p-sub='randspalte'] .doc-pane .prose:has(> h3) > h3 ~ p {
				margin-bottom: var(--doc-para-gap);
			}
			.site-main--component[data-p-sub='randspalte'] .doc-pane .prose:has(> h3) > h3 {
				position: relative;
				grid-column: 1;
				margin: 44px 0 0;
				line-height: 1.4;
			}
			.site-main--component[data-p-sub='randspalte'] .doc-pane .prose:has(> h3) > h3 + * {
				margin-top: 44px;
			}
			.site-main--component[data-p-sub='randspalte'] .doc-pane .prose:has(> h3) > h3::before {
				content: '';
				position: absolute;
				top: -22px;
				left: 0;
				width: 100cqw;
				border-top: 1px solid color-mix(in srgb, var(--site-border) 60%, transparent);
			}
		}

		/* Bausteine „Unterschieden“: jede Sorte mit eigener Sprache.
		   Rahmen = zum Anfassen (Beispiel, Vorführung). Farbfläche = Bewertung (Do / Don’t, Hinweis).
		   Graue Fläche = Abbildung. Nur Linien = Daten (Tabelle, Angaben). */
		.site-main--component[data-p-blocks='unterschieden'] .table-card {
			border: 0;
			border-radius: 0;
			overflow: visible;
		}
		.site-main--component[data-p-blocks='unterschieden'] .table-card figcaption {
			padding: 0 0 10px;
			border: 0;
			background: none;
			font-weight: 600;
			color: var(--site-text);
		}
		.site-main--component[data-p-blocks='unterschieden'] .table-card table {
			border-top: 2px solid var(--site-text);
			border-bottom: 1px solid var(--site-border);
		}
		.site-main--component[data-p-blocks='unterschieden'] .table-card :is(th, td):first-child {
			padding-left: 0;
		}
		.site-main--component[data-p-blocks='unterschieden'] .table-card thead th {
			background: none;
		}
		.site-main--component[data-p-blocks='unterschieden'] .do-dont__example {
			outline: 0;
			background-color: color-mix(in srgb, var(--do-dont-tone) 9%, var(--site-bg));
		}
		/* Kacheln mit Figma-Bild bleiben hell (das Bild ist hell gezeichnet); die Tönung liegt auf Weiß. */
		.site-main--component[data-p-blocks='unterschieden'] .do-dont__example:has(.do-dont__figure) {
			background-color: color-mix(in srgb, var(--do-dont-tone) 9%, var(--site-stage-light));
		}
		.site-main--component[data-p-blocks='unterschieden'] .do-dont--text {
			border-color: transparent;
			background: color-mix(in srgb, var(--do-dont-tone) 7%, var(--site-bg));
		}
		.site-main--component[data-p-blocks='unterschieden'] .doc-figure__media {
			border: 0;
			background: var(--site-surface);
		}
		.site-main--component[data-p-blocks='unterschieden'] .doc-card {
			margin: 0;
			padding: 28px 0 32px;
			border: 0;
			border-top: 1px solid var(--site-border);
			border-radius: 0;
		}
		.site-main--component[data-p-blocks='unterschieden'] .prose .doc-card__count {
			display: inline-block;
			margin-bottom: 10px;
			padding: 3px 9px;
			border-radius: 999px;
			background: var(--site-surface);
			font-size: 12px;
			font-weight: 500;
		}

		/* Paare „Kompakt“: Do / Don’t mit einzeiligen Beispielen (Wording) brauchen keine hohe Bühne.
		   Flache Kacheln, engerer Abstand zwischen den Paaren, Begründung kleiner. */
		.site-main--component[data-p-pairs='kompakt']
			.do-dont__example:has(.z-notification, .specimen) {
			min-height: 72px;
			padding: 14px 12px;
		}
		.site-main--component[data-p-pairs='kompakt'] .do-dont-group:not(:has(.do-dont--text)) {
			gap: 14px 16px;
			margin: 16px 0;
		}
		.site-main--component[data-p-pairs='kompakt'] .do-dont:not(.do-dont--text) .do-dont__note {
			margin-top: 6px;
			font-size: 14px;
			line-height: 1.5;
		}

		/* Bilder „Kompakt“: höchstens 320 px hoch, der Klick öffnet weiter die große Fassung. */
		.site-main--component[data-p-figures='kompakt'] .doc-figure img {
			max-height: 320px;
		}
		.site-main--component[data-p-figures='kompakt'] .doc-figure__media {
			padding: 12px;
		}
		/* Bilder „Nebeneinander“: Zwei Abbildungen, die direkt aufeinander folgen, teilen sich die Zeile. */
		@media (min-width: 800px) {
			.site-main--component[data-p-figures='nebeneinander']
				.prose
				> :is(.doc-figure:has(+ .doc-figure), .doc-figure + .doc-figure) {
				display: inline-block;
				width: calc(50% - 10px);
				margin-right: 4px;
				vertical-align: top;
			}
			.site-main--component[data-p-figures='nebeneinander']
				.prose
				> :is(.doc-figure:has(+ .doc-figure), .doc-figure + .doc-figure)
				img {
				max-height: 320px;
			}
			/* Die Regel oben setzt display und würde sonst die Bilder der anderen Plattform zeigen. */
			.site-main--component[data-p-figures='nebeneinander'][data-platform='web']
				.prose
				> .doc-figure[data-platform='app'],
			.site-main--component[data-p-figures='nebeneinander'][data-platform='app']
				.prose
				> .doc-figure[data-platform='web'] {
				display: none;
			}
		}
		/* In der Randspalte ist der Inhalt schmaler; dort bleiben Abbildungen untereinander. */
		@media (min-width: 1000px) {
			.site-main--component[data-p-sub='randspalte'][data-p-figures='nebeneinander']
				.doc-pane
				.prose:has(> h3)
				> h3
				~ .doc-figure {
				width: auto;
				margin-right: 0;
			}
		}
	}
</style>
