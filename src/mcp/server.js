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
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createInterface } from 'node:readline';
import { DEFAULT_DETAIL, DETAILS } from '../cli/commands.js';
import * as api from '../core/api.js';
import { similar } from '../core/errors.js';
import { PACKAGE } from '../core/registry.js';

/**
 * @typedef {object} Tool
 * @property {string} name
 * @property {string} description
 * @property {object} inputSchema
 * @property {(args: any) => { text: string, data: Record<string, unknown>, images?: string[], notes?: string[] }} run  images: PNG als base64; notes: Hinweise als eigener Textteil
 */

/** @type {Tool[]} */
export const TOOLS = [
	{
		name: 'zds_list',
		description:
			'Katalog: alle Komponenten mit Status (ready = abgenommen, draft = einsetzbar mit Einschränkung, test = nur Anschauung), Zweck, anderen Namen und Verwechslungsgefahr. Zuerst lesen, wenn unklar ist, was es gibt.',
		inputSchema: { type: 'object', properties: {} },
		run: () => {
			const list = api.listComponents().filter((c) => c.status !== 'test');
			return {
				text: list
					.map(
						(c) =>
							`${c.slug} (${c.status}): ${c.summary}${c.aliases.length ? ` Auch: ${c.aliases.join(', ')}.` : ''}`
					)
					.join('\n'),
				data: { components: list }
			};
		}
	},
	{
		name: 'zds_suggest',
		description:
			'Vorauswahl für ein beschriebenes Element (Zweck, nicht Aussehen, z. B. "Meldung nach dem Speichern"): passende Komponenten und Vorlagen aus dem Katalog mit Begründung, Warnhinweisen aus „Wann nicht“ und Sicherheit. result "keine" heißt: nichts nachbauen, die Lücke nennen und nachfragen. Nur unter diesen Kandidaten vorschlagen.',
		inputSchema: {
			type: 'object',
			properties: { text: { type: 'string' }, limit: { type: 'number' } },
			required: ['text']
		},
		run: ({ text, limit }) => {
			const s = api.suggest(text, { limit });
			return {
				text: [
					`Ergebnis: ${s.result}`,
					...s.candidates.map(
						(c) =>
							`${c.kind} ${c.slug} (${c.status}, Sicherheit ${c.confidence}): ${c.reasons.join(' / ')}${c.cautions.length ? ` | Wann nicht: ${c.cautions.join(' / ')}` : ''}`
					),
					s.next
				].join('\n'),
				data: s
			};
		}
	},
	{
		name: 'zds_tokens',
		description:
			'Design-Tokens mit Ebene und Zweck (Text, Fläche, Linie, Fokus, Status, Abstand, Schriftgröße, Zeilenhöhe, Rundung). Ebene "rolle" zuerst nehmen; "palette" (Grundfarben) nur, wenn keine Rolle passt. Nie feste Werte statt Tokens.',
		inputSchema: {
			type: 'object',
			properties: { purpose: { type: 'string' }, query: { type: 'string' } }
		},
		run: ({ purpose, query }) => {
			const list = api.tokens({ purpose, query });
			return {
				text:
					list
						.map(
							(t) =>
								`${t.name} (${t.purpose}, ${t.tier}): ${t.light}${t.dark && t.dark !== t.light ? ` / dunkel ${t.dark}` : ''}`
						)
						.join('\n') || 'Keine Tokens.',
				data: { tokens: list }
			};
		}
	},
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
				slug: { type: 'string', description: 'Komponente, z. B. button' },
				values: {
					type: 'object',
					description:
						'Eigenschaften mit Wert, z. B. {"variant": "primary", "label": "Speichern"}. Namen und erlaubte Werte stehen in zds_component. Entspricht --set in der CLI.'
				},
				state: { type: 'string', description: 'Zustand, z. B. disabled' }
			},
			required: ['slug']
		},
		run: ({ slug, values = {}, state }) => {
			const html = api.render(slug, values, { state });
			const kept = api.keptDefaults(slug, values);
			return {
				text: html,
				// Hinweis getrennt und als HTML-Kommentar: Wer die Antwort komplett einfügt, zeigt ihn nicht an.
				notes: kept.length
					? [
							`<!-- zds: Noch Vorgabetext, in values ersetzen, wenn er nicht passt: ${kept.map((k) => `${k.key}="${k.value}"`).join(', ')} -->`
						]
					: [],
				data: { slug, html, keptDefaults: kept }
			};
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
			'Icons aus @zeitonline/icons: ohne name eine Liste (optional group), mit name das Markup wie auf zeit.de und die SVG-Datei. label macht es bedeutungstragend. sprite: Liste der Namen, die die Seite nutzt; liefert das Sprite nur mit diesen Icons zum Einfügen am Anfang von <body>.',
		inputSchema: {
			type: 'object',
			properties: {
				name: { type: 'string' },
				group: { type: 'string' },
				label: { type: 'string' },
				sprite: {
					type: 'array',
					items: { type: 'string' },
					description: 'z. B. ["bookmark", "comment"]'
				}
			}
		},
		run: ({ name, group, label, sprite }) => {
			if (sprite?.length) {
				const svg = api.iconSprite({ names: sprite });
				return { text: svg, data: { svg } };
			}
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
			'HTML (oder CSS) gegen die ZDS-Regeln prüfen. Liefert Befunde mit Zeile, Regel und Vorschlag. Nach jedem Bauen aufrufen; Fehler beheben, Warnungen nur mit Begründung stehen lassen (zds-ignore <regel> – Grund). type "css" für Stylesheets.',
		inputSchema: {
			type: 'object',
			properties: {
				html: { type: 'string', description: 'Der Inhalt der Datei: HTML oder CSS' },
				type: {
					type: 'string',
					enum: ['html', 'css'],
					description: 'Dateiart; ohne Angabe geraten (Regeln ohne Tag gelten als CSS)'
				}
			},
			required: ['html']
		},
		run: ({ html, type }) => {
			const result = api.check(html, { type });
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
	},
	{
		name: 'zds_inspect',
		description:
			'Seite ansehen: öffnet HTML in Chrome bei 360 und 1280 px, meldet seitlichen Überlauf mit den Elementen, die ihn verursachen, und liefert Bildschirmfotos zum Ansehen. Nach zds_check aufrufen; was nicht angesehen wurde, ist ungeprüft.',
		inputSchema: {
			type: 'object',
			properties: {
				html: { type: 'string', description: 'Die ganze Seite als HTML' },
				widths: {
					type: 'array',
					items: { type: 'number' },
					description: 'Breiten in px, Vorgabe [360, 1280]'
				},
				images: { type: 'boolean', description: 'Bildschirmfotos mitschicken (Vorgabe true)' }
			},
			required: ['html']
		},
		run: ({ html, widths, images = true }) => {
			const r = api.inspect(html, { widths });
			return {
				text: [
					...r.views.map(
						(v) => `${v.width} px: ${v.overflow ? `läuft über (${v.pageWidth} px)` : 'passt'}`
					),
					...r.findings.map((f) => `${f.message} → ${f.suggestion}`),
					r.houseFonts ? '' : 'Hausschriften nicht geladen: Die Bilder zeigen Systemschrift.',
					'Bilder ansehen: Reihenfolge, Hauptaktion, nichts abgeschnitten?'
				]
					.filter(Boolean)
					.join('\n'),
				data: { ok: r.ok, findings: r.findings, views: r.views },
				images: images
					? r.views
							.filter((v) => v.png)
							.map((v) => readFileSync(/** @type {string} */ (v.png)).toString('base64'))
					: []
			};
		}
	},
	{
		name: 'zds_gap',
		description:
			'Eintrag für die Liste der Lücken (ein Element, für das es keinen Baustein gibt), mit den nächsten Kandidaten und einer bekannten Lücke, falls die Redaktion sie benennt. Schreibt nichts: Den Text legt der Assistent erst ab, wenn die Person es will.',
		inputSchema: {
			type: 'object',
			properties: { element: { type: 'string' }, context: { type: 'string' } },
			required: ['element']
		},
		run: ({ element, context }) => {
			const g = api.gapEntry(element, { context });
			return { text: g.markdown, data: g };
		}
	}
];

/**
 * Die Agenten-Aufträge nennen CLI-Befehle. Über MCP heißen sie wie die Werkzeuge; diese Zeile
 * steht vor jedem Auftrag, der über den Server kommt.
 */
const VIA_MCP =
	'Über diesen MCP-Server heißen die CLI-Befehle in diesen Texten so: `zds suggest` → zds_suggest, `zds search` → zds_search, `zds component <slug> --detail brief` → zds_component (detail "brief"), `zds render` → zds_render, `zds check` → zds_check (type "css" für Stylesheets), `zds tokens` → zds_tokens, `zds gap` → zds_gap. `zds inspect` → zds_inspect (Ansicht bei 360 und 1280 px mit Bildern). `zds preview` gibt es hier nicht.';

/**
 * Angaben gegen das Schema prüfen: Unbekannte Namen (etwa `set` statt `values`) und fehlende
 * Pflichtangaben sind ein Fehler. Sonst baut ein Agent still mit den Vorgaben weiter.
 * @param {Tool} tool @param {Record<string, unknown>} args
 */
function checkArguments(tool, args) {
	const schema = /** @type {{ properties?: Record<string, unknown>, required?: string[] }} */ (
		tool.inputSchema
	);
	const known = Object.keys(schema.properties ?? {});
	for (const key of Object.keys(args))
		if (!known.includes(key))
			throw new api.ZdsError(
				'ERR_UNKNOWN_ARGUMENT',
				`${tool.name} kennt die Angabe "${key}" nicht (bekannt: ${known.join(', ') || 'keine'}).`,
				similar(key, known).length
					? similar(key, known)
					: known.map((name) => ({ name, reason: 'bekannte Angabe' }))
			);
	for (const key of schema.required ?? [])
		if (args[key] === undefined || args[key] === '')
			throw new api.ZdsError('ERR_NO_INPUT', `${tool.name} braucht die Angabe "${key}".`);
}

/** Alle Werkzeuge lesen nur; keins schreibt Dateien oder ändert etwas. */
const ANNOTATIONS = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };

