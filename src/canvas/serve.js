// @ts-check
// Lokaler Server der Fläche (zds canvas serve): Die Seite im Ordner ist statisch und kann nichts
// speichern. Dieser Server läuft nur auf dem eigenen Rechner (127.0.0.1) und schreibt, was ein Mensch
// auf der Fläche tut, in denselben Ordner: Kommentare, Lage der Dinge, Stapel, Schließen, Verwerfen.
// Agenten arbeiten weiter über CLI und MCP auf denselben Dateien; die Seite merkt Änderungen von selbst.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import {
	canvasBatch,
	canvasCandidates,
	canvasChoose,
	canvasComment,
	canvasContext,
	canvasDiscard,
	canvasDecide,
	canvasInsert,
	canvasLabel,
	canvasLayout,
	canvasMove,
	canvasPropose,
	canvasPublish,
	canvasPage,
	canvasPush,
	canvasRender,
	canvasResolve,
	canvasState
} from '../core/canvas.js';
import { ZdsError } from '../core/errors.js';
import { ROOT } from '../core/registry.js';

const TYPES = /** @type {Record<string, string>} */ ({
	'.css': 'text/css; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.woff2': 'font/woff2',
	'.woff': 'font/woff',
	'.png': 'image/png',
	'.jpg': 'image/jpeg'
});

/**
 * Stand des Ordners als Zahl: ändert sich, sobald CLI, MCP oder die Seite etwas schreibt.
 * @param {string} root
 */
function stamp(root) {
	let latest = 0;
	const visit = (/** @type {string} */ dir, /** @type {number} */ depth) => {
		for (const e of readdirSync(dir, { withFileTypes: true })) {
			if (e.name === 'index.html') continue;
			const file = join(dir, e.name);
			if (e.isDirectory()) {
				if (depth < 1) visit(file, depth + 1);
			} else latest = Math.max(latest, statSync(file).mtimeMs);
		}
	};
	visit(root, 0);
	return Math.round(latest);
}

/**
 * Anfrage beantworten. Getrennt vom Lauschen, damit Tests ohne Netz auskommen.
 * @param {string} start  Ordner der Fläche, mit der der Server begann
 * @param {{ method: string, path: string, query: URLSearchParams, body?: any, headers: Record<string, any> }} req
 * @returns {{ status: number, type: string, body: string | Buffer }}
 */
