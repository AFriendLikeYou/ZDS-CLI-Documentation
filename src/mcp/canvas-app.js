// @ts-check
/**
 * Fläche im Chat als MCP App: dieselbe Seite wie zds canvas serve (src/canvas/canvas.html), nur ohne
 * eigenen Server. Die Seite bekommt ihren Stand als structuredContent und schreibt über ein Werkzeug,
 * das nur die Oberfläche sieht (visibility app): So bleibt, was nur Menschen dürfen (schließen, Regeln
 * annehmen), auch im Chat bei den Menschen.
 */
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import * as api from '../core/api.js';
import { handleCanvas } from '../canvas/serve.js';
import { fillPlan } from './preview.js';
import { exampleFill } from './sample-texts.js';

export const CANVAS_URI = 'ui://zds/canvas.html';
const dist = (/** @type {string} */ file) => new URL(`../../dist/${file}`, import.meta.url);
const read = (/** @type {string} */ file) => readFileSync(dist(file), 'utf8');

/**
 * Ordner der Fläche: wie angegeben, sonst ein fester Ort im Benutzerordner. Chat-Programme starten
 * den Server ohne Projektordner; ein relativer Pfad landete sonst irgendwo.
 * @param {unknown} dir
 */
export const canvasDir = (dir) =>
	resolve(
		typeof dir === 'string' && dir.trim()
			? dir.replace(/^~(?=\/|$)/, homedir())
			: (process.env.ZDS_CANVAS_DIR ?? join(homedir(), 'zds-canvas', 'entwurf'))
	);

/** Hausschriften als data:-URLs, damit die Sandbox keine Schrift-Herkunft freigeben muss. */
const inlineFonts = () =>
	read('fonts.css').replace(/url\('fonts\/([\w.-]+\.woff2)'\)/g, (_, file) => {
		const b64 = readFileSync(dist(`fonts/${file}`)).toString('base64');
		return `url(data:font/woff2;base64,${b64})`;
	});

