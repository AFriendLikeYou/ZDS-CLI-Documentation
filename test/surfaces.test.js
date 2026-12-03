import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as api from '../src/core/api.js';
import { findChrome } from '../src/core/inspect.js';
import { COMPONENTS } from '../src/core/registry.js';
import { handle, startHttp } from '../src/mcp/server.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CLI = join(ROOT, 'src', 'cli', 'zds.js');
const zds = (/** @type {string[]} */ args, input) =>
	execFileSync('node', [CLI, ...args], { encoding: 'utf8', input });

test('CLI: JSON-Umschlag { type, data } und Fehler-Umschlag', () => {
	const ok = JSON.parse(zds(['component', 'button', '--detail', 'brief', '--json']));
	assert.equal(ok.type, 'component');
	assert.equal(ok.data.slug, 'button');
	try {
		zds(['component', 'buton', '--json']);
		assert.fail('hätte scheitern müssen');
	} catch (err) {
		const body = JSON.parse(err.stdout);
		assert.equal(err.status, 1);
		assert.equal(body.code, 'ERR_UNKNOWN_COMPONENT');
		assert.equal(body.suggestions[0].name, 'button');
	}
});

test('CLI: preview schreibt eine Seite mit allen Elementen und öffnet nichts bei --no-open', () => {
	const file = join(mkdtempSync(join(tmpdir(), 'zds-test-')), 'vorschau.html');
	const result = JSON.parse(
		zds([
			'preview',
			'button',
			'--set',
			'variant=primary',
			'--set',
			'label=Speichern',
			'--and',
			'button label="Nicht jetzt"',
			'--no-open',
			'--no-shot',
			'--out',
			file,
			'--json'
		])
	);
	assert.equal(result.type, 'preview');
	assert.equal(result.data.opened, false);
	assert.deepEqual(result.data.items, [
		'zds render button --set variant=primary --set label=Speichern',
		'zds render button --set label=Nicht jetzt'
	]);
	const page = readFileSync(file, 'utf8');
	assert.match(page, /z-button--primary[^>]*>Speichern</);
	assert.match(page, />Nicht jetzt</);
	assert.match(page, /zds-stage--light/);
});

test('CLI: render mit --set und --state', () => {
	assert.equal(
		zds(['render', 'button', '--set', 'variant=zplus', '--set', 'label=Z+ lesen']).trim(),
		'<button type="button" class="z-button z-button--zplus">Z+ lesen</button>'
	);
	assert.match(zds(['render', 'accordion', '--state', 'open']), /aria-expanded="true"/);
});

test('CLI: check über stdin, Exit-Code 1 bei Fehlern', () => {
	assert.match(zds(['check', '-'], '<button type="button" class="z-button">ok</button>'), /ok/);
	try {
		zds(['check', '-'], '<a class="z-button" href="#" disabled>x</a>');
		assert.fail('hätte scheitern müssen');
	} catch (err) {
		assert.equal(err.status, 1);
		assert.match(err.stdout, /button\/link-disabled/);
	}
});