/**
 * Anleitung, die jeder Assistent beim Verbinden bekommt: das Kurzverzeichnis (immer im Blick, wie
 * Vercels Messung empfiehlt) und die Regeln, die nie fehlen dürfen. Die ausführliche Anleitung
 * steht als Resource zds://guide bereit.
 */
function instructions() {
	return [
		`ZEIT-Designsystem (${PACKAGE.name} ${PACKAGE.version}). Nichts erfinden: nur Komponenten, Eigenschaften, Werte und Tokens aus diesem Server.`,
		'Ablauf: Unklar, was passt → zds_suggest (Zweck beschreiben) oder zds_search. Vor dem Bauen zds_component lesen. Markup nur über zds_render. Danach zds_check; Fehler beheben. Dann zds_inspect: Überlauf beheben und die Bilder ansehen.',
		'Passt nichts: nicht nachbauen, sondern die Lücke nennen und die Person fragen. Varianten wählen, Komponenten nie per eigenem CSS umgestalten; eigenes CSS nur zum Platzieren (Abstand, Raster) und nur mit Tokens (zds_tokens).',
		'Was nicht ausgeführt oder angesehen wurde, heißt „ungeprüft“. Ausführliche Anleitung: Resource zds://guide. Arbeitsaufträge: Prompts zds-bauen, zds-vorschlagen, zds-pruefen.',
		VIA_MCP,
		'',
		api.index({ run: 'npx --no-install zds' })
	].join('\n');
}

