// @ts-check
/**
 * Live-Vorschau als MCP App (Prototyp, Erweiterung io.modelcontextprotocol/ui, Stand 2026-01-26).
 *
 * Zwei Werkzeuge und eine Oberfläche:
 * - zds_preview (für den Agenten): Bauplan, Komponente oder Entwurf bauen, prüfen, im Chat zeigen.
 *   Mit variants mehrere Fassungen (etwa aus zds_imagine) zum Durchklicken; „Diese nehmen“ schickt
 *   die Wahl als Nachricht in den Chat (ui/message).
 * - ui://zds/preview.html: die Oberfläche mit ZDS-CSS und Hausschriften, alles eingebettet, damit die
 *   Sandbox des Hosts keine fremden Herkünfte freigeben muss.
 *
 * Die Oberfläche baut die Seite in der Reihenfolge aus „Seiten bauen“ auf: Rahmen, Aufbau,
 * Abstände, Inhalte (wie die Aufbau-Animation der Component Factory).
 */
import { readFileSync, statSync } from 'node:fs';
import * as api from '../core/api.js';
import { COMPONENTS, PACKAGE } from '../core/registry.js';

import { prototypeNote, prototypeOnly } from './prototype-only.js';
import { chartMarkup, CHART_TYPES } from '../core/chart.js';

export const UI_URI = 'ui://zds/preview.html';
export const UI_MIME = 'text/html;profile=mcp-app';

const dist = (/** @type {string} */ file) => new URL(`../../dist/${file}`, import.meta.url);
const read = (/** @type {string} */ file) => readFileSync(dist(file), 'utf8');

const INPUT = {
	type: 'object',
	properties: {
		template: {
			type: 'string',
			description:
				'Am schnellsten für eine Seite: Name der Vorlage (zds_template), dazu fill. Den Bauplan nicht abschreiben.'
		},
		fill: {
			type: 'object',
			description:
				'Mit template oder plan: Platzhalter → Text, z. B. {"[Titel]": "Der rote Punkt", "[Anriss]": ["erster", "zweiter"]}. Eine Liste füllt die Stellen der Reihe nach; Zahlen bleiben Zahlen.'
		},
		plan: {
			type: 'array',
			description:
				'Nur wenn sich der Aufbau ändert: Bauplan aus zds_template (plan true), geändert. Sonst template und fill.'
		},
		chart: {
			type: 'object',
			description:
				'Für Datengrafiken (Sitzverteilung, Anteile, Rangliste, Ergebnis) statt eigenem Markup: { type: "hemicycle" | "stacked" | "ranked", title, note, source, unit, majority, start, end, data: [{ name, value, highlight }] }. Der Server baut Geometrie und Markup aus Tokens; nur die Daten schreiben. Für Fassungen je eine chart in variants.',
			properties: {
				type: { type: 'string', enum: CHART_TYPES },
				data: { type: 'array', items: { type: 'object' } }
			}
		},
		css: {
			type: 'string',
			description:
				'Mit variants aus html: CSS, das alle Fassungen teilen, nur einmal schreiben (ohne <style>). Wird jeder Fassung vorangestellt.'
		},
		slug: { type: 'string', description: 'Statt plan: eine Komponente, z. B. button' },
		values: { type: 'object', description: 'Eigenschaften der Komponente, wie bei zds_render' },
		children: {
			description: 'Inhalt für Behälter, wie bei zds_render',
			anyOf: [{ type: 'array' }, { type: 'object' }]
		},
		html: {
			type: 'string',
			description:
				'Statt plan oder slug: fertiges Markup, etwa ein Entwurf aus zds_imagine (mit data-zds-draft)'
		},
		variants: {
			type: 'array',
			description:
				'Mehrere Fassungen zum Durchklicken, je { name, note, template + fill | plan | slug | html }. Für Entwürfe aus zds_imagine: drei bis fünf deutlich verschiedene Ansätze, nicht Farbvarianten. Die Person wählt im Bild, ihre Wahl kommt als Nachricht zurück.',
			items: {
				type: 'object',
				properties: {
					name: { type: 'string', description: 'Kurzer Name, z. B. „Band“' },
					note: { type: 'string', description: 'Ein Satz: was diese Fassung anders macht' },
					template: { type: 'string' },
					fill: { type: 'object' },
					chart: { type: 'object' },
					plan: { type: 'array' },
					slug: { type: 'string' },
					values: { type: 'object' },
					children: { anyOf: [{ type: 'array' }, { type: 'object' }] },
					html: { type: 'string' }
				}
			}
		},
		states: {
			type: 'boolean',
			description:
				'Mit slug: alle Varianten und Zustände der Komponente als Matrix (Ruhe, Hover, Fokus, Disabled …), umschaltbar hell und dunkel. Nimm das, wenn die Person nach Zuständen oder Varianten fragt, nicht variants.'
		},
		figma: {
			description:
				'Abgleich mit Figma in der Vorschau. Mit slug: true nimmt die Figma-Momentaufnahme des Bausteins (Varianten, Zustände, Werte). Für andere Frames ein Objekt { name, node, url, targets: [{ selector, label, values: { padding: [oben, rechts, unten, links], gap, radius, fontSize, fontWeight, height, background, color }, tokens: { background: "background-10", … } }] } mit Werten aus dem Figma-MCP (get_design_context, get_variable_defs). Die Vorschau misst die Seite und zeigt die Abweichungen; die Person entscheidet je Wert, ob Figma oder Code gilt.',
			anyOf: [{ type: 'boolean' }, { type: 'object' }]
		},
		title: { type: 'string', description: 'Kurzer Titel über der Vorschau' }
	},
	required: []
};

