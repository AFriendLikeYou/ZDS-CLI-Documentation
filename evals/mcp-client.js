// @ts-check
/**
 * Kleiner MCP-Client für Agenten-Tests: spricht JSON-RPC über stdio mit `zds mcp` aus diesem Repo.
 * Bilder aus zds_inspect speichert er als PNG im aktuellen Ordner und nennt den Pfad.
 *
 *   node evals/mcp-client.js init | tools | resources | prompts
 *   node evals/mcp-client.js call <werkzeug> '<json>'
 *   node evals/mcp-client.js read <uri> | prompt <name> '<json>'
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../src/cli/zds.js', import.meta.url));
const [cmd, a, b] = process.argv.slice(2);
/** @type {Record<string, [string, object] | null>} */
const requests = {
	init: null,
	tools: ['tools/list', {}],
	call: ['tools/call', { name: a, arguments: b ? JSON.parse(b) : {} }],
	resources: ['resources/list', {}],
	read: ['resources/read', { uri: a }],
	prompts: ['prompts/list', {}],
	prompt: ['prompts/get', { name: a, arguments: b ? JSON.parse(b) : {} }]
};
if (!(cmd in requests)) {
	console.error(
		'Befehle: init | tools | call <werkzeug> <json> | resources | read <uri> | prompts | prompt <name> <json>'
	);
	process.exit(1);
}
const req = requests[cmd];
const child = spawn(process.execPath, [cli, 'mcp'], { stdio: ['pipe', 'pipe', 'inherit'] });
let buffer = '';
const send = (/** @type {object} */ m) => child.stdin.write(`${JSON.stringify(m)}\n`);
/** @param {unknown} x */
const done = (x) => {
	console.log(typeof x === 'string' ? x : JSON.stringify(x, null, 2));
	child.kill();
	process.exit(0);
};
child.stdout.setEncoding('utf8').on('data', (chunk) => {
	buffer += chunk;
	const lines = buffer.split('\n');
	buffer = lines.pop() ?? '';
	for (const line of lines) {
		const msg = JSON.parse(line);
		if (msg.id === 1 && !req) return done(msg.result ?? msg.error);
		if (msg.id === 1 && req) send({ jsonrpc: '2.0', id: 2, method: req[0], params: req[1] });
		if (msg.id !== 2) continue;
		if (msg.error) return done(msg.error);
		const r = msg.result;
		if (req?.[0] === 'tools/call')
			return done(
				(r.isError ? 'FEHLER: ' : '') +
					r.content
						.map((/** @type {any} */ c, /** @type {number} */ i) => {
							if (c.type !== 'image') return c.text;
							const file = `${process.cwd()}/bild-${Date.now()}-${i}.png`;
							writeFileSync(file, Buffer.from(c.data, 'base64'));
							return `Bild gespeichert (mit dem Lese-Werkzeug ansehen): ${file}`;
						})
						.join('\n')
			);
		if (req?.[0] === 'resources/read')
			return done(r.contents.map((/** @type {any} */ c) => c.text).join('\n'));
		if (req?.[0] === 'prompts/get')
			return done(r.messages.map((/** @type {any} */ m) => m.content.text).join('\n'));
		return done(r);
	}
});
send({
	jsonrpc: '2.0',
	id: 1,
	method: 'initialize',
	params: {
		protocolVersion: '2025-06-18',
		capabilities: {},
		clientInfo: { name: 'zds-eval', version: '1' }
	}
});