let cached = '';
/** Die Seite der Fläche mit eingebettetem Stylesheet; die Daten kommen später vom Werkzeug. */
export function canvasApp() {
	if (cached) return cached;
	const css = [inlineFonts(), read('tokens.css'), read('zds.css'), read('stage-themes.css')].join(
		'\n'
	);
	cached = readFileSync(new URL('../canvas/canvas.html', import.meta.url), 'utf8').replace(
		/["']__CANVAS_CSS__["']/,
		// Als JSON eingebettet: so kann kein </style> oder </script> im CSS die Seite zerbrechen.
		() => JSON.stringify(css).replace(/</g, '\\u003c')
	);
	return cached;
}

export const CANVAS_RESOURCE = {
	uri: CANVAS_URI,
	name: 'ZDS-Fläche (MCP App)',
	mimeType: 'text/html;profile=mcp-app',
	text: canvasApp,
	// preferredDisplayMode: Claude öffnet die Fläche nach dem Werkzeugaufruf selbst im Seitenpanel, ohne
	// Klick (Erweiterung von Claude, andere Chats lesen das Feld nicht und zeigen die Karte).
	_meta: { ui: { prefersBorder: true, preferredDisplayMode: 'fullscreen' } }
};

/** Stand der Fläche für die App. @param {string} dir */
const stateOf = (dir) => ({ dir, state: api.canvasState(dir, { live: true, dist: '' }) });

export const CANVAS_APP_TOOLS = [
	{
		name: 'zds_canvas_show',
		description:
			'Öffnet die Fläche groß neben dem Chat. Nimm das statt zds_preview, sobald die Person Fläche, Canvas oder Board sagt oder dort schon arbeitet; keine Vorschau zusätzlich. Mit name und template, plan, slug oder html legt es das Ding in einem Schritt ab und zeigt es. Was die Person dort kommentiert, kommt als Nachricht oder über zds_canvas tasks.',
		inputSchema: {
			type: 'object',
			properties: {
				dir: {
					type: 'string',
					description: 'Ordner der Fläche wie bei zds_canvas; ohne Angabe ~/zds-canvas/entwurf'
				},
				title: { type: 'string', description: 'Titel der Fläche, wenn sie neu ist' },
				name: { type: 'string', description: 'Ablegen und zeigen: Name der Fassung' },
				note: { type: 'string', description: 'ein Satz, was sie ausmacht' },
				template: { type: 'string', description: 'Vorlage (zds_template)' },
				state: { type: 'string', description: 'Zustand der Vorlage' },
				fill: {
					type: 'object',
					description: 'Mit template: Platzhalter → Text, wie bei zds_preview'
				},
				examples: {
					type: 'boolean',
					description: 'Mit template: Platzhalter mit Beispieltexten füllen'
				},
				plan: { type: 'array', description: 'eigener Bauplan' },
				slug: { type: 'string', description: 'einzelner Baustein' },
				values: { type: 'object', description: 'Eigenschaften des Bausteins' },
				html: { type: 'string', description: 'Entwurf als Markup (mit data-zds-draft)' },
				parent: { type: 'string', description: 'Vorgängerin' },
				width: { type: 'number', description: 'eigene Breite, etwa 1280 für eine ganze Seite' }
			}
		},
		_meta: { ui: { resourceUri: CANVAS_URI } },
		run: (/** @type {any} */ { dir, title, name, fill, examples, html, ...push } = {}) => {
			const root = canvasDir(dir);
			if (!existsSync(join(root, 'canvas.json'))) api.canvas('open', { dir: root, title });
			let pushed = null;
			if (name) {
				// Platzhalter füllen wie in der Vorschau, damit die Seite auf der Fläche nicht leer wirkt.
				let plan =
					push.plan ??
					(push.template ? api.templatePlan(push.template, { state: push.state }) : undefined);
				if (Array.isArray(plan) && fill) plan = fillPlan(plan, fill);
				if (Array.isArray(plan) && examples === true) plan = fillPlan(plan, exampleFill(plan));
				// Ein Entwurf als Markup ist ein Bauplan aus einer rohen Zeile.
				if (!plan && typeof html === 'string') plan = [html];
				pushed = /** @type {any} */ (
					api.canvas('push', { dir: root, name, ...push, plan, agent: 'claude', human: false })
				);
			}
			const data = { ...stateOf(root), focus: pushed?.id ?? null };
			return {
				text: `Fläche „${data.state.canvas.title}“ geöffnet: ${data.state.frames.length} Dinge${pushed ? `, neu ${pushed.id} (${pushed.ok ? 'keine Fehler' : 'mit Fehlern'})` : ''}. Keine Vorschau zusätzlich zeigen. Kommentare und Aufträge der Person: zds_canvas tasks.`,
				data
			};
		}
	},
	{
		name: 'zds_canvas_app',
		description:
			'Nur für die Oberfläche der Fläche: speichert, was die Person dort tut (kommentieren, verschieben, schließen, Regeln annehmen). Das Modell sieht dieses Werkzeug nicht.',
		inputSchema: {
			type: 'object',
			properties: {
				dir: { type: 'string' },
				path: { type: 'string' },
				body: { type: 'object' }
			},
			required: ['dir', 'path']
		},
		_meta: { ui: { resourceUri: CANVAS_URI, visibility: ['app'] } },
		// Kann der Chat die Karte nicht groß zeigen, öffnet sie die Fläche im Browser (wie Twombly seine
		// Webseite). Alles andere beantwortet run.
		runAsync: async (/** @type {any} */ args) => {
			if (args.path !== '/api/browser') return CANVAS_APP_TOOLS[1].run(args);
			const { ensureCanvasServer, openLocal } = await import('../canvas/serve.js');
			const { url } = await ensureCanvasServer(canvasDir(args.dir));
			const opened = openLocal(url);
			return { text: opened ? `Im Browser geöffnet: ${url}` : url, data: { url, opened } };
		},
		run: (/** @type {any} */ { dir, path, body }) => {
			const root = canvasDir(dir);
			if (path === '/api/state') return { text: 'Stand', data: stateOf(root) };
			const out = handleCanvas(root, {
				method: path === '/api/stamp' ? 'GET' : 'POST',
				path: String(path),
				query: new URLSearchParams(),
				body: body ?? {},
				// Die Anfrage kommt aus der Oberfläche im Chat, nicht aus einem Browser auf einer anderen Seite.
				headers: { 'x-zds-canvas': '1' }
			});
			const data = JSON.parse(String(out.body));
			if (out.status >= 400)
				throw new api.ZdsError(
					data.code ?? 'ERR_INVALID_VALUE',
					data.error ?? 'Das hat nicht geklappt.',
					data.suggestions ?? []
				);
			return { text: 'Gespeichert', data };
		}
	}
];