/**
 * Bauplan so weit bauen, wie er gültig ist. Halbfertige Einträge (beim Mitschreiben) fallen weg,
 * statt die ganze Vorschau scheitern zu lassen.
 * @param {any[]} plan
 * @returns {any[]}
 */
export function tolerantPlan(plan) {
	/** @param {any} children */
	const cleanChildren = (children) => {
		if (Array.isArray(children)) return tolerantPlan(children);
		if (children && typeof children === 'object')
			return Object.fromEntries(
				Object.entries(children).map(([slot, list]) => [
					slot,
					Array.isArray(list) ? tolerantPlan(list) : []
				])
			);
		return undefined;
	};
	/** @type {any[]} */
	const out = [];
	for (const item of Array.isArray(plan) ? plan : []) {
		if (typeof item === 'string') {
			out.push(item);
			continue;
		}
		if (!item || typeof item.slug !== 'string') continue;
		const clean = {
			slug: item.slug,
			values: item.values && typeof item.values === 'object' ? item.values : {},
			...(item.children ? { children: cleanChildren(item.children) } : {})
		};
		try {
			api.render(clean.slug, clean.values, { children: clean.children });
			out.push(clean);
		} catch {
			// noch nicht fertig geschrieben oder ungültig: weglassen
		}
	}
	return out;
}

/**
 * Markup und Icons für die Vorschau.
 * @param {{ plan?: any[], slug?: string, values?: object, children?: any, html?: string }} args
 * @param {{ tolerant?: boolean }} [opts]
 */
export function previewMarkup(args, { tolerant = false } = {}) {
	let html = '';
	const plan =
		typeof args.template === 'string' && args.template
			? fillPlan(api.templatePlan(args.template), args.fill)
			: Array.isArray(args.plan) && args.fill
				? fillPlan(args.plan, args.fill)
				: args.plan;
	if (args.chart && typeof args.chart === 'object') html = chartMarkup(args.chart);
	else if (typeof args.html === 'string') html = args.html;
	else if (Array.isArray(plan)) html = api.renderPlan(tolerant ? tolerantPlan(plan) : plan);
	else if (args.slug) {
		const [item] = tolerant
			? tolerantPlan([{ slug: args.slug, values: args.values, children: args.children }])
			: [{ slug: args.slug, values: args.values ?? {}, children: args.children }];
		if (item) html = api.render(item.slug, item.values ?? {}, { children: item.children });
	} else if (!tolerant)
		throw new api.ZdsError(
			'ERR_NO_INPUT',
			'zds_preview braucht template mit fill, plan (Bauplan), slug (Komponente), html (Entwurf) oder variants.'
		);
	const names = [...new Set([...html.matchAll(/href="#svg-([\w-]+)"/g)].map((m) => m[1]))];
	return { html, sprite: names.length ? api.iconSprite({ names }) : '' };
}

