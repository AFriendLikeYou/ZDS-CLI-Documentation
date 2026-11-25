// @ts-check
/**
 * MCP-Server über stdio (JSON-RPC 2.0, eine Nachricht pro Zeile). Läuft LOKAL
 * gegen die installierte Paketversion: kein Host, kein Login, keine
 * Versionsdrift zwischen Doku und Code. Die Tools sind die API-Funktionen.
 *
 *   claude mcp add zds -- npx zds mcp
 *
 * Zusätzlich über HTTP (startHttp, `zds mcp --http`) für Assistenten ohne Zugriff auf den Rechner.
 */
import { createServer } from 'node:http';
import { createInterface } from 'node:readline';
import { DEFAULT_DETAIL, DETAILS } from '../cli/commands.js';
import * as api from '../core/api.js';
import { PACKAGE } from '../core/registry.js';

/**
 * @typedef {object} Tool
 * @property {string} name
 * @property {string} description
 * @property {object} inputSchema
 * @property {(args: any) => { text: string, data: Record<string, unknown> }} run
 */

/** @type {Tool[]} */
export const TOOLS = [
	{
		name: 'zds_search',
		description: 'Komponenten und Templates des ZEIT-Designsystems nach Stichwort finden.',
		inputSchema: {
			type: 'object',
			properties: { query: { type: 'string' }, limit: { type: 'number' } },
			required: ['query']
		},
		run: ({ query, limit }) => {
			const results = api.search(query, { limit });
			return {
				text:
					results.map((r) => `${r.kind} ${r.name}: ${r.summary}`).join('\n') || 'Keine Treffer.',
				data: { results }
			};
		}
	},
	{
		name: 'zds_component',
		description:
			'Doku einer Komponente. detail: brief (passt sie? Wann verwenden/nicht, Eigenschaften), compact (Vorgabe: dazu Beispiele, Regeln, Barrierefreiheit, Hinweise zum Einbauen), full (dazu Tokens, Anatomie, Herkunft).',
		inputSchema: {
			type: 'object',
			properties: {
				slug: { type: 'string' },
				detail: { type: 'string', enum: [...DETAILS], default: DEFAULT_DETAIL }
			},
			required: ['slug']
		},
		run: ({ slug, detail = DEFAULT_DETAIL }) => ({
			text: api.componentDoc(slug, { detail }),
			data: api.component(slug, { detail })
		})
	},
	{
		name: 'zds_render',
		description: 'Fertiges, gültiges Markup einer Komponente mit gesetzten Eigenschaften.',
		inputSchema: {
			type: 'object',
			properties: {
				slug: { type: 'string' },
				values: { type: 'object' },
				state: { type: 'string' }
			},
			required: ['slug']
		},
		run: ({ slug, values = {}, state }) => {
			const html = api.render(slug, values, { state });
			return { text: html, data: { slug, html } };
		}
	},
	{
		name: 'zds_docs',
		description: 'Leitfäden der Redaktion (z. B. Accessibility Basics). Ohne slug: Liste.',
		inputSchema: { type: 'object', properties: { slug: { type: 'string' } } },
		run: ({ slug }) => {
			if (!slug) {
				const docs = api.listDocs();
				return {
					text: docs.map((d) => `${d.slug}: ${d.title} — ${d.summary}`).join('\n'),
					data: { docs }
				};
			}
			const d = api.docs(slug);
			return { text: `# ${d.title}\n\n${d.body}`, data: d };
		}
	},
	{
		name: 'zds_icon',
		description:
			'Icons aus @zeitonline/icons: ohne name eine Liste (optional group), mit name das Markup wie auf zeit.de und die SVG-Datei. label macht es bedeutungstragend.',
		inputSchema: {
			type: 'object',
			properties: { name: { type: 'string' }, group: { type: 'string' }, label: { type: 'string' } }
		},
		run: ({ name, group, label }) => {
			if (!name) {
				const icons = api.listIcons({ group });
				return {
					text: icons.map((i) => `${i.group} ${i.name}: ${i.title}`).join('\n'),
					data: { icons }
				};
			}
			const i = api.icon(name, { group, label });
			return { text: `${i.markup}\n\nSVG-Datei (${i.file}):\n${i.svg}`, data: i };
		}
	},
	{
		name: 'zds_template',
		description: 'Seitenbaustein aus mehreren Komponenten. Ohne name: Liste der Templates.',
		inputSchema: { type: 'object', properties: { name: { type: 'string' } } },
		run: ({ name }) => {
			if (!name) {
				const templates = api.listTemplates();
				return {
					text: templates.map((t) => `${t.name}: ${t.description}`).join('\n'),
					data: { templates }
				};
			}
			const t = api.template(name);
			return { text: t.html, data: t };
		}
	},
	{
		name: 'zds_check',
		description:
			'HTML gegen die ZDS-Regeln prüfen. Liefert Befunde mit Zeile, Regel und Vorschlag.',
		inputSchema: { type: 'object', properties: { html: { type: 'string' } }, required: ['html'] },
		run: ({ html }) => {
			const result = api.check(html);
			const text = result.findings.length
				? result.findings
						.map(
							(f) =>
								`Zeile ${f.line ?? '?'} ${f.level} ${f.rule}: ${f.message}${f.suggestion ? ` → ${f.suggestion}` : ''}`
						)
						.join('\n')
				: 'Keine Befunde.';
			return { text, data: result };
		}
	}
];

