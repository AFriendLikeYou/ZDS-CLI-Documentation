// Hilfslinien für die Regler der Komponentenseite (lib/DocDials.svelte): zeichnet über der Seite,
// welcher Abstand, welcher Innenabstand und welche Schriftgröße zu welchem Regler gehört.
// Nur Anzeige: Die Ebene nimmt keine Klicks an und verändert das Layout nicht.

const PANE = '.doc-pane:not([hidden])';

/** Außenabstände: [Regler, Auswahl, Seite]. */
const MARGINS = /** @type {[string, string, 'top' | 'bottom'][]} */ ([
	['section-gap', `${PANE} .section`, 'top'],
	['h2-gap', `${PANE} .section > h2`, 'bottom'],
	['h3-top', `${PANE} .prose > h3`, 'top'],
	['para-gap', `${PANE} .prose > p`, 'bottom'],
	['list-gap', `${PANE} .prose > ul > li`, 'bottom'],
	['rule-gap', `${PANE} .prose ol.rules > li`, 'bottom']
]);
/** Blöcke, deren Abstand oben und unten meist „gap“ ist; weicht er ab, steht der gemessene Wert da. */
const BLOCKS = `${PANE} .prose > :is(figure, aside, div, section, ol, dl, table)`;

/** Innenabstände: [Regler, Auswahl]. */
const PADDINGS = /** @type {[string, string][]} */ ([
	['card-pad', `${PANE} :is(.do-dont--text, .doc-card, .callout)`],
	['cell-y / cell-x', `${PANE} .table-card tr:first-child > :is(th, td)`]
]);

/** Schriften: [Regler, Auswahl, nur das erste je Abschnitt]. */
const TYPE = /** @type {[string, string, boolean][]} */ ([
	['title', 'h1', false],
	['lead', '.lead', false],
	['h2', `${PANE} .section > h2`, false],
	['h3', `${PANE} .prose > h3`, false],
	['body', `${PANE} .prose > p`, true]
]);

/** Bausteine: [Name, Auswahl]. */
const NAMES = /** @type {[string, string][]} */ ([
	['Steckbrief', `${PANE} dl.facts`],
	['Verwenden', `${PANE} .do-dont-group:has(.do-dont--text)`],
	['Do / Don’t', `${PANE} .do-dont-group:not(:has(.do-dont--text))`],
	['Abbildung', `${PANE} .doc-figure`],
	['Tabelle', `${PANE} .table-card`],
	['Beispiel', `${PANE} .example`],
	['Hinweis', `${PANE} .callout`],
	['Karte', `${PANE} .doc-card`],
	['Regeln', `${PANE} ol.rules`],
	['Angaben', `${PANE} dl.kv`],
	['Schritte', `${PANE} ol.steps`],
	['Vorführung', `${PANE} :is(.demo, .motion)`],
	['Code', `${PANE} .code-card`],
	['Werkzeug', `${PANE} .panel`],
	['Checkliste', `${PANE} .checklist`]
]);

const px = (/** @type {number} */ n) => `${Math.round(n * 10) / 10}`;

/**
 * @param {HTMLElement} main
 * @param {HTMLElement} layer
 * @param {{ margins: boolean, paddings: boolean, type: boolean, names: boolean }} show
 * @param {Record<string, number>} values aktuelle Reglerwerte, Schlüssel ohne „--doc-“
 * @param {string | null} hot Regler, der gerade verstellt wurde (wird immer gezeigt und betont)
 */
