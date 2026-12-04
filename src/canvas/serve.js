// @ts-check
// Lokaler Server der Fläche (zds canvas serve): Die Seite im Ordner ist statisch und kann nichts
// speichern. Dieser Server läuft nur auf dem eigenen Rechner (127.0.0.1) und schreibt, was ein Mensch
// auf der Fläche tut, in denselben Ordner: Kommentare, Lage der Dinge, Stapel, Schließen, Verwerfen.
// Agenten arbeiten weiter über CLI und MCP auf denselben Dateien; die Seite merkt Änderungen von selbst.
//
// Teilen (share): Der Server lauscht dann im lokalen Netz und verlangt einen Schlüssel, den nur der
// geteilte Link enthält. Wer ihn hat, sieht und kommentiert; die anderen sehen seinen Zeiger.
// Alles bleibt auf diesem Rechner und in diesem Netz, kein fremder Dienst.
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { connect } from 'node:net';
import { networkInterfaces } from 'node:os';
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
	canvasNote,
	canvasMove,
	canvasRemove,
	canvasFigma,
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
 * @param {{ share?: { token: string, urls: string[] } | null }} [opts]  geteilt: Schlüssel und Adressen
 * @returns {{ status: number, type: string, body: string | Buffer, cookie?: string }}
 */