const INSTRUCTIONS =
	'ZEIT-Designsystem. Vor dem Schreiben von Markup zds_component lesen oder zds_render nutzen; danach mit zds_check prüfen. Klassen folgen .z-<komponente>, .z-<komponente>__<teil>, .z-<komponente>--<variante>.';

/**
 * Eine JSON-RPC-Nachricht beantworten. Pur und ohne I/O, damit testbar.
 * @param {any} msg
 * @returns {object | null} Antwort, oder null bei Notifications
 */
export function handle(msg) {
	const reply = (/** @type {object} */ result) => ({ jsonrpc: '2.0', id: msg.id, result });
	const error = (/** @type {number} */ code, /** @type {string} */ message) => ({
		jsonrpc: '2.0',
		id: msg.id ?? null,
		error: { code, message }
	});
	if (msg?.jsonrpc !== '2.0' || typeof msg.method !== 'string')
		return error(-32600, 'Invalid Request');
	if (msg.id === undefined) return null;
	switch (msg.method) {
		case 'initialize':
			return reply({
				protocolVersion: msg.params?.protocolVersion ?? '2025-06-18',
				capabilities: { tools: {} },
				serverInfo: { name: 'zds', version: PACKAGE.version },
				instructions: INSTRUCTIONS
			});
		case 'ping':
			return reply({});
		case 'tools/list':
			return reply({
				tools: TOOLS.map(({ name, description, inputSchema }) => ({
					name,
					description,
					inputSchema
				}))
			});
		case 'tools/call': {
			const tool = TOOLS.find((t) => t.name === msg.params?.name);
			if (!tool) return error(-32602, `Unbekanntes Tool: ${msg.params?.name}`);
			try {
				const { text, data } = tool.run(msg.params?.arguments ?? {});
				return reply({ content: [{ type: 'text', text }], structuredContent: data });
			} catch (err) {
				const e = err instanceof api.ZdsError ? err : new api.ZdsError('ERR_INTERNAL', String(err));
				return reply({
					isError: true,
					content: [
						{
							type: 'text',
							text: `${e.code}: ${e.message}${e.suggestions.length ? ` Meinten Sie: ${e.suggestions.map((s) => s.name).join(', ')}?` : ''}`
						}
					],
					structuredContent: { error: e.message, code: e.code, suggestions: e.suggestions }
				});
			}
		}
		default:
			return error(-32601, `Method not found: ${msg.method}`);
	}
}

