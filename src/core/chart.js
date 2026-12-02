// @ts-check
/**
 * Datengrafiken als Entwurf, vom Server gebaut: Der Agent gibt nur Daten (Name, Wert), die Geometrie
 * und das Markup entstehen hier. Spart bei einer Sitzverteilung rund 20.000 Zeichen, die sonst als
 * SVG-Pfade im Aufruf stünden, und hält Farben und Abstände sicher bei den Tokens.
 *
 * Arten: hemicycle (Halbkreis, ein Punkt je Sitz), stacked (ein Band über die volle Breite),
 * ranked (Rangliste mit Balken, wie „Meistgelesen“). Für Parteien gibt es im ZDS keine Farben:
 * Die Fraktionen wechseln zwischen den Datenfarben data-bar und data-label, eine Hervorhebung nimmt
 * data-marker. Zuordnen lässt sich jeder Teil über seinen Namen direkt am Segment (ab mittlerer
 * Breite) und über den Zeiger: Segment oder Legendenzeile hervorheben, der Rest tritt zurück.
 */
import { ZdsError } from './errors.js';
import { CHART_PRESETS, presetList } from './chart-presets.js';

export const CHART_TYPES = ['hemicycle', 'stacked', 'ranked'];

const esc = (/** @type {unknown} */ s) =>
	String(s ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
const de = (/** @type {number} */ n) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const r1 = (/** @type {number} */ n) => Math.round(n * 10) / 10;

const CSS = `<style>
.z-data-chart{display:flex;flex-direction:column;gap:var(--z-ds-space-m);margin:0;padding:var(--z-ds-space-l) 0;border-top:1px solid var(--z-ds-color-border-70);border-bottom:1px solid var(--z-ds-color-border-70);color:var(--z-ds-color-text-100)}
.z-data-chart__title{margin:0;font-size:var(--z-ds-fontsize-20);line-height:var(--z-ds-lineheight-12);font-weight:700}
.z-data-chart__meta{margin:0;font-size:var(--z-ds-fontsize-14);color:var(--z-ds-color-text-70)}
.z-data-chart__plot{container-type:inline-size}
.z-data-chart__area{position:relative}
.z-data-chart [data-i]{transition:opacity .15s ease-out}
.z-data-chart__item:focus-visible{outline:2px solid var(--z-ds-color-text-100);outline-offset:2px}
.z-data-chart__name,.z-data-chart__names{display:none;font-size:var(--z-ds-fontsize-14);line-height:var(--z-ds-lineheight-12);color:var(--z-ds-color-text-70);white-space:nowrap}
.z-data-chart__name{position:absolute;pointer-events:none}
.z-data-chart__name b,.z-data-chart__names b{color:var(--z-ds-color-text-100)}
.z-data-chart__name--start{transform:translate(-100%,-50%)}
.z-data-chart__name--mid{transform:translate(-50%,-100%)}
.z-data-chart__name--end{transform:translate(0,-50%)}
.z-data-chart__names{gap:var(--z-ds-space-xxxs);margin-top:var(--z-ds-space-s)}
.z-data-chart__names span{flex:0 1 var(--share);min-width:var(--z-ds-space-xxxs);text-align:center}
.z-data-chart__names span:first-child{text-align:start}
.z-data-chart__names span:last-child{text-align:end}
.z-data-chart__graphic{display:block;width:100%;height:auto}
.z-data-chart__row{fill:none;stroke-linecap:round}
.z-data-chart__row--bar,.z-data-chart__part--bar,.z-data-chart__swatch--bar{stroke:var(--z-ds-color-data-bar);background:var(--z-ds-color-data-bar);fill:var(--z-ds-color-data-bar)}
.z-data-chart__row--label,.z-data-chart__part--label,.z-data-chart__swatch--label{stroke:var(--z-ds-color-data-label);background:var(--z-ds-color-data-label);fill:var(--z-ds-color-data-label)}
.z-data-chart__row--marker,.z-data-chart__part--marker,.z-data-chart__swatch--marker{stroke:var(--z-ds-color-data-marker);background:var(--z-ds-color-data-marker);fill:var(--z-ds-color-data-marker)}
.z-data-chart__row--track,.z-data-chart__part--track,.z-data-chart__swatch--track{stroke:var(--z-ds-color-data-track);background:var(--z-ds-color-data-track);fill:var(--z-ds-color-data-track);box-shadow:inset 0 0 0 1px var(--z-ds-color-data-label)}
.z-data-chart__graphic circle.z-data-chart__part--track{stroke:var(--z-ds-color-data-label);stroke-width:1}
.z-data-chart__graphic .z-data-chart__row{fill:none}
.z-data-chart__line{stroke:var(--z-ds-color-text-55);stroke-width:1;stroke-dasharray:3 3}
.z-data-chart__center{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;font-size:var(--z-ds-fontsize-12);color:var(--z-ds-color-text-55)}
.z-data-chart__center b{font-size:var(--z-ds-fontsize-20);line-height:var(--z-ds-lineheight-10);color:var(--z-ds-color-text-100)}
.z-data-chart__band{position:relative;display:flex;gap:var(--z-ds-space-xxxs);height:var(--z-ds-space-xl);margin-top:var(--z-ds-space-l)}
.z-data-chart__part{flex:0 1 var(--share);min-width:var(--z-ds-space-xxxs)}
.z-data-chart__mark{position:absolute;left:var(--at);top:calc(-1 * var(--z-ds-space-l));bottom:calc(-1 * var(--z-ds-space-xs));border-left:1px dashed var(--z-ds-color-text-100)}
.z-data-chart__marklabel{position:absolute;left:var(--at);top:calc(-1 * var(--z-ds-space-l));padding-left:var(--z-ds-space-xxs);font-size:var(--z-ds-fontsize-12);color:var(--z-ds-color-text-70);white-space:nowrap}
.z-data-chart__ends{display:flex;justify-content:space-between;font-size:var(--z-ds-fontsize-12);color:var(--z-ds-color-text-55)}
.z-data-chart__legend,.z-data-chart__list{margin:0;padding:0;list-style:none}
.z-data-chart__legend{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:0 var(--z-ds-space-l)}
.z-data-chart__item{display:flex;align-items:center;gap:var(--z-ds-space-xs);padding:var(--z-ds-space-xs) 0;border-top:1px solid var(--z-ds-color-border-70);font-size:var(--z-ds-fontsize-16)}
.z-data-chart__swatch{flex:none;width:var(--z-ds-space-s);height:var(--z-ds-space-s);border-radius:var(--z-ds-border-radius-2)}
.z-data-chart__value{margin-left:auto;font-weight:700}
.z-data-chart__rank{display:grid;grid-template-columns:1fr auto;gap:var(--z-ds-space-xxs) var(--z-ds-space-s);padding:var(--z-ds-space-s) 0;border-top:1px solid var(--z-ds-color-border-70);font-size:var(--z-ds-fontsize-16)}
.z-data-chart__rank .z-data-chart__value{text-align:right}
.z-data-chart__track{grid-column:1 / -1;height:var(--z-ds-space-xs);background:var(--z-ds-color-data-track);border-radius:var(--z-ds-border-radius-2)}
.z-data-chart__fill{display:block;height:100%;width:var(--share);background:var(--z-ds-color-data-bar);border-radius:var(--z-ds-border-radius-2)}
.z-data-chart__fill--marker{background:var(--z-ds-color-data-marker)}
.z-data-chart__source{margin:0;font-size:var(--z-ds-fontsize-12);color:var(--z-ds-color-text-55)}
@container (min-width: 600px){.z-data-chart__area--named{margin:var(--z-ds-space-xl) calc(var(--z-ds-space-56) * 2) 0}.z-data-chart__name{display:block}.z-data-chart__names{display:flex}}
@container (min-width: 480px){.z-data-chart__center{font-size:var(--z-ds-fontsize-14)}.z-data-chart__center b{font-size:var(--z-ds-fontsize-32)}}
</style>`;

/**
 * @typedef {object} ChartSpec
 * @property {string} type           hemicycle | stacked | ranked
 * @property {{ name: string, value: number, highlight?: boolean }[]} data
 * @property {string} [title]
 * @property {string} [note]         ein Satz unter dem Titel
 * @property {string} [source]       Quelle und Stand
 * @property {string} [unit]         etwa „Sitze“
 * @property {number} [majority]     Schwelle als Linie (Mehrheit); ohne: keine Linie
 * @property {string} [start]        Beschriftung links am Band („links im Plenum“)
 * @property {string} [end]          Beschriftung rechts am Band
 */

/**
 * Prüft und vereinheitlicht die Angaben.
 * @param {any} spec
 */
function normalize(spec) {
	if (!spec || typeof spec !== 'object')
		throw new ZdsError('ERR_NO_INPUT', 'chart braucht { type, data: [{ name, value }] }.');
	// Vorlage mit echten Zahlen: Angaben im Aufruf (type, title, highlight …) gehen vor
	if (spec.preset !== undefined) {
		const preset = /** @type {Record<string, any>} */ (CHART_PRESETS)[String(spec.preset)];
		if (!preset)
			throw new ZdsError(
				'ERR_INVALID_VALUE',
				`chart.preset „${spec.preset}“ gibt es nicht. Vorhanden: ${presetList()}.`
			);
		const highlight = new Set(Array.isArray(spec.highlight) ? spec.highlight.map(String) : []);
		const { preset: _, highlight: __, ...own } = spec;
		spec = {
			...preset,
			...own,
			data: (own.data ?? preset.data).map((/** @type {any} */ d) =>
				highlight.has(d.name) ? { ...d, highlight: true } : d
			)
		};
	}
	const type = String(spec.type ?? 'ranked');
	if (!CHART_TYPES.includes(type))
		throw new ZdsError(
			'ERR_INVALID_VALUE',
			`chart.type „${type}“ gibt es nicht. Möglich: ${CHART_TYPES.join(', ')}.`
		);
	const data = (Array.isArray(spec.data) ? spec.data : [])
		.filter(
			(/** @type {any} */ d) =>
				d && d.name !== undefined && Number.isFinite(+d.value) && +d.value >= 0
		)
		.map((/** @type {any} */ d) => ({
			name: String(d.name),
			value: +d.value,
			highlight: !!d.highlight
		}));
	if (!data.length)
		throw new ZdsError('ERR_NO_INPUT', 'chart.data ist leer: [{ name: "SPD", value: 120 }, …].');
	const total = data.reduce((s, d) => s + d.value, 0);
	if (type === 'hemicycle' && (total > 1500 || data.some((d) => !Number.isInteger(d.value))))
		throw new ZdsError(
			'ERR_INVALID_VALUE',
			'hemicycle braucht ganze Zahlen (Sitze), höchstens 1.500 zusammen.'
		);
	// Nachbarn sollen sich unterscheiden: abwechselnd dunkel und mittel, Hervorhebung als Marker
	// Sehr kleine Einträge (unter 1 %) bekommen den hellen Ton und zählen beim Wechseln nicht mit,
	// sonst stehen zwei gleiche Töne nur durch einen Punkt getrennt nebeneinander.
	let k = 0;
	const tones = data.map((d) =>
		d.highlight ? 'marker' : d.value / total < 0.01 ? 'track' : k++ % 2 ? 'label' : 'bar'
	);
	return { ...spec, type, data, total, tones, unit: spec.unit ? String(spec.unit) : '' };
}

/**
 * Halbkreis: Reihen von innen nach außen, Sitze je Reihe nach ihrer Länge, alle Sitze nach Winkel
 * sortiert und der Reihe nach vergeben. So entstehen Keile wie im Plenum. Je Reihe und Fraktion
 * ein Bogen mit gepunktetem Strich (stroke-dasharray 0 + Abstand): wenige Pfade statt eines
 * Kreises je Sitz.
 * @param {ReturnType<typeof normalize>} c
 */
function hemicycle(c) {
	const N = c.total;
	const W = 640;
	const R1 = 300;
	const rows = Math.max(3, Math.min(14, Math.round(Math.sqrt(N / 3.3))));
	const R0 = R1 * (rows > 4 ? 0.38 : 0.55);
	const radii = Array.from(
		{ length: rows },
		(_, i) => R0 + ((R1 - R0) * i) / Math.max(1, rows - 1)
	);
	const sumR = radii.reduce((s, r) => s + r, 0);
	const counts = radii.map((r) => Math.max(1, Math.round((N * r) / sumR)));
	counts[rows - 1] += N - counts.reduce((s, n) => s + n, 0);
	/** @type {{ a: number, row: number, k: number }[]} */
	const seats = [];
	radii.forEach((r, row) => {
		const n = counts[row];
		for (let k = 0; k < n; k++) seats.push({ a: n > 1 ? k / (n - 1) : 0.5, row, k });
	});
	seats.sort((x, y) => x.a - y.a || y.row - x.row);
	const owner = c.data.flatMap((d, i) => Array(d.value).fill(i));
	/** @type {Map<string, number[]>} */
	const groups = new Map();
	seats.forEach((s, i) => {
		const key = `${s.row}:${owner[i]}`;
		groups.set(key, [...(groups.get(key) ?? []), s.k]);
	});
	const step = (R1 - R0) / Math.max(1, rows - 1);
	const minGap = Math.min(
		...radii.map((r, i) => (counts[i] > 1 ? (Math.PI * r) / (counts[i] - 1) : 99))
	);
	const dot = r1(Math.min(step, minGap) * 0.82);
	const cx = W / 2;
	const cy = R1 + dot;
	const pt = (/** @type {number} */ r, /** @type {number} */ a) => {
		const t = Math.PI * (1 - a);
		return [r1(cx + r * Math.cos(t)), r1(cy - r * Math.sin(t))];
	};
	/** @type {string[][]} */
	const byOwner = c.data.map(() => []);
	const out = [];
	for (const [key, ks] of groups) {
		const [row, who] = key.split(':').map(Number);
		const r = radii[row];
		const n = counts[row];
		ks.sort((a, b) => a - b);
		// zusammenhängende Läufe
		/** @type {number[][]} */
		const runs = [];
		for (const k of ks) {
			const last = runs.at(-1);
			if (last && k === last.at(-1) + 1) last.push(k);
			else runs.push([k]);
		}
		const tone = c.tones[who];
		for (const run of runs) {
			const a0 = n > 1 ? run[0] / (n - 1) : 0.5;
			const a1 = n > 1 ? run.at(-1) / (n - 1) : 0.5;
			const [x1, y1] = pt(r, a0);
			const [x2, y2] = pt(r, a1);
			const gap = n > 1 ? r1((Math.PI * r) / (n - 1)) : 1;
			byOwner[who].push(
				run.length === 1
					? `<circle class="z-data-chart__part--${tone}" cx="${x1}" cy="${y1}" r="${r1(dot / 2)}"/>`
					: `<path class="z-data-chart__row z-data-chart__row--${tone}" d="M${x1} ${y1}A${r1(r)} ${r1(r)} 0 0 1 ${x2} ${y2}" stroke-width="${dot}" stroke-dasharray="0 ${gap}"/>`
			);
		}
	}
	byOwner.forEach(
		(parts, i) =>
			parts.length && out.push(`<g class="z-data-chart__group" data-i="${i}">${parts.join('')}</g>`)
	);
	if (c.majority && c.majority > 0 && c.majority < N) {
		// Grenze zwischen Sitz majority und majority+1: dort, wo die Mehrheit erreicht ist
		const a = (seats[c.majority - 1].a + seats[c.majority].a) / 2;
		const [xa, ya] = pt(R0 - dot, a);
		const [xb, yb] = pt(R1 + dot * 1.4, a);
		out.push(`<line class="z-data-chart__line" x1="${xa}" y1="${ya}" x2="${xb}" y2="${yb}"/>`);
	}
	const H = Math.ceil(cy + dot);
	// Namen außen am Bogen, in der Mitte des eigenen Keils; links rechtsbündig, rechts linksbündig
	let from = 0;
	const names = c.data
		.map((d, i) => {
			const mine = seats.slice(from, (from += d.value));
			if (!mine.length) return '';
			const a = mine.reduce((sum, seat) => sum + seat.a, 0) / mine.length;
			const [x, y] = pt(R1 + dot / 2 + 12, a);
			const side = a < 0.42 ? 'start' : a > 0.58 ? 'end' : 'mid';
			return `<span class="z-data-chart__name z-data-chart__name--${side}" data-i="${i}" style="left:${r1((x / W) * 100)}%;top:${r1((y / H) * 100)}%">${esc(d.name)} <b>${de(d.value)}</b></span>`;
		})
		.join('');
	const label = `Halbkreis, ${de(N)} ${c.unit || 'Sitze'}, von links: ${c.data.map((d) => `${d.name} ${de(d.value)}`).join(', ')}.${c.majority ? ` Mehrheit ab ${de(c.majority)}.` : ''}`;
	return `<div class="z-data-chart__plot"><div class="z-data-chart__area z-data-chart__area--named"><svg class="z-data-chart__graphic" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${out.join('')}</svg><div class="z-data-chart__center" aria-hidden="true"><b>${de(N)}</b>${esc(c.unit || 'Sitze')}</div><div aria-hidden="true">${names}</div></div></div>${legend(c)}`;
}

/** @param {ReturnType<typeof normalize>} c */
function legend(c) {
	return `<ul class="z-data-chart__legend">${c.data
		.map(
			(d, i) =>
				`<li class="z-data-chart__item" data-i="${i}" tabindex="0"><i class="z-data-chart__swatch z-data-chart__swatch--${c.tones[i]}" aria-hidden="true"></i><span>${esc(d.name)}</span><span class="z-data-chart__value">${de(d.value)}</span></li>`
		)
		.join('')}</ul>`;
}

/** @param {ReturnType<typeof normalize>} c */
function stacked(c) {
	const pct = (/** @type {number} */ v) => `${r1((v / c.total) * 1000) / 10}%`;
	const parts = c.data
		.map(
			(d, i) =>
				`<span class="z-data-chart__part z-data-chart__part--${c.tones[i]}" data-i="${i}" style="--share: ${pct(d.value)}"></span>`
		)
		.join('');
	const mark =
		c.majority && c.majority < c.total
			? `<span class="z-data-chart__mark" style="--at: ${pct(c.majority)}"></span><span class="z-data-chart__marklabel" style="--at: ${pct(c.majority)}">Mehrheit ${de(c.majority)}</span>`
			: '';
	const label = `Band, von links: ${c.data.map((d) => `${d.name} ${de(d.value)}`).join(', ')}${c.unit ? ` ${c.unit}` : ''}.`;
	const ends =
		c.start || c.end
			? `<div class="z-data-chart__ends"><span>${esc(c.start ?? '')}</span><span>${esc(c.end ?? '')}</span></div>`
			: '';
	// Namen unter dem Band, je Teil in seiner Breite; schmale Teile (unter 7 %) nennt nur die Legende
	const names = c.data
		.map(
			(d, i) =>
				`<span data-i="${i}" style="--share: ${pct(d.value)}">${d.value / c.total < 0.07 ? '' : `${esc(d.name)} <b>${de(d.value)}</b>`}</span>`
		)
		.join('');
	return `<div class="z-data-chart__plot"><div class="z-data-chart__band" role="img" aria-label="${esc(label)}">${parts}${mark}</div><div class="z-data-chart__names" aria-hidden="true">${names}</div></div>${ends}${legend(c)}`;
}

/** @param {ReturnType<typeof normalize>} c */
function ranked(c) {
	const max = Math.max(...c.data.map((d) => d.value)) || 1;
	const rows = [...c.data]
		.map((d, i) => ({ ...d, i }))
		.sort((a, b) => b.value - a.value)
		.map(
			(d) =>
				`<li class="z-data-chart__rank"><span>${esc(d.name)}</span><span class="z-data-chart__value">${de(d.value)}</span><span class="z-data-chart__track"><span class="z-data-chart__fill${d.highlight ? ' z-data-chart__fill--marker' : ''}" style="--share: ${r1((d.value / max) * 1000) / 10}%"></span></span></li>`
		)
		.join('');
	return `<ol class="z-data-chart__list">${rows}</ol>`;
}

/**
 * Markup einer Datengrafik (Entwurf data-chart, mit eigenem CSS nur aus Tokens).
 * @param {ChartSpec} spec
 */
export function chartMarkup(spec) {
	const c = normalize(spec);
	const body =
		c.type === 'hemicycle' ? hemicycle(c) : c.type === 'stacked' ? stacked(c) : ranked(c);
	const id = `zc-${Math.abs([...JSON.stringify(c.data)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7)).toString(36)}-${c.type}`;
	const title = c.title ? `<h2 class="z-data-chart__title" id="${id}">${esc(c.title)}</h2>` : '';
	const note = c.note
		? `<p class="z-data-chart__meta">${esc(c.note)}</p>`
		: c.majority
			? `<p class="z-data-chart__meta">${de(c.total)} ${esc(c.unit || 'insgesamt')}, Mehrheit ab ${de(c.majority)}.</p>`
			: '';
	const source = c.source
		? `<figcaption class="z-data-chart__source">${esc(c.source)}</figcaption>`
		: '';
	const others = (/** @type {number} */ i, /** @type {string} */ state) =>
		`.z-data-chart:has([data-i="${i}"]:${state}) [data-i]:not([data-i="${i}"])`;
	const n = c.type === 'ranked' ? [] : c.data.map((_, i) => i);
	// Zeiger nur, wo es einen gibt (sonst bleibt die Hervorhebung nach dem Tippen stehen); Fokus für Tippen und Tastatur
	const focus = n.length
		? `<style>${n.map((i) => others(i, 'focus')).join(',')}{opacity:.28}@media (hover: hover){${n.map((i) => others(i, 'hover')).join(',')}{opacity:.28}}</style>`
		: '';
	return `${CSS}${focus}<figure class="z-data-chart z-data-chart--${c.type}" data-zds-draft="data-chart"${title ? ` aria-labelledby="${id}"` : ''}>\n${title}\n${note}\n${body}\n${source}\n</figure>`;
}