/** Resources: lange Texte, die ein Assistent bei Bedarf liest. */
function resources() {
	return [
		{
			uri: 'zds://guide',
			name: 'Anleitung für Assistenten',
			mimeType: 'text/markdown',
			text: () => `${VIA_MCP}\n\n${api.guide({ run: 'npx --no-install zds' })}`
		},
		{
			uri: 'zds://icons-sprite',
			name: 'Icon-Sprite (einmal an den Anfang von <body>)',
			mimeType: 'image/svg+xml',
			text: () => api.iconSprite()
		},
		{
			uri: 'zds://index',
			name: 'Kurzverzeichnis aller Bausteine',
			mimeType: 'text/markdown',
			text: () => api.index({ run: 'npx --no-install zds' })
		},
		...api.agents({ run: 'zds' }).map((a) => ({
			uri: `zds://agents/${a.name}`,
			name: a.title,
			mimeType: 'text/markdown',
			text: () => `${VIA_MCP}\n\n${a.body}`
		}))
	];
}

/** Prompts: fertige Arbeitsaufträge. Die Agenten-Aufträge sind dieselben wie in `zds agents`. */
function prompts() {
	const agents = api.agents({ run: 'zds' });
	const pick = (/** @type {string} */ name) =>
		`${VIA_MCP}\n\n${agents.find((a) => a.name === name)?.body ?? ''}`;
	return [
		{
			name: 'zds-bauen',
			description: 'Layout oder Seite nach den Regeln des Designsystems bauen, nichts erfinden.',
			arguments: [{ name: 'auftrag', description: 'Was gebaut werden soll', required: true }],
			text: (/** @type {Record<string, string>} */ a) =>
				`Auftrag: ${a.auftrag}\n\nBau nur mit Bausteinen aus diesem Server. Ablauf: je Element zds_suggest, dann zds_component (detail "brief"), Markup nur aus zds_render, eigenes CSS nur zum Platzieren und nur mit Tokens aus zds_tokens. Passt nichts, nenn die Lücke (zds_gap) und frag nach, statt nachzubauen. Am Ende zds_check und zds_inspect (Bilder ansehen), dann ein ehrlicher Bericht: geprüft / ungeprüft. Die ausführliche Anleitung steht in der Resource zds://guide.`
		},
		{
			name: 'zds-vorschlagen',
			description:
				'Entwurf, Wireframe oder Aufgabe in Vorschläge aus dem Designsystem übersetzen. Schlägt nur vor und fragt.',
			arguments: [
				{
					name: 'entwurf',
					description: 'Beschreibung, Link oder Elemente des Entwurfs',
					required: true
				}
			],
			text: (/** @type {Record<string, string>} */ a) =>
				`${pick('zds-co-designer')}\n\n---\n\nEntwurf: ${a.entwurf ?? ''}`
		},
		{
			name: 'zds-pruefen',
			description:
				'Gebautes gegen das Designsystem prüfen (Kontroll-Agent). Ändert nichts, berichtet.',
			arguments: [
				{ name: 'dateien', description: 'Welche Dateien oder welches Markup', required: true }
			],
			text: (/** @type {Record<string, string>} */ a) =>
				`${pick('zds-pruefer')}\n\n---\n\nZu prüfen: ${a.dateien ?? ''}`
		}
	];
}