test('CLI: add kopiert und überschreibt nicht ungefragt', () => {
	const dir = mkdtempSync(join(tmpdir(), 'zds-add-'));
	try {
		zds(['add', 'accordion', '--dir', dir]);
		assert.ok(existsSync(join(dir, 'accordion', 'accordion.css')));
		assert.ok(existsSync(join(dir, 'accordion', 'accordion.js')));
		assert.throws(
			() => zds(['add', 'accordion', '--dir', dir, '--json']),
			(err) => JSON.parse(err.stdout).code === 'ERR_FILE_EXISTS'
		);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('MCP: handle() — initialize, tools/list, tools/call, Fehler als isError', () => {
	const init = handle({
		jsonrpc: '2.0',
		id: 1,
		method: 'initialize',
		params: { protocolVersion: '2025-06-18' }
	});
	assert.equal(init.result.serverInfo.name, 'zds');
	assert.equal(handle({ jsonrpc: '2.0', method: 'notifications/initialized' }), null);
	const list = handle({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
	assert.deepEqual(
		list.result.tools.map((t) => t.name),
		[
			'zds_list',
			'zds_suggest',
			'zds_tokens',
			'zds_search',
			'zds_component',
			'zds_render',
			'zds_docs',
			'zds_icon',
			'zds_build',
			'zds_template',
			'zds_guide',
			'zds_canvas',
			'zds_manifest',
			'zds_check',
			'zds_usage',
			'zds_inspect',
			'zds_imagine',
			'zds_gap',
			'zds_preview',
			'zds_preview_app',
			'zds_canvas_show',
			'zds_canvas_app'
		]
	);
	const call = handle({
		jsonrpc: '2.0',
		id: 3,
		method: 'tools/call',
		params: { name: 'zds_render', arguments: { slug: 'button', values: { variant: 'primary' } } }
	});
	assert.match(call.result.content[0].text, /z-button--primary/);
	const bad = handle({
		jsonrpc: '2.0',
		id: 4,
		method: 'tools/call',
		params: { name: 'zds_component', arguments: { slug: 'akkordeon' } }
	});
	assert.equal(bad.result.isError, true);
	assert.equal(bad.result.structuredContent.code, 'ERR_UNKNOWN_COMPONENT');
});

test('CLI und MCP: Leitfäden der Redaktion', () => {
	assert.match(zds(['docs', '--list']), /a11y-basics/);
	assert.match(zds(['docs', 'a11y-basics']), /^# Accessibility Basics/);
	const doc = handle({
		jsonrpc: '2.0',
		id: 9,
		method: 'tools/call',
		params: { name: 'zds_docs', arguments: { slug: 'a11y-basics' } }
	});
	assert.match(doc.result.content[0].text, /Die 5 Grundfragen/);
	const bad = handle({
		jsonrpc: '2.0',
		id: 10,
		method: 'tools/call',
		params: { name: 'zds_docs', arguments: { slug: 'a11y' } }
	});
	assert.equal(bad.result.structuredContent.code, 'ERR_UNKNOWN_DOC');
	assert.equal(bad.result.structuredContent.suggestions[0].name, 'a11y-basics');
});

test('MCP: echter stdio-Durchlauf über `zds mcp`', async () => {
	const child = spawn('node', [CLI, 'mcp'], { stdio: ['pipe', 'pipe', 'inherit'] });
	const lines = [];
	let buffer = '';
	child.stdout.setEncoding('utf8').on('data', (chunk) => {
		// Lange Antworten kommen in mehreren Stücken: erst bei Zeilenende auswerten.
		buffer += chunk;
		const parts = buffer.split('\n');
		buffer = parts.pop() ?? '';
		lines.push(...parts.filter(Boolean));
	});
	child.stdin.write(
		`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} })}\n`
	);
	child.stdin.write(
		`${JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'zds_check', arguments: { html: '<form><button class="z-button">x</button></form>' } } })}\n`
	);
	// Warten, bis beide Antworten da sind — der Start dauert je nach Rechner und Last bis zu einigen zehn Sekunden.
	const deadline = Date.now() + 30_000;
	while (lines.length < 2 && Date.now() < deadline)
		await new Promise((resolve) => setTimeout(resolve, 50));
	child.kill();
	const replies = lines.map((l) => JSON.parse(l));
	assert.equal(replies[0].result.serverInfo.name, 'zds');
	assert.match(replies[1].result.content[0].text, /button\/type/);
});

test('Build: alle Artefakte aus den Definitionen', () => {
	const out = mkdtempSync(join(tmpdir(), 'zds-build-'));
	try {
		execFileSync('node', [join(ROOT, 'scripts', 'build.js'), out]);
		for (const f of [
			'tokens.css',
			'zds.css',
			'zds-forced-states.css',
			'stage-themes.css',
			'behaviors.js',
			'manifest.json',
			'llms.txt',
			'AGENTS.md',
			'md/button.md',
			'figma/button.figma.js'
		])
			assert.ok(existsSync(join(out, f)), `fehlt: ${f}`);
		assert.ok(
			!existsSync(join(out, 'figma', 'accordion.figma.js')),
			'Accordion hat kein Figma-Gegenstück'
		);
		const manifest = JSON.parse(readFileSync(join(out, 'manifest.json'), 'utf8'));
		assert.equal(manifest.components.length, COMPONENTS.size);
		assert.equal(manifest.tokens.count, 78);
		assert.equal(manifest.icons.count, 95);
		for (const f of ['icons.json', 'icons-sprite.svg', 'icons/core/18/bookmark.svg'])
			assert.ok(existsSync(join(out, f)), `fehlt: ${f}`);
		assert.ok(manifest.components.every((c) => c.doc.startsWith(`# ${c.name}`)));
		const connect = readFileSync(join(out, 'figma', 'button.figma.js'), 'utf8');
		assert.match(
			connect,
			/figma\.enum\("Type", \{ "Secondary": "", "Primary": " z-button--primary", "Premium": " z-button--zplus" \}\)/
		);
		assert.match(connect, /figma\.string\("Button Text"\)/);
		// Platzhalter einmal ersetzt — kein „z-button$default“ mehr.
		assert.ok(connect.includes('class="z-button${variant}">${label}</button>'), connect);
		assert.match(connect, /Geprüft gegen die Figma-Momentaufnahme vom 2026-07-25/);
	} finally {
		rmSync(out, { recursive: true, force: true });
	}
});

test('MCP über HTTP: dieselben Werkzeuge, nur POST, fremde Herkunft abgewiesen', async () => {
	const server = startHttp({ port: 0 });
	await new Promise((resolve) => server.once('listening', resolve));
	const { port } = /** @type {import('node:net').AddressInfo} */ (server.address());
	const url = `http://127.0.0.1:${port}/mcp`;
	/** @param {unknown} body @param {Record<string, string>} [headers] */
	const post = (body, headers = {}) =>
		fetch(url, {
			method: 'POST',
			headers: {
				'content-type': 'application/json',
				accept: 'application/json, text/event-stream',
				...headers
			},
			body: JSON.stringify(body)
		});
	try {
		const init = await (
			await post({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} })
		).json();
		assert.equal(init.result.serverInfo.name, 'zds');
		const list = await (await post({ jsonrpc: '2.0', id: 2, method: 'tools/list' })).json();
		assert.ok(
			list.result.tools.some((/** @type {{ name: string }} */ t) => t.name === 'zds_check')
		);
		const call = await (
			await post({
				jsonrpc: '2.0',
				id: 3,
				method: 'tools/call',
				params: {
					name: 'zds_render',
					arguments: { slug: 'button', values: { variant: 'primary' } }
				}
			})
		).json();
		assert.match(call.result.content[0].text, /z-button--primary/);
		assert.equal((await post({ jsonrpc: '2.0', method: 'notifications/initialized' })).status, 202);
		assert.equal((await fetch(url)).status, 405);
		assert.equal(
			(await post({ jsonrpc: '2.0', id: 4, method: 'ping' }, { origin: 'https://fremd.example' }))
				.status,
			403
		);
		assert.equal((await fetch(url, { method: 'POST', body: '{kaputt' })).status, 400);
	} finally {
		server.close();
	}
});

test('MCP: Anleitung ohne Namensliste, Resources, Prompts, Version in Ergebnissen', () => {
	const init = handle({
		jsonrpc: '2.0',
		id: 1,
		method: 'initialize',
		params: { protocolVersion: '1999-01-01' }
	});
	// Unbekannte Version: der Server antwortet mit seiner neuesten.
	assert.equal(init.result.protocolVersion, '2025-11-25');
	assert.match(init.result.instructions, /Nichts erfinden/);
	// Seit 30.11. ohne Namensliste und ohne Zuordnung CLI → Werkzeug: beides liefern zds_list und zds_guide.
	assert.doesNotMatch(init.result.instructions, /toast-message|`zds list` →|Nur in der CLI/);
	assert.match(init.result.instructions, /zds_list/);
	assert.ok(init.result.capabilities.prompts && init.result.capabilities.resources);
	const tools = handle({ jsonrpc: '2.0', id: 2, method: 'tools/list' }).result.tools;
	// render und template schreiben (mit file eine .html-Datei im Projekt), inspect startet Chrome und
	// schreibt Bilder, preview zeigt eine Oberfläche; alle anderen lesen nur.
	const acting = [
		'zds_render',
		'zds_template',
		'zds_inspect',
		'zds_preview',
		'zds_canvas',
		'zds_canvas_show',
		'zds_canvas_app'
	];
	assert.ok(tools.every((t) => t.annotations.readOnlyHint === !acting.includes(t.name)));
	assert.ok(
		tools.every(
			(t) => t.annotations.destructiveHint === ['zds_render', 'zds_template'].includes(t.name)
		)
	);
	const res = handle({ jsonrpc: '2.0', id: 3, method: 'resources/list' }).result.resources;
	assert.ok(res.some((r) => r.uri === 'zds://guide'));
	const guide = handle({
		jsonrpc: '2.0',
		id: 4,
		method: 'resources/read',
		params: { uri: 'zds://guide' }
	});
	assert.match(guide.result.contents[0].text, /zds check|zds_check/);
	const prompts = handle({ jsonrpc: '2.0', id: 5, method: 'prompts/list' }).result.prompts;
	assert.deepEqual(
		prompts.map((p) => p.name),
		['zds-bauen', 'zds-vorschlagen', 'zds-pruefen']
	);
	const co = handle({
		jsonrpc: '2.0',
		id: 6,
		method: 'prompts/get',
		params: { name: 'zds-vorschlagen', arguments: { entwurf: 'Kopf mit Suche' } }
	});
	assert.match(co.result.messages[0].content.text, /Kopf mit Suche/);
	const call = handle({
		jsonrpc: '2.0',
		id: 7,
		method: 'tools/call',
		params: { name: 'zds_suggest', arguments: { text: 'Tabs mit Reitern zum Umschalten' } }
	});
	// Vorgabe seit 29.11.: knappes JSON im Text, ohne structuredContent.
	assert.equal(JSON.parse(call.result.content[0].text).result, 'keine');
	assert.equal(call.result.structuredContent, undefined);
	// Agenten-Aufträge über MCP nennen die Werkzeuge, nicht die CLI.
	const viaMcp = handle({
		jsonrpc: '2.0',
		id: 30,
		method: 'prompts/get',
		params: { name: 'zds-vorschlagen', arguments: { entwurf: 'Startseite' } }
	});
	assert.match(viaMcp.result.messages[0].content.text, /zds_suggest/);
	assert.doesNotMatch(viaMcp.result.messages[0].content.text, /npx/);
	const missing = handle({
		jsonrpc: '2.0',
		id: 31,
		method: 'prompts/get',
		params: { name: 'zds-pruefen', arguments: {} }
	});
	assert.equal(missing.error.code, -32602);
	assert.deepEqual(handle({ jsonrpc: '2.0', id: 32, method: 'resources/templates/list' }).result, {
		resourceTemplates: []
	});
	const gap = handle({
		jsonrpc: '2.0',
		id: 33,
		method: 'tools/call',
		params: { name: 'zds_gap', arguments: { element: 'Tabs' } }
	});
	assert.match(gap.result.content[0].text, /Schon bekannt/);
	const css = handle({
		jsonrpc: '2.0',
		id: 34,
		method: 'tools/call',
		params: {
			name: 'zds_check',
			arguments: { html: '/* a < b */ .x { color: #fff; }', type: 'css' }
		}
	});
	assert.ok(
		JSON.parse(css.result.content[0].text).findings.length > 0,
		'CSS mit < im Kommentar wird als CSS geprüft'
	);
	// Unbekannte Angaben (set statt values) sind ein Fehler, kein stiller Standard-Button.
	const wrongArg = handle({
		jsonrpc: '2.0',
		id: 35,
		method: 'tools/call',
		params: { name: 'zds_render', arguments: { slug: 'button', set: { variant: 'primary' } } }
	});
	assert.equal(wrongArg.result.isError, true);
	assert.equal(wrongArg.result.structuredContent.code, 'ERR_UNKNOWN_ARGUMENT');
	// Eine Liste als Text (Runde 14: sprite "search,bookmark") wird zur Liste statt zum internen Fehler.
	const spriteText = handle({
		jsonrpc: '2.0',
		id: 351,
		method: 'tools/call',
		params: { name: 'zds_icon', arguments: { sprite: 'search, bookmark' } }
	});
	assert.notEqual(spriteText.result.isError, true);
	assert.match(spriteText.result.content[0].text, /id="svg-bookmark"/);
	const guideRes = handle({
		jsonrpc: '2.0',
		id: 36,
		method: 'resources/read',
		params: { uri: 'zds://guide' }
	});
	assert.match(guideRes.result.contents[0].text, /zds_suggest/);
});

test(
	'inspect: Überlauf bei 320 px (kleinste Breite wie bei Primer) mit Ursache, Bilder für MCP (nur mit Chrome)',
	{ skip: !findChrome() },
	() => {
		const page =
			'<!doctype html><html lang="de"><head><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/zds.css"></head><body><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="900" height="10" alt=""></body></html>';
		const r = api.inspect(page);
		assert.equal(r.ok, false);
		assert.match(r.findings[0].suggestion, /img \(900 px\)/);
		assert.equal(r.views.find((v) => v.width === 320)?.overflow, true);
		assert.equal(r.views.find((v) => v.width === 1280)?.overflow, false);
		const mcp = handle({
			jsonrpc: '2.0',
			id: 40,
			method: 'tools/call',
			params: { name: 'zds_inspect', arguments: { html: page, widths: [1280] } }
		});
		assert.equal(mcp.result.content[1].type, 'image');
	}
);

test('CLI und MCP deckungsgleich: jeder Befehl ist ein Werkzeug, außer denen, die Dateien schreiben', () => {
	const r = handle({
		jsonrpc: '2.0',
		id: 50,
		method: 'tools/call',
		params: { name: 'zds_manifest', arguments: {} }
	});
	assert.deepEqual(
		[...JSON.parse(r.result.content[0].text).cliOnly].sort(),
		// text (30.11.): ändert eine Datei im Projekt, wie render --into; im MCP schreibt der Client selbst.
		// info (01.12.): liest das Projekt und den Home-Ordner, wie doctor.
		[
			'add',
			'agents',
			'doctor',
			'figma',
			'hook',
			'index',
			'info',
			'init',
			'mcp',
			'new',
			'skill',
			'text'
		],
		'Neuer Befehl? Werkzeug in src/mcp/server.js ergänzen oder bewusst hier aufnehmen.'
	);
});

test('Befehlsliste und Werkzeuge stimmen überein (nach Astryx: eine Stelle, ein Test)', async () => {
	const { COMMANDS } = await import('../src/cli/commands.js');
	const { TOOLS, TITLES } = await import('../src/mcp/server.js');
	// Werkzeuge nur für die Oberfläche (visibility app) haben keinen Befehl: Die Karte ruft sie selbst
	const tools = TOOLS.filter((t) => !t._meta?.ui?.visibility?.every((v) => v === 'app')).map(
		(t) => t.name
	);
	for (const c of /** @type {any[]} */ (COMMANDS)) {
		// Jeder Befehl sagt genau eins: welches Werkzeug ihm entspricht, oder warum es keins gibt.
		assert.ok(Boolean(c.mcp) !== Boolean(c.cliOnly), `zds ${c.name}: mcp oder cliOnly`);
		if (c.mcp) assert.ok(tools.includes(c.mcp), `zds ${c.name} → ${c.mcp} gibt es nicht`);
	}
	for (const name of tools) {
		assert.ok(
			COMMANDS.some((/** @type {any} */ c) => c.mcp === name),
			`${name} hat keinen Befehl in commands.js`
		);
		assert.ok(TITLES[name], `${name} hat keinen Anzeigenamen`);
	}
});