export function handleCanvas(start, { method, path, query, body = {}, headers }) {
	const json = (/** @type {unknown} */ data, status = 200) => ({
		status,
		type: TYPES['.json'],
		body: JSON.stringify(data)
	});
	// Andere Flächen im selben Ordner: ?f=<name> wählt eine Schwester, nie einen Pfad außerhalb.
	const pick = query.get('f');
	const root =
		pick && /^[\w-]+$/.test(pick) && existsSync(join(dirname(start), pick, 'canvas.json'))
			? join(dirname(start), pick)
			: start;
	try {
		if (method === 'GET' && path === '/')
			return {
				status: 200,
				type: 'text/html; charset=utf-8',
				body: canvasPage(canvasState(root, { dist: '/dist', live: true }))
			};
		if (method === 'GET' && path === '/api/state')
			return json({
				...canvasState(root, { dist: '/dist', live: true }),
				stamp: stamp(root)
			});
		if (method === 'GET' && path === '/api/stamp') return json({ stamp: stamp(root) });
		if (method === 'GET' && path.startsWith('/dist/')) {
			const base = join(ROOT, 'dist');
			const file = normalize(join(base, decodeURIComponent(path.slice(6))));
			if (!file.startsWith(base + sep) || !existsSync(file) || !statSync(file).isFile())
				return json({ error: 'Datei nicht gefunden.' }, 404);
			return { status: 200, type: TYPES[extname(file)] ?? 'text/plain', body: readFileSync(file) };
		}
		if (method !== 'POST') return json({ error: 'Unbekannte Adresse.' }, 404);
		// Schreiben nur von der Seite selbst: eigener Kopf und gleiche Herkunft. Eine fremde Website
		// im selben Browser kann so nichts in den Ordner schreiben.
		const origin = String(headers.origin ?? '');
		if (
			headers['x-zds-canvas'] !== '1' ||
			(origin && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin))
		)
			return json({ error: 'Nur die Fläche selbst darf schreiben.' }, 403);
		const author = String(body.author ?? '').trim() || 'person';
		/** @type {Record<string, () => unknown>} */
		const actions = {
			'/api/comment': () =>
				canvasComment(root, body.frame, {
					text: body.text,
					at: body.at,
					fx: body.fx,
					fy: body.fy,
					type: body.type,
					insert: body.insert,
					author
				}),
			'/api/resolve': () =>
				canvasResolve(root, body.id, { human: true, reopen: Boolean(body.reopen) }),
			'/api/batch': () => canvasBatch(root, { for: body.for, by: author }),
			'/api/layout': () => canvasLayout(root, body.positions),
			'/api/discard': () => canvasDiscard(root, body.id, { restore: Boolean(body.restore) }),
			'/api/view': () => canvasContext(root, { view: body.view }).view,
			'/api/render': () => {
				const r = canvasRender({ template: body.template, state: body.state, knobs: body.knobs });
				return { html: r.html, findings: r.findings, knobs: r.knobs, mode: r.mode };
			},
			'/api/push': () =>
				canvasPush(root, {
					name: body.name,
					note: body.note,
					template: body.template,
					state: body.state,
					knobs: body.knobs,
					plan: body.plan,
					width: body.width,
					slug: body.slug,
					values: body.values,
					parent: body.parent,
					agent: author
				})
		};
		Object.assign(actions, {
			'/api/move': () => {
				const r = canvasMove(root, body.frame, body.path, body.to, body.plan);
				return {
					allowed: r.allowed,
					reason: r.reason,
					html: r.html,
					findings: r.findings,
					plan: r.plan
				};
			},
			'/api/insert': () => {
				const r = canvasInsert(root, body.frame, {
					parent: body.parent,
					slot: body.slot,
					index: body.index,
					slug: body.slug,
					plan: body.plan
				});
				return {
					allowed: r.allowed,
					reason: r.reason,
					html: r.html,
					findings: r.findings,
					plan: r.plan
				};
			},
			'/api/choose': () =>
				canvasChoose(root, body.frame, Number(body.index), { human: true, by: author }),
			'/api/label': () => canvasLabel(root, body.id, { theme: body.theme, against: body.against }),
			'/api/propose': () => canvasPropose(root, body.theme, { text: body.text, by: author }),
			'/api/decide': () =>
				canvasDecide(root, body.theme, {
					accept: Boolean(body.accept),
					text: body.text,
					by: author,
					human: true
				}),
			'/api/publish': () => canvasPublish(root, { human: true }),
			'/api/candidates': () => canvasCandidates(root)
		});
		const run = actions[path];
		if (!run) return json({ error: 'Unbekannte Adresse.' }, 404);
		return json({ ok: true, result: run(), stamp: stamp(root) });
	} catch (e) {
		if (e instanceof ZdsError)
			return json({ error: e.message, code: e.code, suggestions: e.suggestions }, 400);
		return json({ error: `Unerwarteter Fehler: ${/** @type {Error} */ (e).message}` }, 500);
	}
}

/**
 * Server starten. Lauscht nur auf 127.0.0.1; ist der Port belegt, nimmt er den nächsten freien.
 * @param {string} dir @param {{ port?: number }} [opts]
 * @returns {Promise<{ url: string, port: number, close: () => void }>}
 */
export function serveCanvas(dir, { port = 5345 } = {}) {
	const root = resolve(dir);
	if (!existsSync(join(root, 'canvas.json')))
		throw new ZdsError(
			'ERR_FILE_NOT_FOUND',
			`In „${dir}“ liegt keine Fläche (canvas.json fehlt).`,
			[{ name: `zds canvas open --folder ${dir}`, reason: 'Fläche anlegen' }]
		);
	const server = createServer((req, res) => {
		const url = new URL(req.url ?? '/', 'http://127.0.0.1');
		/** @type {Buffer[]} */
		const chunks = [];
		let size = 0;
		req.on('data', (c) => {
			size += c.length;
			// Ein Kommentar oder ein Satz Positionen ist klein; alles Größere ist ein Irrtum.
			if (size > 1_000_000) req.destroy();
			else chunks.push(c);
		});
		req.on('end', () => {
			let body = {};
			try {
				body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
			} catch {
				body = {};
			}
			const out = handleCanvas(root, {
				method: req.method ?? 'GET',
				path: url.pathname,
				query: url.searchParams,
				body,
				headers: req.headers
			});
			res.writeHead(out.status, { 'content-type': out.type, 'cache-control': 'no-store' });
			res.end(out.body);
		});
	});
	return new Promise((done, fail) => {
		let tries = 0;
		const listen = (/** @type {number} */ p) => {
			server.once('error', (/** @type {any} */ e) => {
				if (e.code === 'EADDRINUSE' && tries++ < 20) listen(p + 1);
				else fail(e);
			});
			server.listen(p, '127.0.0.1', () =>
				done({ url: `http://127.0.0.1:${p}/`, port: p, close: () => server.close() })
			);
		};
		listen(port);
	});
}