/** Protokollversionen, die dieser Server spricht; die neueste ist die Vorgabe. */
const PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];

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
				protocolVersion: PROTOCOLS.includes(msg.params?.protocolVersion)
					? msg.params.protocolVersion
					: PROTOCOLS[0],
				capabilities: { tools: {}, resources: {}, prompts: {} },
				serverInfo: { name: 'zds', version: PACKAGE.version },
				instructions: instructions()
			});
		case 'ping':
			return reply({});
		case 'tools/list':
			return reply({
				tools: TOOLS.map(({ name, description, inputSchema }) => ({
					name,
					description,
					inputSchema: { ...inputSchema, additionalProperties: false },
					annotations: ANNOTATIONS
				}))
			});
		case 'resources/list':
			return reply({
				resources: resources().map(({ uri, name, mimeType }) => ({ uri, name, mimeType }))
			});
		case 'resources/templates/list':
			return reply({ resourceTemplates: [] });
		case 'resources/read': {
			const res = resources().find((x) => x.uri === msg.params?.uri);
			if (!res) return error(-32602, `Unbekannte Resource: ${msg.params?.uri}`);
			return reply({ contents: [{ uri: res.uri, mimeType: res.mimeType, text: res.text() }] });
		}
		case 'prompts/list':
			return reply({
				prompts: prompts().map(({ name, description, arguments: args }) => ({
					name,
					description,
					arguments: args
				}))
			});
		case 'prompts/get': {
			const p = prompts().find((x) => x.name === msg.params?.name);
			if (!p) return error(-32602, `Unbekannter Prompt: ${msg.params?.name}`);
			const given = msg.params?.arguments ?? {};
			const missing = p.arguments.filter((a) => a.required && !String(given[a.name] ?? '').trim());
			if (missing.length)
				return error(-32602, `Angabe fehlt: ${missing.map((a) => a.name).join(', ')}`);
			return reply({
				description: p.description,
				messages: [
					{ role: 'user', content: { type: 'text', text: p.text(msg.params?.arguments ?? {}) } }
				]
			});
		}
		case 'tools/call': {
			const tool = TOOLS.find((t) => t.name === msg.params?.name);
			if (!tool) return error(-32602, `Unbekanntes Tool: ${msg.params?.name}`);
			try {
				const args = msg.params?.arguments ?? {};
				checkArguments(tool, args);
				const { text, data, images = [], notes = [] } = tool.run(args);
				// Version in jedem Ergebnis: Agenten sehen, gegen welchen Stand sie gearbeitet haben.
				return reply({
					content: [
						{ type: 'text', text },
						...images.map((png) => ({ type: 'image', data: png, mimeType: 'image/png' })),
						...notes.map((note) => ({ type: 'text', text: note }))
					],
					structuredContent: { ...data, zdsVersion: PACKAGE.version }
				});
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
