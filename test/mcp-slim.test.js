// MCP schlanker (Gutachten Oberfläche 30.11., V12): instructions ohne CLI-Zuordnung und Namensliste,
// zds_list als JSON kleiner als Markdown, zds_inspect schickt in der Vorgabe drei Bilder statt acht.
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { findChrome } from '../src/core/inspect.js';
import { handle, handleAsync } from '../src/mcp/server.js';

const bytes = (/** @type {unknown} */ x) => Buffer.byteLength(JSON.stringify(x));
const call = (/** @type {string} */ name, /** @type {object} */ args) =>
	handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } });

test('instructions: Ablauf in Werkzeugnamen, ohne Namensliste und ohne CLI-Zuordnung', () => {
	const text = handle({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }).result
		.instructions;
	assert.ok(Buffer.byteLength(text) <= 2048, `${Buffer.byteLength(text)} Bytes`);
	assert.doesNotMatch(text, /`zds [a-z]+` →|Nur in der CLI|^Komponenten:/m);
	assert.match(text, /Bestehende Seite ändern: nicht neu bauen; den neuen Teil mit zds_render/);
	for (const slug of ['toast-message', 'accordion', 'ressort-area'])
		assert.ok(!text.includes(slug), slug);
});

test('zds_list: knappes JSON kleiner als Markdown, jeder Baustein mit Zweck', () => {
	const json = call('zds_list', {});
	const prev = process.env.ZDS_MCP_FORMAT;
	process.env.ZDS_MCP_FORMAT = 'markdown';
	try {
		const markdown = call('zds_list', {});
		assert.ok(bytes(json) < bytes(markdown), `${bytes(json)} gegen ${bytes(markdown)}`);
	} finally {
		if (prev === undefined) delete process.env.ZDS_MCP_FORMAT;
		else process.env.ZDS_MCP_FORMAT = prev;
	}
	const list = JSON.parse(json.result.content[0].text);
	for (const c of api.listComponents().filter((c) => c.status !== 'test'))
		assert.ok(list[c.slug]?.includes(c.summary), c.slug);
});

test(
	'zds_inspect: drei Bilder in der Vorgabe, alle mit full',
	{ skip: !findChrome() && 'kein Chrome' },
	async () => {
		const dir = realpathSync(mkdtempSync(join(tmpdir(), 'zds-mcp-inspect-')));
		const cwd = process.cwd();
		try {
			process.chdir(dir);
			writeFileSync(
				'seite.html',
				api.pageDocument(api.render('button', { label: 'Speichern' }), {})
			);
			const ask = (/** @type {object} */ args) =>
				handleAsync({
					jsonrpc: '2.0',
					id: 2,
					method: 'tools/call',
					params: { name: 'zds_inspect', arguments: { file: 'seite.html', ...args } }
				});
			const images = (/** @type {any} */ r) =>
				r.result.content.filter((/** @type {any} */ c) => c.type === 'image').length;
			assert.equal(images(await ask({})), 3, '320, 1280 und dunkel');
			assert.ok(images(await ask({ full: true })) >= 4);
			assert.equal(images(await ask({ images: false })), 0);
		} finally {
			process.chdir(cwd);
			rmSync(dir, { recursive: true, force: true });
		}
	}
);