export function start() {
	const rl = createInterface({ input: process.stdin });
	rl.on('line', (line) => {
		if (!line.trim()) return;
		let msg;
		try {
			msg = JSON.parse(line);
		} catch {
			process.stdout.write(
				`${JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } })}\n`
			);
			return;
		}
		const res = handle(msg);
		if (res) process.stdout.write(`${JSON.stringify(res)}\n`);
	});
}

/**
 * Derselbe Server über HTTP („Streamable HTTP“, ohne Sitzungen): eine JSON-RPC-Nachricht je
 * POST auf /mcp, die Antwort als JSON. Damit können sich Assistenten verbinden, die keine
 * Befehle auf dem Rechner ausführen (Langdock, Claude im Chat) — sobald der Dienst irgendwo
 * erreichbar läuft.
 *
 * Prototyp: Er lauscht nur auf dem eigenen Rechner und hat keine Anmeldung. Vor einem Betrieb
 * im Netz braucht er Zugangsschutz (Anmeldung oder Schlüssel) — siehe ÜBERGABE.md.
 *
 * @param {{ port?: number, host?: string, allowedOrigins?: string[] }} [opts]
 *   allowedOrigins: Herkünfte, die aus einem Browser heraus zugreifen dürfen. Anfragen ohne
 *   Origin (Server zu Server, curl) sind immer erlaubt.
 */
export function startHttp({ port = 5340, host = '127.0.0.1', allowedOrigins = [] } = {}) {
	const MAX_BODY = 1_000_000;
	/** @param {import('node:http').ServerResponse} res @param {number} status @param {unknown} [body] @param {Record<string, string>} [headers] */
	const send = (res, status, body, headers = {}) => {
		const text = body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body);
		res.writeHead(status, {
			'content-type': typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json',
			...headers
		});
		res.end(text);
	};
	const rpcError = (/** @type {number} */ code, /** @type {string} */ message) => ({
		jsonrpc: '2.0',
		id: null,
		error: { code, message }
	});

	const server = createServer((req, res) => {
		const path = (req.url ?? '/').split('?')[0];
		if (path === '/' && req.method === 'GET')
			return send(res, 200, `ZDS ${PACKAGE.version} — MCP über HTTP: POST /mcp\n`);
		if (path !== '/mcp')
			return send(res, 404, 'Nicht gefunden. Der MCP-Zugang liegt unter /mcp.\n');

		// Schutz vor fremden Webseiten, die den lokalen Dienst aus dem Browser ansprechen wollen.
		const origin = req.headers.origin;
		if (
			origin &&
			!/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin) &&
			!allowedOrigins.includes(origin)
		)
			return send(res, 403, rpcError(-32000, 'Herkunft nicht erlaubt.'));
		// Es gibt keinen Ereignis-Strom vom Server: nur POST.
		if (req.method !== 'POST')
			return send(res, 405, rpcError(-32000, 'Nur POST.'), { allow: 'POST' });

		let size = 0;
		/** @type {Buffer[]} */
		const chunks = [];
		req.on('data', (chunk) => {
			size += chunk.length;
			if (size > MAX_BODY) {
				send(res, 413, rpcError(-32000, 'Nachricht zu groß.'));
				req.destroy();
				return;
			}
			chunks.push(chunk);
		});
		req.on('end', () => {
			if (res.writableEnded) return;
			let msg;
			try {
				msg = JSON.parse(Buffer.concat(chunks).toString('utf8'));
			} catch {
				return send(res, 400, rpcError(-32700, 'Parse error'));
			}
			const replies = (Array.isArray(msg) ? msg : [msg]).map(handle).filter(Boolean);
			// Nur Benachrichtigungen: angenommen, nichts zu antworten.
			if (!replies.length) return send(res, 202);
			send(res, 200, Array.isArray(msg) ? replies : replies[0]);
		});
	});
	server.listen(port, host);
	return server;
}