export function handleCanvas(
	start,
	{ method, path, query, body = {}, headers },
	{ share = null } = {}
) {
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
	// Geteilt: ohne Schlüssel gibt es nichts, auch nichts zu sehen. Der Link trägt ihn als ?t=, danach
	// merkt ihn der Browser als Cookie für Stylesheets, Bilder und Schreibanfragen.
	const given = query.get('t') ?? cookieOf(headers.cookie, 'zds_t');
	if (share && !same(given, share.token))
		return {
			status: 403,
			type: 'text/html; charset=utf-8',
			body: '<!doctype html><meta charset="utf-8"><title>Fläche</title><p style="font:16px system-ui;margin:48px">Der Link ist unvollständig. Bitte den ganzen Link aus „Teilen“ nehmen.</p>'
		};
	const cookie =
		share && query.get('t') ? `zds_t=${share.token}; HttpOnly; SameSite=Strict; Path=/` : undefined;
	const shared = share ? { urls: share.urls } : undefined;
	try {
		if (method === 'GET' && path === '/')
			return {
				status: 200,
				type: 'text/html; charset=utf-8',
				body: canvasPage({ ...canvasState(root, { dist: '/dist', live: true }), share: shared }),
				cookie
			};
		if (method === 'GET' && path === '/api/state')
			return json({
				...canvasState(root, { dist: '/dist', live: true }),
				share: shared,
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
		// Geteilt kommt die Seite über die Adresse im Netz: Dann zählt, dass Herkunft und Ziel gleich sind.
		// Nur geteilt, weil dort zusätzlich der Schlüssel gilt (sonst öffnete DNS-Rebinding die Tür).
		const local = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin);
		const sameHost = Boolean(share) && origin === `http://${headers.host}`;
		if (headers['x-zds-canvas'] !== '1' || (origin && !local && !sameHost))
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
			'/api/note': () => canvasNote(root, body, { author }),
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
			// Aufbau für das Figma-Plugin: nur lesen, schreibt nichts.
			'/api/figma': () => canvasFigma(root, body.frame).spec,
			'/api/remove': () => {
				const r = canvasRemove(root, body.frame, body.path, body.plan);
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

/** Wert eines Cookies. @param {string | undefined} header @param {string} name */
function cookieOf(header, name) {
	for (const part of String(header ?? '').split(';')) {
		const [k, ...v] = part.trim().split('=');
		if (k === name) return v.join('=');
	}
	return null;
}

/** Schlüssel vergleichen, ohne durch die Laufzeit etwas zu verraten. @param {string | null} a @param {string} b */
function same(a, b) {
	const x = Buffer.from(String(a ?? ''));
	const y = Buffer.from(b);
	return x.length === y.length && timingSafeEqual(x, y);
}

/** Adressen dieses Rechners im lokalen Netz (IPv4), für den geteilten Link. */
function lanAddresses() {
	return Object.values(networkInterfaces())
		.flat()
		.filter((n) => n && n.family === 'IPv4' && !n.internal)
		.map((n) => /** @type {any} */ (n).address);
}

/**
 * Server starten. Lauscht nur auf 127.0.0.1; ist der Port belegt, nimmt er den nächsten freien.
 * Mit share lauscht er im lokalen Netz und verlangt den Schlüssel aus dem geteilten Link.
 * @param {string} dir @param {{ port?: number, share?: boolean }} [opts]
 * @returns {Promise<{ url: string, port: number, close: () => void, shareUrls: string[] }>}
 */
export function serveCanvas(dir, { port = 5345, share = false } = {}) {
	const root = resolve(dir);
	if (!existsSync(join(root, 'canvas.json')))
		throw new ZdsError(
			'ERR_FILE_NOT_FOUND',
			`In „${dir}“ liegt keine Fläche (canvas.json fehlt).`,
			[{ name: `zds canvas open --folder ${dir}`, reason: 'Fläche anlegen' }]
		);
	/** @type {{ token: string, urls: string[] } | null} */
	const shared = share ? { token: randomBytes(12).toString('base64url'), urls: [] } : null;
	// Wer gerade da ist: je Seite ein Eintrag mit Name und Zeiger, nur im Speicher.
	/** @type {Map<string, any>} */
	const peers = new Map();
	/** @type {Set<{ res: import('node:http').ServerResponse, me: string }>} */
	const streams = new Set();
	const send = (/** @type {any} */ msg) => {
		const line = `data: ${JSON.stringify(msg)}\n\n`;
		for (const s of streams) s.res.write(line);
	};
	// Was CLI, MCP oder andere Seiten schreiben, kommt sofort bei allen an statt beim nächsten Nachsehen.
	let last = stamp(root);
	const watch = setInterval(() => {
		const now = stamp(root);
		if (now !== last) {
			last = now;
			send({ t: 'changed', stamp: now });
		}
	}, 1000);
	watch.unref();
	const server = createServer((req, res) => {
		const url = new URL(req.url ?? '/', 'http://127.0.0.1');
		const allowed =
			!shared ||
			same(url.searchParams.get('t') ?? cookieOf(req.headers.cookie, 'zds_t'), shared.token);
		if (url.pathname === '/api/events' && req.method === 'GET') {
			if (!allowed) return res.writeHead(403).end();
			res.writeHead(200, {
				'content-type': 'text/event-stream; charset=utf-8',
				'cache-control': 'no-store',
				connection: 'keep-alive'
			});
			const me = String(url.searchParams.get('me') ?? '').slice(0, 40);
			const stream = { res, me };
			streams.add(stream);
			res.write(`data: ${JSON.stringify({ t: 'peers', peers: [...peers.values()] })}\n\n`);
			const ping = setInterval(() => res.write(': ping\n\n'), 25_000);
			req.on('close', () => {
				clearInterval(ping);
				streams.delete(stream);
				// Seite zu: Zeiger weg, außer dieselbe Person hat die Seite noch einmal offen.
				if (me && ![...streams].some((s) => s.me === me)) {
					peers.delete(me);
					send({ t: 'leave', id: me });
				}
			});
			return;
		}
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
			if (url.pathname === '/api/presence' && req.method === 'POST') {
				const origin = String(req.headers.origin ?? '');
				if (
					!allowed ||
					req.headers['x-zds-canvas'] !== '1' ||
					(origin && origin !== `http://${req.headers.host}`)
				)
					return res.writeHead(403).end();
				const id = String(/** @type {any} */ (body).id ?? '').slice(0, 40);
				if (!id) return res.writeHead(400).end();
				if (/** @type {any} */ (body).leave) {
					peers.delete(id);
					send({ t: 'leave', id });
				} else {
					const b = /** @type {any} */ (body);
					const peer = {
						id,
						name:
							String(b.name ?? '')
								.trim()
								.slice(0, 40) || 'Gast',
						x: Number(b.x) || 0,
						y: Number(b.y) || 0,
						frame: typeof b.frame === 'string' ? b.frame.slice(0, 80) : null
					};
					peers.set(id, peer);
					send({ t: 'presence', peer });
				}
				return res.writeHead(204).end();
			}
			const out = handleCanvas(
				root,
				{
					method: req.method ?? 'GET',
					path: url.pathname,
					query: url.searchParams,
					body,
					headers: req.headers
				},
				{ share: shared }
			);
			/** @type {Record<string, string>} */
			const head = { 'content-type': out.type, 'cache-control': 'no-store' };
			if (out.cookie) head['set-cookie'] = out.cookie;
			res.writeHead(out.status, head);
			res.end(out.body);
			if (req.method === 'POST' && out.status === 200) {
				last = stamp(root);
				send({ t: 'changed', stamp: last });
			}
		});
	});
	return new Promise((done, fail) => {
		let tries = 0;
		const listen = async (/** @type {number} */ p) => {
			// Erst nachsehen, ob dort schon etwas antwortet: Auf macOS kann ein zweiter Server denselben Port
			// bekommen, und die Adresse zeigte dann auf die Fläche des ersten.
			if ((await answers(p)) && tries++ < 20) return listen(p + 1);
			server.once('error', (/** @type {any} */ e) => {
				if (e.code === 'EADDRINUSE' && tries++ < 20) listen(p + 1);
				else fail(e);
			});
			server.listen(p, shared ? '0.0.0.0' : '127.0.0.1', () => {
				if (shared)
					shared.urls = lanAddresses().map((ip) => `http://${ip}:${p}/?t=${shared.token}`);
				done({
					url: shared ? `http://127.0.0.1:${p}/?t=${shared.token}` : `http://127.0.0.1:${p}/`,
					port: p,
					shareUrls: shared?.urls ?? [],
					close: () => {
						clearInterval(watch);
						for (const s of streams) s.res.end();
						server.close();
					}
				});
			});
		};
		listen(port);
	});
}

/** Antwortet auf diesem Port schon ein Server? @param {number} port @returns {Promise<boolean>} */
function answers(port) {
	return new Promise((done) => {
		const socket = connect(port, '127.0.0.1');
		const end = (/** @type {boolean} */ yes) => {
			socket.destroy();
			done(yes);
		};
		socket.once('connect', () => end(true));
		socket.once('error', () => end(false));
		socket.setTimeout(400, () => end(false));
	});
}

/** Laufende Server je Ordner, solange dieser Prozess läuft (MCP-Server, Chat-Karte). */
const running = new Map();

/**
 * Server für einen Ordner starten oder den laufenden nehmen.
 * @param {string} dir @param {{ port?: number }} [opts]
 * @returns {Promise<{ url: string, fresh: boolean }>}
 */
export async function ensureCanvasServer(dir, { port = 5345 } = {}) {
	const root = resolve(dir);
	const fresh = !running.has(root);
	if (fresh) running.set(root, await serveCanvas(root, { port }));
	return { url: running.get(root).url, fresh };
}

/**
 * Lokale Adresse im Standardbrowser öffnen: nur http://127.0.0.1, nie etwas aus dem Netz.
 * ZDS_NO_BROWSER schaltet es ab (Tests, Rechner ohne Bildschirm).
 * @param {string} url @returns {boolean} ob ein Browser gestartet wurde
 */
export function openLocal(url) {
	if (!/^http:\/\/127\.0\.0\.1:\d+\//.test(url) || process.env.ZDS_NO_BROWSER) return false;
	const cmd =
		process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
	try {
		spawn(cmd, [url], { stdio: 'ignore', detached: true }).unref();
		return true;
	} catch {
		return false;
	}
}