/**
 * Platzhalter einer Vorlage füllen, ohne dass der Agent den ganzen Bauplan abschreibt. fill ordnet
 * jedem Platzhalter (etwa „[Anriss]“) einen Text zu; eine Liste füllt die Stellen der Reihe nach,
 * in der Reihenfolge des Bauplans. Stellen ohne Text bleiben Platzhalter, zds_check meldet sie.
 * Steht ein Platzhalter allein in einem Wert und der Text ist eine Zahl oder true/false, wird der
 * Wert zur Zahl oder zum Wahrheitswert (etwa commentCount).
 * @param {any[]} plan
 * @param {Record<string, unknown>} [fill]
 */
export function fillPlan(plan, fill) {
	if (!fill || typeof fill !== 'object') return plan;
	const keys = Object.keys(fill)
		.filter(Boolean)
		.sort((a, b) => b.length - a.length);
	if (!keys.length) return plan;
	/** @type {Record<string, number>} */
	const seen = {};
	const next = (/** @type {string} */ k) => {
		const v = fill[k];
		const n = (seen[k] = (seen[k] ?? -1) + 1);
		return Array.isArray(v) ? v[n] : v;
	};
	const pattern = new RegExp(
		keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'),
		'g'
	);
	/** @returns {any} */
	const walk = (/** @type {any} */ x) => {
		if (typeof x === 'string') {
			if (keys.includes(x)) {
				const v = next(x);
				if (v === undefined || v === null) return x;
				return typeof v === 'number' || typeof v === 'boolean' ? v : String(v);
			}
			return x.replace(pattern, (m) => {
				const v = next(m);
				return v === undefined || v === null ? m : String(v);
			});
		}
		if (Array.isArray(x)) return x.map(walk);
		if (x && typeof x === 'object')
			return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v)]));
		return x;
	};
	return walk(plan);
}

/** Aussehen der Matrix in der Vorschau (Komponenten-Modus). */
const MATRIX_CSS = `
body.zds-stage{background:var(--z-ds-color-background-0);color:var(--z-ds-color-text-100);transition:background-color .3s,color .3s}
.zds-matrix{padding:40px 20px 20px;overflow-x:auto}
.zds-matrix table{border-collapse:separate;border-spacing:0;margin:0 auto}
.zds-matrix th{font:500 10px/14px ui-monospace,Menlo,monospace;letter-spacing:.06em;text-transform:uppercase;color:var(--z-ds-color-text-55);text-align:left;padding:0 14px 14px 0;white-space:nowrap}
.zds-matrix tbody th{padding:0 18px 0 0;vertical-align:middle}
.zds-matrix td{padding:16px 14px 16px 0;border-top:1px solid var(--z-ds-color-border-70);vertical-align:middle}
.zds-matrix .zds-matrix__missing{font:10px/14px ui-monospace,Menlo,monospace;color:var(--z-ds-color-text-55);border:1px dashed var(--z-ds-color-border-100);border-radius:2px;padding:9px 10px;white-space:nowrap}
.zds-matrix caption{caption-side:bottom;padding-top:18px;font:11px/16px ui-monospace,Menlo,monospace;color:var(--z-ds-color-text-55);text-align:left}`;

/**
 * Varianten und Zustände einer Komponente als Tabelle: Zeilen sind die Varianten, Spalten die
 * Zustände aus der Definition (erzwungen über zds-forced-states.css). Fehlende Zustände stehen als
 * Lücke da, statt zu verschwinden.
 * @param {string} slug
 * @param {object} [values]
 */