export function drawGuides(main, layer, show, values, hot) {
	const origin = main.getBoundingClientRect();
	const out = /** @type {string[]} */ ([]);
	const visible = (/** @type {Element} */ el) => el.getClientRects().length > 0;
	const all = (/** @type {string} */ sel) => [...main.querySelectorAll(sel)].filter(visible);
	const isHot = (/** @type {string} */ key) => !!hot && key.split(' / ').includes(hot);

	/**
	 * @param {string} kind
	 * @param {string} key
	 * @param {number} x
	 * @param {number} y
	 * @param {number} w
	 * @param {number} h
	 * @param {string} [label]
	 */
	const box = (kind, key, x, y, w, h, label) => {
		if (w <= 0 || h <= 0) return;
		const cls = `g g--${kind}${isHot(key) ? ' is-hot' : ''}${h < 14 ? ' g--thin' : ''}`;
		out.push(
			`<div class="${cls}" style="left:${px(x - origin.left)}px;top:${px(y - origin.top)}px;width:${px(w)}px;height:${px(h)}px">${
				label ? `<span>${label}</span>` : ''
			}</div>`
		);
	};

	// Außenabstände
	const sectionOf = (/** @type {Element} */ el) => el.closest('.section');
	for (const [key, sel, side] of MARGINS) {
		if (!show.margins && !isHot(key)) continue;
		const labelled = new Set();
		for (const el of all(sel)) {
			const m = parseFloat(getComputedStyle(el)[side === 'top' ? 'marginTop' : 'marginBottom']);
			if (!m) continue;
			const r = el.getBoundingClientRect();
			// Schmale Abstände nur einmal je Abschnitt beschriften, sonst wird es unlesbar.
			const once = m < 14 && labelled.has(sectionOf(el));
			labelled.add(sectionOf(el));
			box(
				'margin',
				key,
				r.left,
				side === 'top' ? r.top - m : r.bottom,
				r.width,
				m,
				once ? '' : `${key} ${px(m)}`
			);
		}
	}
	if (show.margins || hot === 'gap') {
		for (const el of all(BLOCKS)) {
			const cs = getComputedStyle(el);
			const r = el.getBoundingClientRect();
			for (const side of /** @type {const} */ (['top', 'bottom'])) {
				const m = parseFloat(side === 'top' ? cs.marginTop : cs.marginBottom);
				if (!m) continue;
				const own = Math.abs(m - values.gap) < 0.5;
				if (!show.margins && !own) continue;
				box(
					own ? 'margin' : 'fixed',
					own ? 'gap' : '',
					r.left,
					side === 'top' ? r.top - m : r.bottom,
					r.width,
					m,
					own ? `gap ${px(m)}` : `fest ${px(m)}`
				);
			}
		}
	}

	// Innenabstände: vier Streifen je Fläche
	for (const [key, sel] of PADDINGS) {
		if (!show.paddings && !isHot(key)) continue;
		for (const el of all(sel)) {
			const cs = getComputedStyle(el);
			const r = el.getBoundingClientRect();
			const [t, ri, b, l] = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map(
				parseFloat
			);
			box('pad', key, r.left, r.top, r.width, t, `${key} ${px(t)} / ${px(l)}`);
			box('pad', key, r.left, r.bottom - b, r.width, b);
			box('pad', key, r.left, r.top + t, l, r.height - t - b);
			box('pad', key, r.right - ri, r.top + t, ri, r.height - t - b);
		}
	}
	if (show.paddings || hot === 'pad-x' || hot === 'width') {
		const cs = getComputedStyle(main);
		const [l, ri] = [parseFloat(cs.paddingLeft), parseFloat(cs.paddingRight)];
		box('pad', 'pad-x', origin.left, origin.top, l, origin.height, `pad-x ${px(l)}`);
		box('pad', 'pad-x', origin.right - ri, origin.top, ri, origin.height);
		box('rule', 'width', origin.left, origin.top, origin.width, 1, `width ${px(origin.width)}`);
	}

	// Schrift und Maße
	for (const [key, sel, first] of TYPE) {
		const mine = key === 'body' ? ['body', 'leading', 'measure'] : [key];
		if (!show.type && !mine.includes(hot ?? '')) continue;
		const seen = new Set();
		for (const el of all(sel)) {
			if (first && seen.has(sectionOf(el))) continue;
			seen.add(sectionOf(el));
			const cs = getComputedStyle(el);
			const r = el.getBoundingClientRect();
			const size = parseFloat(cs.fontSize);
			const leading = parseFloat(cs.lineHeight) / size;
			const text =
				key === 'body'
					? `body ${px(size)} / leading ${px(leading)} / measure ${px(r.width)} px`
					: `${key} ${px(size)}`;
			box('type', mine.find((k) => k === hot) ?? key, r.left, r.top, r.width, r.height, text);
		}
	}
	if (show.type || hot === 'stage-h' || hot === 'tabs-gap') {
		const stage = main.querySelector('.doc-stage .playground__canvas');
		if (stage && visible(stage)) {
			const r = stage.getBoundingClientRect();
			box('type', 'stage-h', r.left, r.top, r.width, r.height, `stage-h ${px(r.height)}`);
		}
		const tabs = all('.doc-tabs > *');
		tabs.slice(1).forEach((tab, i) => {
			const prev = tabs[i].getBoundingClientRect();
			const r = tab.getBoundingClientRect();
			box(
				'margin',
				'tabs-gap',
				prev.right,
				r.top,
				r.left - prev.right,
				r.height,
				i ? '' : `tabs-gap ${px(r.left - prev.right)}`
			);
		});
	}

	// Bausteine benennen
	if (show.names) {
		for (const [name, sel] of NAMES) {
			for (const el of all(sel)) {
				const r = el.getBoundingClientRect();
				box('name', '', r.left, r.top, r.width, r.height, name);
			}
		}
	}

	layer.innerHTML = out.join('');
}
