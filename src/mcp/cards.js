// @ts-check
/**
 * Weitere Auskunftskarten der Vorschau, im selben Look wie die Antwortkarte (answer.js):
 * identify (Was ist das?), review (Passt mein Entwurf zum System?), texts (Texte prüfen) und
 * gaps (Was wird gefragt und fehlt?). Das Sehen und Formulieren macht das Modell im Chat; hier wird
 * gegen das System abgeglichen (Bausteine, Token-Stufen, Lückenliste) und die Karte gebaut.
 */
import { ZdsError } from '../core/errors.js';
import { gapSummary } from '../core/gap.js';
import { COMPONENTS } from '../core/registry.js';
import { render } from '../core/render.js';
import { suggest } from '../core/search.js';
import { tokens } from '../core/tokens.js';
import { ANSWER_CSS, answerMarkup } from './answer.js';

const esc = (/** @type {unknown} */ s) =>
	String(s ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
const firstSentence = (/** @type {string} */ s) =>
	String(s ?? '')
		.replace(/`([^`]+)`/g, '$1')
		.split(/(?<=[.!?])\s/)[0]
		.trim();

const CARD_CSS = `
.zds-ans__list:has(>.zds-ans__row,>.zds-ans__cols){gap:0;border-radius:16px;background:var(--a-soft)}
.zds-ans__row{display:flex;align-items:baseline;gap:16px;padding:16px 20px}
.zds-ans__row+.zds-ans__row{box-shadow:inset 0 1px 0 var(--a-edge)}
.zds-ans__mark{flex:none;display:grid;place-items:center;align-self:center;width:20px;height:20px;border-radius:50%;background:var(--a-btn);color:var(--a-muted);font-style:normal;font-size:11.5px;font-weight:600}
.zds-ans__mark--ok{color:light-dark(#1b6a41,#86d6a7)}
.zds-ans__mark--off{color:light-dark(#a3620a,#e7b25a)}
.zds-ans__count{flex:none;margin-left:auto;color:var(--a-muted);font-variant-numeric:tabular-nums}
.zds-ans__cols{display:grid;grid-template-columns:var(--cols,1fr 1.4fr 1.6fr);gap:4px 20px;padding:16px 20px}
.zds-ans__cols+.zds-ans__cols{box-shadow:inset 0 1px 0 var(--a-edge)}
.zds-ans__cols--head{padding-top:12px;padding-bottom:12px;font-size:12.5px;color:var(--a-muted)}
.zds-ans__cols>span{min-width:0;overflow-wrap:anywhere}
.zds-ans__old{color:var(--a-muted)}
.zds-ans__cols small{display:block;margin-top:2px;font-size:12.5px;color:var(--a-muted)}
.zds-ans__row--option{align-items:flex-start}
.zds-ans__row--option .zds-ans__mark{align-self:flex-start;margin-top:1px}
.zds-ans__txt{display:flex;flex-direction:column;gap:2px;min-width:0}
.zds-ans__cost{flex:none;margin-left:auto;padding:2px 8px;border-radius:6px;background:var(--a-btn);color:var(--a-muted);font-size:12.5px;white-space:nowrap}
@media (max-width:560px){.zds-ans__row--option{flex-wrap:wrap}.zds-ans__cost{margin-left:36px}}
.zds-ans__lead{margin:0 0 12px!important;padding:0 4px;color:var(--a-muted)}
@media (max-width:560px){.zds-ans__cols{grid-template-columns:1fr;gap:2px}.zds-ans__cols--head{display:none}.zds-ans__cols--head+.zds-ans__cols{box-shadow:none}}`;

const shell = (/** @type {string} */ body) =>
	`<style>${ANSWER_CSS}${CARD_CSS}</style><section class="zds-ans" data-zds-answer>\n${body}\n</section>`;
const ask = (/** @type {string} */ label, /** @type {string} */ text, primary = false) =>
	`<button type="button" class="zds-ans__btn${primary ? ' zds-ans__btn--pri' : ''}" data-zds-ask="${esc(text)}">${esc(label)}</button>`;
const foot = (/** @type {string} */ text, /** @type {string[]} */ buttons) =>
	`<div class="zds-ans__gap"><p>${esc(text)}</p><div class="zds-ans__act">${buttons.join('')}</div></div>`;
const result = (
	/** @type {string} */ title,
	/** @type {string} */ text,
	/** @type {string} */ html,
	extra = {}
) => ({
	text,
	data: { title, html, findings: [], ok: true, answer: { verdict: 'karte', ...extra } }
});

/**
 * Was ist das? Das Modell hat auf einem Bild einen Baustein erkannt und nennt ihn; die Karte zeigt ihn
 * in dieser Ausführung, mit Stand, Zweck und Figma.
 * @param {{ slug?: string, variant?: string, title?: string }} spec
 */
export function identifyCard(spec) {
	const slug = String(spec?.slug ?? '');
	const def = /** @type {any} */ (COMPONENTS.get(slug)?.def);
	if (!def)
		throw new ZdsError(
			'ERR_INVALID_VALUE',
			`identify.slug „${slug}“ gibt es nicht.`,
			suggest(slug, { limit: 3 }).candidates.map((c) => c.slug)
		);
	const variant = String(spec.variant ?? '').trim();
	// Eigenschaft, die diese Ausführung als Wert kennt (variant: poster → { variant: 'poster' })
	/** @type {Record<string, string>} */
	let values = {};
	if (variant)
		for (const [prop, p] of Object.entries(def.properties ?? def.props ?? {})) {
			// options: { poster: { label: 'Poster', … } } oder eine Liste von Werten
			const options = /** @type {any} */ (p)?.options ?? [];
			const keys = Array.isArray(options)
				? options.map((/** @type {any} */ o) => [String(o?.value ?? o), String(o?.label ?? '')])
				: Object.entries(options).map(([k, o]) => [k, String(/** @type {any} */ (o)?.label ?? '')]);
			const hit = keys.find(([k, label]) =>
				[k, label].some((x) => x.toLowerCase() === variant.toLowerCase())
			);
			if (hit) {
				values = { [prop]: hit[0] };
				break;
			}
		}
	const known = !variant || Object.keys(values).length > 0;
	const headline = `Das ist ${def.name}${variant && known ? ` in der Ausführung „${variant}“` : ''}.`;
	const answer = /** @type {any} */ ({
		question: def.name,
		verdict: 'ja',
		headline,
		followups: [],
		items: [
			{
				slug,
				name: def.name,
				status: def.status,
				role: 'fit',
				kind: variant && known ? 'variant' : 'component',
				values,
				what: variant && known ? `Ausführung ${variant}` : firstSentence(def.summary),
				whenNot: '',
				figma: def.figma?.url ?? '',
				html: ''
			}
		]
	});
	// Beispielbild über denselben Weg wie die Antwortkarte
	try {
		answer.items[0].html = renderSample(slug, values);
	} catch {}
	return result(
		spec.title ?? 'Antwort',
		[
			`Karte gezeigt: ${headline}`,
			variant && !known
				? `Die Ausführung „${variant}“ kennt ${def.name} nicht; gezeigt ist die Grundform.`
				: '',
			`Zweck: ${firstSentence(def.summary)}`,
			'Der Person in einem Satz sagen, was es ist; die Karte zeigt Bild, Stand und Links.'
		]
			.filter(Boolean)
			.join('\n'),
		answerMarkup(answer)
	);
}
const renderSample = (/** @type {string} */ slug, /** @type {any} */ values) =>
	render(slug, values);

/** Token-Stufen in px je Art, aus den Tokens des Pakets. */
function steps() {
	const all = /** @type {any[]} */ (tokens({}));
	const px = (/** @type {string} */ v) =>
		/rem$/.test(v) ? parseFloat(v) * 16 : /px$/.test(v) ? parseFloat(v) : NaN;
	const of = (/** @type {RegExp} */ re) =>
		all
			.filter((t) => re.test(t.name))
			.map((t) => ({ name: t.name, px: px(String(t.light)) }))
			.filter((t) => Number.isFinite(t.px))
			.sort((a, b) => a.px - b.px);
	const hex = (/** @type {string} */ c) => String(c).trim().toLowerCase();
	return {
		space: of(/^--z-ds-space-\d+$/),
		fontsize: of(/^--z-ds-fontsize-\d+$/),
		radius: of(/^--z-ds-border-radius-/),
		colors: new Map(
			all
				.filter((t) => /^--z-ds-color-/.test(t.name) && /^#/.test(String(t.light)))
				.map((t) => [hex(t.light), t.name])
		)
	};
}
const KIND_WORD = /** @type {Record<string, string>} */ ({
	space: 'Abstand',
	fontsize: 'Schriftgröße',
	radius: 'Rundung',
	color: 'Farbe'
});

/**
 * Passt mein Entwurf zum System? Das Modell nennt, was es im Bild oder Figma-Frame sieht: Teile
 * (Namen) und gemessene Werte. Hier wird zugeordnet: aus dem System, weicht ab, fehlt.
 * @param {{ parts?: string[], values?: { kind: string, value: string | number, where?: string }[], title?: string }} spec
 */
export function reviewCard(spec) {
	const parts = (Array.isArray(spec?.parts) ? spec.parts : []).map(String).filter(Boolean);
	const values = Array.isArray(spec?.values) ? spec.values : [];
	if (!parts.length && !values.length)
		throw new ZdsError(
			'ERR_NO_INPUT',
			'review braucht parts (Namen der Teile im Entwurf) und/oder values ([{ kind: "space", value: 13 }]).'
		);
	/** @type {{ name: string, hit: string }[]} */
	const known = [];
	/** @type {string[]} */
	const missing = [];
	for (const name of parts) {
		// Erst der genaue Name (Header ist Header, nicht Article Header), dann die Suche
		const exact = [...COMPONENTS.values()].find((x) =>
			[x.def.slug, x.def.name].some((n) => String(n).toLowerCase() === name.toLowerCase())
		);
		if (exact) {
			known.push({ name, hit: /** @type {any} */ (exact.def).name });
			continue;
		}
		const c = suggest(name, { limit: 1 }).candidates.find(
			(x) => x.kind === 'component' && x.confidence !== 'niedrig'
		);
		const def = c && /** @type {any} */ (COMPONENTS.get(c.slug)?.def);
		if (def) known.push({ name, hit: def.name });
		else missing.push(name);
	}
	const scale = steps();
	/** @type {{ label: string, fix: string }[]} */
	const off = [];
	let onScale = 0;
	for (const v of values) {
		const kind = String(v?.kind ?? '');
		const where = v?.where ? ` (${v.where})` : '';
		if (kind === 'color') {
			const c = String(v.value).trim().toLowerCase();
			if (scale.colors.has(c)) onScale++;
			else
				off.push({
					label: `Farbe ${c}${where} ist kein Token`,
					fix: 'eine Farbrolle aus den Tokens nehmen'
				});
			continue;
		}
		const list = /** @type {any} */ (scale)[kind];
		const n = parseFloat(String(v?.value));
		if (!Array.isArray(list) || !Number.isFinite(n)) continue;
		if (list.some((/** @type {any} */ t) => Math.abs(t.px - n) < 0.26)) {
			onScale++;
			continue;
		}
		const below = list.filter((/** @type {any} */ t) => t.px < n).at(-1);
		const above = list.find((/** @type {any} */ t) => t.px > n);
		const near = [below, above].filter(Boolean).map((t) => Math.round(t.px * 10) / 10);
		off.push({
			label: `${KIND_WORD[kind] ?? kind} ${n} px${where} weicht ab`,
			fix: near.length ? `nächste Stufe ${near.join(' oder ')}` : 'keine Stufe in der Nähe'
		});
	}
	const row = (
		/** @type {string} */ mark,
		/** @type {string} */ cls,
		/** @type {string} */ title,
		/** @type {string} */ meta,
		/** @type {number} */ n
	) =>
		`<div class="zds-ans__row"><i class="zds-ans__mark ${cls}">${mark}</i><div class="zds-ans__txt"><b>${esc(title)}</b>${meta ? `<span class="zds-ans__meta">${esc(meta)}</span>` : ''}</div><span class="zds-ans__count">${n}</span></div>`;
	const rows = [
		known.length || onScale
			? row(
					'✓',
					'zds-ans__mark--ok',
					'Aus dem System',
					[
						known
							.map((k) =>
								k.name.toLowerCase() === k.hit.toLowerCase() ? k.hit : `${k.name} → ${k.hit}`
							)
							.join(', '),
						onScale ? `${onScale} ${onScale === 1 ? 'Wert' : 'Werte'} auf den Tokens` : ''
					]
						.filter(Boolean)
						.join(' / '),
					known.length + onScale
				)
			: '',
		...off.map((o) => row('!', 'zds-ans__mark--off', o.label, o.fix, 1)),
		...missing.map((m) => row('?', '', `${m} fehlt im System`, 'kein Baustein dafür gefunden', 1))
	].filter(Boolean);
	const verdict =
		!off.length && !missing.length
			? 'Passt.'
			: `${off.length ? `${off.length} ${off.length === 1 ? 'Stelle weicht' : 'Stellen weichen'} ab` : ''}${off.length && missing.length ? ', ' : ''}${missing.length ? `${missing.length} ${missing.length === 1 ? 'Teil fehlt' : 'Teile fehlen'} im System` : ''}.`;
	const buttons = [
		off.length
			? ask(
					'Abweichungen beheben',
					`Behebe die Abweichungen im Entwurf: ${off.map((o) => `${o.label} → ${o.fix}`).join('; ')}`,
					true
				)
			: '',
		missing.length ? ask('Lücke melden', `Melde die Lücke: ${missing.join(', ')}`) : ''
	].filter(Boolean);
	return result(
		spec.title ?? 'Abgleich',
		[
			`Karte gezeigt: ${verdict}`,
			known.length ? `Aus dem System: ${known.map((k) => k.hit).join(', ')}.` : '',
			...off.map((o) => `Weicht ab: ${o.label}, ${o.fix}.`),
			missing.length ? `Fehlt: ${missing.join(', ')}.` : '',
			'Abgeglichen ist nur, was im Aufruf stand (Teile und Werte, die du im Bild erkannt hast). Der Person in ein, zwei Sätzen das Ergebnis sagen.'
		]
			.filter(Boolean)
			.join('\n'),
		shell(
			`<div class="zds-ans__list">${rows.join('\n')}</div>${buttons.length ? foot('Abgeglichen ist, was im Bild zu erkennen war.', buttons) : ''}`
		)
	);
}

/** Häufige Schwächen in Oberflächentexten; ergänzt die Begründung, wenn das Modell keine nennt. */
const TEXT_SMELLS = /** @type {[RegExp, string][]} */ ([
	[
		/^\s*(hier|klick(en)?( sie)?( hier)?|hier klicken|mehr|weiter|ok|link)\s*[.!]?\s*$/i,
		'sagt nicht, was passiert'
	],
	[/!/, 'Ausrufezeichen wirkt wie ein Vorwurf'],
	[/\b[A-ZÄÖÜ]{4,}\b/, 'Versalien sind schwer lesbar'],
	[/ungültig|fehlgeschlagen|fehler(haft)?\b/i, 'nennt das Problem, aber nicht den nächsten Schritt']
]);

/**
 * Texte prüfen: Das Modell liest Beschriftungen gegen die Wording-Regeln der Bausteine (zds_component)
 * und schlägt bessere vor; die Karte stellt jetzt und besser nebeneinander.
 * @param {{ where?: string, now?: string, better?: string, why?: string }[]} list
 * @param {{ title?: string }} [opts]
 */
export function textsCard(list, { title } = {}) {
	const rows = (Array.isArray(list) ? list : [])
		.filter((t) => t && t.now && t.better)
		.map((t) => ({
			where: String(t.where ?? ''),
			now: String(t.now),
			better: String(t.better),
			why: String(t.why ?? TEXT_SMELLS.find(([re]) => re.test(String(t.now)))?.[1] ?? '')
		}));
	if (!rows.length)
		throw new ZdsError(
			'ERR_NO_INPUT',
			'texts braucht [{ where, now, better, why }], mindestens now und better.'
		);
	const html = shell(
		`<div class="zds-ans__list"><div class="zds-ans__cols zds-ans__cols--head"><span>Stelle</span><span>Jetzt</span><span>Besser</span></div>${rows
			.map(
				(r) =>
					`<div class="zds-ans__cols"><span>${esc(r.where)}</span><span class="zds-ans__old">${esc(r.now)}</span><span><b>${esc(r.better)}</b>${r.why ? `<small>${esc(r.why)}</small>` : ''}</span></div>`
			)
			.join(
				'\n'
			)}</div>${foot(`${rows.length} ${rows.length === 1 ? 'Stelle' : 'Stellen'} würde ich ändern.`, [ask('Alle übernehmen', `Übernimm diese Texte: ${rows.map((r) => `${r.where ? `${r.where}: ` : ''}„${r.now}“ → „${r.better}“`).join('; ')}`, true)])}`
	);
	return result(
		title ?? 'Texte',
		`Karte gezeigt: ${rows.length} Textvorschläge (Stelle, jetzt, besser). Der Person in einem Satz sagen, wie viele Stellen es sind; die Karte zeigt sie.`,
		html
	);
}

/**
 * Mehrere Wege zur Wahl, etwa „Was wird aus den 6 px?“: je Weg Titel, ein Satz und der Aufwand; jeder
 * Weg lässt sich per Knopf an Claude zurückgeben. Belege (was im System steht) gehören in lead.
 * @param {any[]} list  [{ title, text, cost }]
 * @param {{ title?: string, lead?: string, note?: string }} [opts]
 */
export function optionsCard(list, { title, lead, note } = {}) {
	const rows = (Array.isArray(list) ? list : [])
		.filter((o) => o && o.title)
		.map((o) => ({
			title: String(o.title),
			text: String(o.text ?? ''),
			cost: String(o.cost ?? '')
		}));
	if (rows.length < 2)
		throw new ZdsError(
			'ERR_NO_INPUT',
			'options braucht mindestens zwei Wege: [{ title, text, cost }].'
		);
	const html = shell(
		`${lead ? `<p class="zds-ans__lead">${esc(lead)}</p>` : ''}<div class="zds-ans__list">${rows
			.map(
				(r, i) =>
					`<div class="zds-ans__row zds-ans__row--option"><i class="zds-ans__mark">${i + 1}</i><div class="zds-ans__txt"><b>${esc(r.title)}</b>${r.text ? `<span class="zds-ans__meta">${esc(r.text)}</span>` : ''}</div>${r.cost ? `<span class="zds-ans__cost">${esc(r.cost)}</span>` : ''}</div>`
			)
			.join('\n')}</div>${foot(
			note || 'Entscheiden muss das Team.',
			rows.map((r, i) =>
				ask(`Weg ${i + 1}`, `Wir nehmen Weg ${i + 1}: ${r.title}. Was heißt das konkret?`)
			)
		)}`
	);
	return result(
		title ?? 'Wege',
		`Karte gezeigt: ${rows.length} Wege mit Aufwand. Der Person nur sagen, was belegt ist und wer entscheidet; die Wege stehen in der Karte.`,
		html
	);
}

/**
 * Was wird gefragt und fehlt? Die Lückenliste gezählt, häufigste zuerst, mit dem nächsten Baustein.
 * @param {string} markdown  Inhalt von zds-luecken.md
 * @param {{ title?: string }} [opts]
 */
export function gapsCard(markdown, { title } = {}) {
	const list = gapSummary(markdown).slice(0, 12);
	if (!list.length)
		return {
			text: 'Keine Karte gezeigt: Die Lückenliste (zds-luecken.md im Arbeitsordner) ist leer oder fehlt. Der Person sagen, dass noch keine Lücken gesammelt sind; gemeldet wird mit zds_gap.',
			data: {
				title: title ?? 'Lücken',
				html: '',
				findings: [],
				ok: true,
				answer: { verdict: 'nein', textOnly: true }
			}
		};
	const near = (/** @type {string} */ element) => {
		const c = suggest(element, { limit: 1 }).candidates.find((x) => x.kind === 'component');
		return /** @type {any} */ (c && COMPONENTS.get(c.slug)?.def)?.name ?? 'kein Baustein';
	};
	const rows = list.map((g) => ({ ...g, near: near(g.element) }));
	const html = shell(
		`<div class="zds-ans__list" style="--cols:1.6fr .5fr 1.2fr"><div class="zds-ans__cols zds-ans__cols--head"><span>Gefragt</span><span>Mal</span><span>Am nächsten</span></div>${rows
			.map(
				(r) =>
					`<div class="zds-ans__cols"><span><b>${esc(r.element)}</b><small>${esc(r.category)}</small></span><span>${r.count}</span><span class="zds-ans__old">${esc(r.near)}</span></div>`
			)
			.join(
				'\n'
			)}</div>${foot('Gezählt aus der Lückenliste in diesem Arbeitsordner.', [ask('Als Liste', 'Gib mir die Lücken als Liste zum Kopieren, häufigste zuerst.')])}`
	);
	return result(
		title ?? 'Lücken',
		[
			`Karte gezeigt: ${rows.length} Lücken, häufigste zuerst.`,
			...rows.map((r) => `– ${r.element}: ${r.count}× (${r.category}), am nächsten: ${r.near}`),
			'Quelle ist nur die Liste in diesem Arbeitsordner, keine gemeinsame Sammlung.'
		].join('\n'),
		html
	);
}
