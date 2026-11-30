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
import { readFileSync } from 'node:fs';
import * as api from '../core/api.js';
import { PACKAGE } from '../core/registry.js';

export const UI_URI = 'ui://zds/preview.html';
export const UI_MIME = 'text/html;profile=mcp-app';

const dist = (/** @type {string} */ file) => new URL(`../../dist/${file}`, import.meta.url);
const read = (/** @type {string} */ file) => readFileSync(dist(file), 'utf8');

const INPUT = {
	type: 'object',
	properties: {
		plan: {
			type: 'array',
			description:
				'Bauplan aus zds_template (plan true), auch geändert. Die Vorschau wächst mit, während du ihn schreibst.'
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
				'Mehrere Fassungen zum Durchklicken, je { name, note, plan | slug | html }. Für Entwürfe aus zds_imagine: drei bis fünf deutlich verschiedene Ansätze, nicht Farbvarianten. Die Person wählt im Bild, ihre Wahl kommt als Nachricht zurück.',
			items: {
				type: 'object',
				properties: {
					name: { type: 'string', description: 'Kurzer Name, z. B. „Band“' },
					note: { type: 'string', description: 'Ein Satz: was diese Fassung anders macht' },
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
	if (typeof args.html === 'string') html = args.html;
	else if (Array.isArray(args.plan))
		html = api.renderPlan(tolerant ? tolerantPlan(args.plan) : args.plan);
	else if (args.slug) {
		const [item] = tolerant
			? tolerantPlan([{ slug: args.slug, values: args.values, children: args.children }])
			: [{ slug: args.slug, values: args.values ?? {}, children: args.children }];
		if (item) html = api.render(item.slug, item.values ?? {}, { children: item.children });
	} else if (!tolerant)
		throw new api.ZdsError(
			'ERR_NO_INPUT',
			'zds_preview braucht plan (Bauplan), slug (Komponente), html (Entwurf) oder variants.'
		);
	const names = [...new Set([...html.matchAll(/href="#svg-([\w-]+)"/g)].map((m) => m[1]))];
	return { html, sprite: names.length ? api.iconSprite({ names }) : '' };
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

/** Werkzeuge der Vorschau, im Format von server.js (run liefert text und data). */
export const PREVIEW_TOOLS = [
	{
		name: 'zds_preview',
		title: 'Vorschau im Chat',
		description:
			'Zeigt im Chat, was entsteht: Seite (plan aus zds_template), Komponente (slug, mit states true alle Varianten und Zustände) oder Fassungen zum Durchklicken (variants, etwa aus zds_imagine). Echtes ZDS-CSS, 320/768/1280 px, Befunde aus zds_check, benutzte Bausteine. Statt zds_render, wenn die Person es sehen soll.',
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
						html,
						sprite: names.length ? api.iconSprite({ names }) : '',
						findings,
						ok: result.ok,
						matrix,
						usage: usageSummary(cells)
					}
				};
			}
			const list = Array.isArray(args.variants) && args.variants.length ? args.variants : [args];
			const variants = list.map((/** @type {any} */ v, /** @type {number} */ i) => {
				const { html, sprite } = previewMarkup(v);
				const result = api.check(html);
				return {
					name: String(v.name ?? (list.length > 1 ? `Fassung ${i + 1}` : '')),
					note: String(v.note ?? ''),
					html,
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
			return {
				text: [
					`Vorschau gezeigt${args.title ? `: ${args.title}` : ''}.`,
					...(variants.length > 1
						? [
								`${variants.length} Fassungen zum Durchklicken. Die Person wählt mit „Diese nehmen“; ihre Wahl kommt als Nachricht.`,
								...variants.map((v, i) => `${i + 1} ${v.name}: ${summary(v)}`)
							]
						: [summary(first)])
				].join('\n'),
				data: {
					title: args.title ?? '',
					html: first.html,
					sprite: first.sprite,
					findings: first.findings,
					ok: first.ok,
					usage: first.usage,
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
/** Die Oberfläche (ui://zds/preview.html) mit eingebettetem CSS. */
export function previewApp() {
	if (cached) return cached;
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
		.replace(/\/\*ZDS_VERSION\*\/\s*(?:''|"")/, () => JSON.stringify(PACKAGE.version ?? ''));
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
