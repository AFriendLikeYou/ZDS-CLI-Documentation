// @ts-check
// Befunde aus Runde 21 (fünf Agenten-Tests vom 29.11.): Jede Änderung hält ein Test fest.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { deflateSync } from 'node:zlib';
import { test } from 'node:test';
import { bench } from '../evals/bench.mjs';
import * as api from '../src/core/api.js';
import { cropWidth } from '../src/core/png-crop.js';
import { findingLines, handle } from '../src/mcp/server.js';

const call = (/** @type {string} */ name, /** @type {object} */ args) =>
	/** @type {any} */ (
		handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })
	).result;

test('check: eine Regel mit vielen Befunden steht einmal, Fehler vor Warnungen', () => {
	const many = Array.from({ length: 6 }, (_, i) => ({
		line: i + 10,
		level: 'warn',
		rule: 'zds/placeholder-text',
		message: 'Platzhalter'
	}));
	const lines = findingLines([
		...many,
		{ line: 3, level: 'error', rule: 'zds/img-alt', message: 'alt fehlt' }
	]);
	assert.equal(lines.length, 2);
	assert.match(lines[0], /^Zeile 3 error zds\/img-alt/);
	assert.match(lines[1], /^6 × warn zds\/placeholder-text \(Zeilen 10, 11, 12, 13, 14, 15\)/);
});

test('usage: Blocks aus den Vorlagen sind nicht erfunden', () => {
	const html = `<main>${api.template('newsletter-form').html}</main>`;
	const u = api.usage(html);
	assert.deepEqual(u.blocks, ['newsletter-form']);
	assert.ok(!u.ownClasses.includes('newsletter-form'));
	assert.match(u.text, /Blocks aus den Vorlagen: newsletter-form/);
});

test('tokens: Suche nach dem Wert (24px, 1.5rem) und nach dem Zweck', () => {
	for (const q of ['24px', '24', '1.5rem'])
		assert.ok(
			api.tokens({ query: q }).some((t) => t.name === '--z-ds-space-l'),
			q
		);
	assert.ok(api.tokens({ query: 'Trennlinie' }).some((t) => t.name === '--z-ds-color-border-70'));
});

test('render mit document: ganze Seite aus Teilen, mit <head> und Sprite', () => {
	const r = call('zds_render', {
		slug: 'page',
		document: true,
		title: 'Leserbrief',
		children: { Kopf: [{ slug: 'header' }], Inhalt: ['<p>Text</p>'], Fuß: [{ slug: 'footer' }] }
	});
	const html = r.content[0].text;
	assert.match(html, /^<!doctype html>/);
	assert.match(html, /<title>Leserbrief<\/title>/);
	assert.match(html, /fonts\.css/);
	assert.match(html, /<symbol/);
});

test('CLI: unbekannter Schalter ist eine Meldung mit Vorschlag, kein Absturz', () => {
	let out = '';
	try {
		execFileSync('node', ['src/cli/zds.js', 'tokens', '--purpos', 'Abstand', '--json'], {
			encoding: 'utf8'
		});
	} catch (err) {
		out = /** @type {any} */ (err).stdout;
		assert.equal(/** @type {any} */ (err).status, 1);
	}
	const e = JSON.parse(out);
	assert.equal(e.code, 'ERR_UNKNOWN_ARGUMENT');
	assert.equal(e.suggestions[0].name, '--purpose');
});

test('PNG zuschneiden: Breite stimmt, Pixel bleiben', () => {
	// 4 × 2 RGBA, Filter 0, links rot, rechts grau
	const w = 4;
	const h = 2;
	const raw = Buffer.alloc(h * (1 + w * 4));
	for (let y = 0; y < h; y++)
		for (let x = 0; x < w; x++) {
			const o = y * (1 + w * 4) + 1 + x * 4;
			raw.set(x < 2 ? [200, 0, 0, 255] : [212, 212, 212, 255], o);
		}
	const crcless = (/** @type {string} */ type, /** @type {Buffer} */ data) => {
		const head = Buffer.alloc(8);
		head.writeUInt32BE(data.length, 0);
		head.write(type, 4, 'ascii');
		return Buffer.concat([head, data, Buffer.alloc(4)]);
	};
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(w, 0);
	ihdr.writeUInt32BE(h, 4);
	ihdr.set([8, 6, 0, 0, 0], 8);
	const png = Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		crcless('IHDR', ihdr),
		crcless('IDAT', deflateSync(raw)),
		crcless('IEND', Buffer.alloc(0))
	]);
	const out = cropWidth(png, 2);
	assert.equal(out.readUInt32BE(16), 2);
	assert.equal(cropWidth(png, 8), png, 'breiter als das Bild: unverändert');
});

test('Benchmark: jede Frage hat einen Weg mit allen Fakten, die Prüfung bleibt knapp', () => {
	const result = bench();
	for (const c of result.filter((x) => !x.known)) assert.equal(c.best.recall, 1, c.question);
	const check = result.find((c) => c.question.startsWith('Was ist an dieser Seite falsch'));
	const text = check?.rows.find((r) => r.delivery === 'text');
	assert.ok(text && text.tokens < 2000, `zds_check-Text ${text?.tokens} Tokens`);
});

test('check: Erklärung in Klammern in einer Gruppenüberschrift ist eine Warnung', () => {
	const hits = (/** @type {string} */ html) =>
		api.check(html).findings.filter((f) => f.rule === 'zds/legend-hint').length;
	assert.equal(hits('<fieldset><legend>Zeitraum (Jahre 1946 bis 2024)</legend></fieldset>'), 1);
	assert.equal(hits('<fieldset><legend>Zeitraum</legend></fieldset>'), 0);
	assert.equal(
		hits('<fieldset><legend class="visually-hidden">Datum (Heute bis 1 Jahr)</legend></fieldset>'),
		0
	);
});