export function statesMarkup(slug, values = {}) {
	const m = api.variantMatrix(slug, values);
	const esc = (/** @type {string} */ t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
	const missing = m.missing ?? [];
	const head = m.columns.map((c) => c.label);
	const rows = m.rows
		.map(
			(r) =>
				`<tr><th scope="row">${esc(r.label)}</th>${r.cells.map((c) => `<td>${c}</td>`).join('')}</tr>`
		)
		.join('\n');
	const cells = m.rows.flatMap((r) => r.cells).join('\n');
	return {
		html: `<div class="zds-matrix"><table><thead><tr><th></th>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody>${missing.length ? `<caption>Nicht umgesetzt: ${missing.map((x) => esc(`${x.label}${x.note ? ` (${x.note})` : ''}`)).join(' · ')}</caption>` : ''}</table></div>`,
		cells,
		matrix: {
			columns: m.columns.map((c) => c.label),
			rows: m.rows.map((r) => r.label),
			missing: missing.map((x) => x.label)
		}
	};
}

/**
 * Benutzte Bausteine, aus dem Markup gezählt (wie zds_usage): darunter in der Vorschau angezeigt,
 * damit man sieht, was aus dem System kommt und was nicht. Knapp, nur was die Anzeige braucht.
 * @param {string} html
 */
export function usageSummary(html) {
	const u = api.usage(html);
	return {
		components: u.components.map((c) => ({
			slug: c.slug,
			name: c.name,
			count: c.count,
			total: c.total,
			parts: c.parts,
			variants: c.variants
		})),
		blocks: u.blocks,
		plain: u.plain,
		drafts: u.drafts.map((d) => ({ name: d.name, count: d.count })),
		gaps: u.gaps
	};
}

/**
 * Befunde an die Stelle im Markup heften: Das erste Element, das in der Zeile des Befunds beginnt
 * (sonst das letzte davor), bekommt data-zds-f mit den Nummern der Befunde. So kann die Vorschau
 * eine Nadel an das Element setzen, ohne Zeilen und DOM ineinander umzurechnen.
 * @param {string} html
 * @param {{ line?: number }[]} findings
 */
export function markFindings(html, findings) {
	if (!findings?.length) return html;
	const lines = html.split('\n');
	/** @type {Map<string, { line: number, index: number, ids: number[] }>} */
	const at = new Map();
	const open = /<([a-zA-Z][\w-]*)(?=[\s>/])/g;
	findings.forEach((f, i) => {
		const start = Math.min(Math.max(1, f.line ?? 1), lines.length) - 1;
		// Werte aus der Meldung (13px, #f5f0e6, „kennzahl“): Steht die Zeile voller Tags, gewinnt das Tag,
		// das den Wert trägt. Sonst das erste Tag der Zeile.
		const needles = [
			...String(f.message ?? '').matchAll(/#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?px\b|„([^“]+)“/g)
		].map((x) => (x[1] ?? x[0]).toLowerCase());
		for (let l = start; l >= 0; l--) {
			const matches = [...lines[l].matchAll(open)];
			if (!matches.length) continue;
			const tagText = (/** @type {RegExpMatchArray} */ x) =>
				lines[l].slice(x.index, lines[l].indexOf('>', x.index ?? 0) + 1).toLowerCase();
			const byValue =
				l === start && needles.length
					? matches.find((x) => needles.some((n) => tagText(x).includes(n)))
					: undefined;
			const m = byValue ?? (l === start ? matches[0] : matches.at(-1));
			if (!m || m.index === undefined) continue;
			const key = `${l}:${m.index}`;
			const hit = at.get(key) ?? { line: l, index: m.index + m[0].length, ids: [] };
			hit.ids.push(i);
			at.set(key, hit);
			return;
		}
	});
	// Von hinten einsetzen, damit die Stellen davor gültig bleiben
	for (const hit of [...at.values()].sort((a, b) => b.line - a.line || b.index - a.index)) {
		const s = lines[hit.line];
		lines[hit.line] =
			`${s.slice(0, hit.index)} data-zds-f="${hit.ids.join(' ')}"${s.slice(hit.index)}`;
	}
	return lines.join('\n');
}

/** Figma-Namen der Variablen („Text/100“) als Kurzname des Tokens (text-100). */
const figmaToken = (/** @type {string|undefined} */ t) =>
	t
		? String(t)
				.toLowerCase()
				.replace(/\s*\/\s*/g, '-')
				.replace(/\s+/g, '-')
		: undefined;

/**
 * Figma-Angaben für die Vorschau: aus der Momentaufnahme des Bausteins (figma: true mit slug) oder so,
 * wie der Agent sie aus dem Figma-MCP mitgibt. Gemessen und verglichen wird in der Vorschau.
 * @param {any} args
 */
export function figmaPreview(args) {
	const f = args.figma;
	if (!f) return null;
	if (f && typeof f === 'object' && Array.isArray(f.targets))
		return {
			source: 'mcp',
			name: String(f.name ?? 'Figma'),
			node: f.node ? String(f.node) : '',
			url: f.url ? String(f.url) : '',
			fetchedAt: '',
			targets: f.targets
				.filter((/** @type {any} */ t) => t && typeof t.selector === 'string')
				.map((/** @type {any} */ t) => ({
					selector: t.selector,
					label: String(t.label ?? t.selector),
					values: t.values && typeof t.values === 'object' ? t.values : {},
					tokens: t.tokens && typeof t.tokens === 'object' ? t.tokens : {}
				})),
			structure: []
		};
	if (!args.slug) return null;
	const e = COMPONENTS.get(args.slug);
	if (!e) return null;
	let info;
	try {
		info = api.figma(args.slug);
	} catch {
		return {
			source: 'none',
			name: e.def.name,
			node: '',
			url: '',
			fetchedAt: '',
			targets: [],
			structure: [],
			note: `${e.def.name} hat kein Figma-Gegenstück.`
		};
	}
	if (!info.diff)
		return {
			source: 'none',
			name: e.def.name,
			node: '',
			url: info.url ?? '',
			fetchedAt: '',
			targets: [],
			structure: [],
			note: 'Keine Figma-Momentaufnahme im Paket (npm run figma:pull).'
		};
	const values = /** @type {Record<string, any>} */ (args.values ?? {});
	const defaults = Object.fromEntries(
		Object.entries(e.def.props ?? {}).map(([k, p]) => [k, /** @type {any} */ (p).default])
	);
	const firstState = Object.keys(e.def.states ?? {})[0];
	const variant =
		info.diff.variants.find(
			(/** @type {any} */ v) =>
				v.code &&
				v.code.state === firstState &&
				Object.entries(v.code.values).every(([k, x]) => (values[k] ?? defaults[k]) === x)
		) ?? info.diff.variants.find((/** @type {any} */ v) => v.code && v.code.state === firstState);
	/** @type {any[]} */
	const targets = [];
	if (variant) {
		const fill = variant.fill;
		const label = variant.label;
		targets.push({
			selector: `.${e.def.root}`,
			label: `${e.def.name} · ${variant.name}`,
			values: {
				...(variant.pad ? { padding: variant.pad } : {}),
				...(variant.gap !== null && variant.gap !== undefined ? { gap: variant.gap } : {}),
				radius: variant.radius ?? 0,
				height: variant.h,
				...(fill?.hex ? { background: fill.hex } : {}),
				...(label?.hex ? { color: label.hex } : {}),
				...(label?.size ? { fontSize: label.size } : {}),
				...(label?.weight ? { fontWeight: label.weight } : {})
			},
			tokens: {
				...(fill?.token ? { background: figmaToken(fill.token) } : {}),
				...(label?.token ? { color: figmaToken(label.token) } : {})
			}
		});
	}
	const label = (/** @type {string} */ s) =>
		({
			'nur-figma': 'nur in Figma',
			'nur-code': 'nur im Code',
			fehlt: 'fehlt',
			abweichend: 'weicht ab',
			weder: 'weder noch'
		})[s] ?? s;
	const structure = [
		...info.diff.states
			.filter((/** @type {any} */ s) => s.status === 'nur-figma' || s.status === 'weder')
			.map((/** @type {any} */ s) => ({
				kind: 'state',
				label: `Zustand ${s.label}`,
				figma: s.figma ? 'vorhanden' : 'fehlt',
				code: s.implemented ? 'umgesetzt' : 'fehlt',
				status: label(s.status)
			})),
		...info.diff.props
			.filter((/** @type {any} */ p) => ['fehlt', 'abweichend', 'nur-figma'].includes(p.status))
			.map((/** @type {any} */ p) => ({
				kind: 'prop',
				label: p.figma ?? p.code,
				figma: p.status === 'fehlt' ? 'fehlt' : 'vorhanden',
				code: p.code ? 'vorhanden' : 'fehlt',
				status: label(p.status),
				note:
					p.note ??
					(p.options ?? [])
						.filter((/** @type {any} */ o) => o.status !== 'ok')
						.map((/** @type {any} */ o) => `${o.figma ?? o.code}: ${label(o.status)}`)
						.join(', ')
			}))
	];
	return {
		source: 'snapshot',
		name: info.snapshot?.set?.name ? `${e.def.name} (${info.snapshot.set.name})` : e.def.name,
		node: info.snapshot?.set?.id ?? '',
		url: info.url ?? '',
		fetchedAt: info.snapshot?.fetchedAt ?? '',
		targets,
		structure
	};
}

/** Werkzeuge der Vorschau, im Format von server.js (run liefert text und data). */
export const PREVIEW_TOOLS = [
	{
		name: 'zds_preview',
		title: 'Vorschau im Chat',
		description:
			'Zeigt im Chat, was entsteht: Seite (template + fill, oder plan), Komponente (slug; states true: Varianten × Zustände) oder Fassungen zum Durchklicken (variants). Ohne echte Adressen. Prüft selbst wie zds_check und zeigt 320/768/1280 px: Für eine Vorschau sind zds_render, zds_check und zds_inspect nicht nötig. In der Vorschau: Befunde am Element, Maße, Stresstest; mit figma ein Abgleich mit Figma.',
		inputSchema: INPUT,
		_meta: { ui: { resourceUri: UI_URI } },
		run: (/** @type {any} */ args) => {
			if (args.slug && args.states) {
				const { html, cells, matrix } = statesMarkup(args.slug, args.values ?? {});
				const names = [...new Set([...cells.matchAll(/href="#svg-([\w-]+)"/g)].map((m) => m[1]))];
				// Jede Zelle für sich prüfen: Fünf Primary-Knöpfe nebeneinander sind hier Absicht, kein Befund
				const seen = new Set();
				const findings = cells
					.split('\n')
					.flatMap((c) => api.check(c).findings ?? [])
					.filter((f) => !seen.has(f.rule + f.message) && seen.add(f.rule + f.message));
				const result = { ok: !findings.some((f) => f.level === 'error') };
				return {
					text: [
						`Vorschau gezeigt: ${args.title ?? args.slug}, ${matrix.rows.length} Varianten × ${matrix.columns.length} Zustände (${matrix.columns.join(', ')}).`,
						matrix.missing.length ? `Nicht umgesetzt: ${matrix.missing.join(', ')}.` : '',
						findings.length ? `zds_check: ${findings.length} Befunde.` : 'zds_check: keine Befunde.'
					]
						.filter(Boolean)
						.join('\n'),
					data: {
						title: args.title ?? args.slug,
						html: prototypeOnly(html).html,
						sprite: names.length ? api.iconSprite({ names }) : '',
						findings,
						ok: result.ok,
						matrix,
						usage: usageSummary(cells)
					}
				};
			}
			const list = Array.isArray(args.variants) && args.variants.length ? args.variants : [args];
			// Gemeinsames CSS der Fassungen einmal geschrieben, jeder html-Fassung vorangestellt
			const shared =
				typeof args.css === 'string' && args.css.trim()
					? `<style>${args.css.replace(/<\/?style[^>]*>/gi, '')}</style>`
					: '';
			const variants = list.map((/** @type {any} */ v, /** @type {number} */ i) => {
				const built = previewMarkup(
					shared && typeof v.html === 'string' && !v.chart ? { ...v, html: shared + v.html } : v
				);
				const result = api.check(built.html);
				// Prototyp: keine echten Bildadressen und Links (prototype-only.js).
				const shown = prototypeOnly(built.html);
				const { html } = shown;
				const { sprite } = built;
				return {
					replaced: prototypeNote(shown),
					name: String(v.name ?? (list.length > 1 ? `Fassung ${i + 1}` : '')),
					note: String(v.note ?? ''),
					html: markFindings(html, result.findings ?? []),
					sprite,
					findings: result.findings ?? [],
					ok: result.ok,
					usage: usageSummary(html)
				};
			});
			const summary = (/** @type {any} */ v) => {
				const count = (/** @type {string} */ level) =>
					v.findings.filter((/** @type {any} */ f) => f.level === level).length;
				return v.findings.length
					? `zds_check: ${count('error')} Fehler, ${count('warn')} Hinweise. ${v.findings
							.slice(0, 5)
							.map((/** @type {any} */ f) => `${f.rule} (Zeile ${f.line}): ${f.message}`)
							.join(' · ')}`
					: 'zds_check: keine Befunde.';
			};
			const [first] = variants;
			const figma = variants.length === 1 ? figmaPreview(args) : null;
			return {
				text: [
					`Vorschau gezeigt${args.title ? `: ${args.title}` : ''}.`,
					...(variants.length > 1
						? [
								`${variants.length} Fassungen zum Durchklicken. Die Person wählt mit „Diese nehmen“; ihre Wahl kommt als Nachricht.`,
								...variants.map((v, i) => `${i + 1} ${v.name}: ${summary(v)}`)
							]
						: [summary(first)]),
					first.replaced,
					list.some((/** @type {any} */ v) => v.chart)
						? 'Datengrafik vom Server gebaut (Entwurf data-chart, nur Tokens). Ändern: dieselbe chart mit anderen Daten oder type.'
						: '',
					// Damit der Agent nicht noch einmal rendert, prüft und Bilder macht
					'Geprüft und bei 320, 768 und 1280 px gezeigt; zds_render, zds_check und zds_inspect sind dafür nicht nötig. Eine Datei nur auf Wunsch: zds_render mit demselben template und fill (oder plan) und file.',
					figma
						? figma.targets.length
							? `Figma-Abgleich (${figma.name}${figma.fetchedAt ? `, Stand ${figma.fetchedAt}` : ''}): ${figma.targets.length} ${figma.targets.length === 1 ? 'Element' : 'Elemente'} zum Messen${figma.structure.length ? `, ${figma.structure.length} Unterschiede im Aufbau (${figma.structure.map((/** @type {any} */ x) => `${x.label}: ${x.status}`).join('; ')})` : ''}. Die Person sieht die Abweichungen in der Vorschau und schickt ihre Entscheidung als Nachricht.`
							: `Figma-Abgleich nicht möglich: ${figma.note ?? 'keine Werte'}`
						: '',
					'In der Vorschau: Befunde am Element, Maße, Stresstest (lange Wörter, Höchstlängen, ohne Bilder, leere Listen, Text 200 %). Was die Person dort an Claude schickt, kommt als Nachricht.'
				]
					.filter(Boolean)
					.join('\n'),
				data: {
					title: args.title ?? '',
					html: first.html,
					sprite: first.sprite,
					findings: first.findings,
					ok: first.ok,
					usage: first.usage,
					...(figma ? { figma } : {}),
					...(variants.length > 1 ? { variants } : {})
				}
			};
		}
	}
];

/** Hausschriften als data:-URLs, damit die Sandbox keine Schrift-Herkunft freigeben muss. */
function inlineFonts() {
	return read('fonts.css').replace(/url\('fonts\/([\w.-]+\.woff2)'\)/g, (_, file) => {
		const b64 = readFileSync(dist(`fonts/${file}`)).toString('base64');
		return `url(data:font/woff2;base64,${b64})`;
	});
}

/**
 * Verhalten der Bausteine als Liste von Modul-Quelltexten. behaviors.js lädt sie über relative
 * Pfade, die es in der Sandbox nicht gibt; die Module importieren nichts, also gehen sie einzeln.
 */
function behaviors() {
	return [...read('behaviors.js').matchAll(/import '\.\/(components\/[\w-]+\/[\w-]+\.js)'/g)].map(
		(m) => read(m[1])
	);
}

let cached = '';
let cachedKey = '';
/** Änderungszeiten der Quellen: Nach einem Umbau liefert der laufende Server die neue Oberfläche. */
function sourcesKey() {
	return [
		new URL('./preview-ui.html', import.meta.url),
		new URL('./preview-stage.js', import.meta.url),
		dist('zds.css'),
		dist('stage-themes.css')
	]
		.map((f) => {
			try {
				return statSync(f).mtimeMs;
			} catch {
				return 0;
			}
		})
		.join(':');
}
/** Die Oberfläche (ui://zds/preview.html) mit eingebettetem CSS. */
/**
 * Daten für das Bedienfeld „Bearbeiten“: Stufen und Farben aus dem Theme-Vertrag, dazu je
 * Wurzelklasse eines ZDS-Bausteins seine Varianten (Auswahl-Eigenschaften mit Klasse).
 */
export function editData() {
	const contract = api.themeContract();
	/** @type {Record<string, [string, string, string]>} */
	const colors = {};
	for (const g of contract.groups)
		if (['Fläche', 'Text', 'Farbe', 'Linie', 'Grafik'].includes(g.purpose))
			for (const t of g.tokens) colors[t.short] = [t.light, t.dark, t.use ?? ''];
	/** @type {Record<string, { slug: string, variants: { prop: string, options: { key: string, label: string, class?: string }[] }[] }>} */
	const roots = {};
	for (const { def } of COMPONENTS.values()) {
		if (!def.root || def.status === 'test') continue;
		const variants = Object.entries(def.props ?? {})
			.filter(([, p]) => p.type === 'enum' && Object.values(p.options ?? {}).some((o) => o.class))
			.map(([prop, p]) => ({
				prop,
				options: Object.entries(p.options).map(([key, o]) => ({
					key,
					label: o.label ?? key,
					...(o.class ? { class: o.class } : {})
				}))
			}));
		roots[def.root] = { slug: def.slug, variants };
	}
	// Für Maße und Figma-Abgleich: alle Stufen und Farben, gegen die die Vorschau misst
	const shortOf = (/** @type {string} */ purpose, /** @type {RegExp} */ re) =>
		contract.groups
			.filter((g) => g.purpose === purpose)
			.flatMap((g) => g.tokens.map((t) => t.short.replace(re, '')));
	const tokens = {
		space: shortOf('Abstand', /^space-/),
		radius: shortOf('Rundung', /^border-radius-/),
		fontsize: shortOf('Schriftgröße', /^fontsize-/),
		colors: contract.groups
			.filter((g) =>
				['Fläche', 'Text', 'Farbe', 'Linie', 'Status', 'Fokus', 'Grafik'].includes(g.purpose)
			)
			.flatMap((g) => g.tokens.map((t) => t.short))
	};
	// Höchstlängen auf zeit.de je Textrolle (Inhaltsmaße der Bausteine), für den Stresstest
	/** @type {Record<string, number>} */
	const lengths = {};
	for (const { def } of COMPONENTS.values())
		for (const [k, p] of Object.entries(def.props ?? {})) {
			const max = /** @type {any} */ (p).length?.max;
			const role = /kicker/i.test(k)
				? 'kicker'
				: /title/i.test(k)
					? 'title'
					: /summary|text/i.test(k)
						? 'summary'
						: '';
			if (max && role) lengths[role] = Math.max(lengths[role] ?? 0, max);
		}
	return { steps: contract.steps, colors, roots, tokens, lengths };
}

export function previewApp() {
	const key = sourcesKey();
	if (cached && key === cachedKey) return cached;
	cachedKey = key;
	const ui = readFileSync(new URL('./preview-ui.html', import.meta.url), 'utf8');
	const zdsCss = [
		inlineFonts(),
		read('tokens.css'),
		read('zds.css'),
		read('stage-themes.css'),
		read('zds-forced-states.css'),
		MATRIX_CSS
	].join('\n');
	// Als JSON eingebettet: so kann kein </style> oder </script> im CSS die Seite zerbrechen.
	cached = ui
		.replace(/\/\*ZDS_CSS\*\/\s*(?:''|"")/, () => JSON.stringify(zdsCss).replace(/</g, '\\u003c'))
		.replace(/\/\*ZDS_BEHAVIORS\*\/\s*(?:''|""|\[\])/, () =>
			JSON.stringify(behaviors()).replace(/</g, '\\u003c')
		)
		.replace(/\/\*ZDS_STAGE\*\/\s*(?:''|"")/, () =>
			JSON.stringify(readFileSync(new URL('./preview-stage.js', import.meta.url), 'utf8')).replace(
				/</g,
				'\\u003c'
			)
		)
		.replace(/\/\*ZDS_VERSION\*\/\s*(?:''|"")/, () => JSON.stringify(PACKAGE.version ?? ''))
		.replace(/\/\*ZDS_EDIT\*\/\s*\{\}/, () => JSON.stringify(editData()).replace(/</g, '\\u003c'));
	return cached;
}

/** Resource-Eintrag für resources/list und resources/read. */
export const PREVIEW_RESOURCE = {
	uri: UI_URI,
	name: 'ZDS-Vorschau (MCP App)',
	mimeType: UI_MIME,
	text: previewApp,
	_meta: { ui: { prefersBorder: true } }
};
