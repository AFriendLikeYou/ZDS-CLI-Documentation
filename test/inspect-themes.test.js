// @ts-check
// inspect: Standardbreiten mit Tablet, dunkle Ansicht und Kontrast im Dunkelmodus.
import assert from 'node:assert/strict';
import { readdirSync, rmSync } from 'node:fs';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { DEFAULT_WIDTHS, darkLines, darkWidthsFor, findChrome } from '../src/core/inspect.js';
import { leanJson } from '../src/mcp/lean.js';
import { handle } from '../src/mcp/server.js';

const skip = !findChrome();

test('inspect: Standard 320, 768 und 1280 px, dunkel die breiteste', () => {
	assert.deepEqual(DEFAULT_WIDTHS, [320, 768, 1280]);
	assert.deepEqual(darkWidthsFor(DEFAULT_WIDTHS), [1280]);
	assert.deepEqual(darkWidthsFor([1280, 320], 'wide'), [1280]);
	assert.deepEqual(darkWidthsFor([320, 1280], 'all'), [320, 1280]);
	assert.deepEqual(darkWidthsFor([320, 1280], 'off'), []);
	assert.throws(() => api.inspect('<p>x</p>', { dark: /** @type {any} */ ('dunkel') }), {
		code: 'ERR_INVALID_VALUE'
	});
});

test('inspect: Kontrastzeilen nennen Befunde und was ausgelassen wurde', () => {
	const lines = darkLines({
		width: 1280,
		png: null,
		measured: true,
		checked: 12,
		skipped: { image: 2, transparent: 0, covered: 1, effect: 0 },
		contrast: []
	}).join('\n');
	assert.match(lines, /12 Textstellen gemessen, keine unter 4,5:1 \(große Schrift 3:1\)/);
	assert.match(lines, /2 auf Bild oder Verlauf, 1 überdeckt/);
	assert.doesNotMatch(lines, /ohne deckende Fläche/);
});

const head =
	'<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/tokens.css"><link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/zds.css"><style>body{background:var(--z-ds-color-background-0);color:var(--z-ds-color-text-100)}</style></head><body><main>';

test(
	'inspect: dunkel per prefers-color-scheme, schwacher Text gemeldet, Unsicheres ausgelassen (nur mit Chrome)',
	{ skip },
	() => {
		const page = `${head}
<p>Mit Token, gut lesbar</p>
<p class="fest" style="color:#333333">Feste dunkle Farbe</p>
<p style="color:#333333" hidden>Versteckt</p>
<button type="button" disabled style="color:#333333">Deaktiviert</button>
<p style="color:#333333;background-image:linear-gradient(#000,#111)">Auf Verlauf</p>
<span class="visually-hidden" style="color:#333333">Nur Screenreader</span>
</main></body></html>`;
		const r = api.inspect(page, { widths: [1280] });
		try {
			assert.deepEqual(readdirSync(r.outDir).sort(), [
				'ansicht-1280-dunkel.png',
				'ansicht-1280.png',
				'ergebnis.json'
			]);
			assert.equal(r.views.length, 1);
			assert.equal(r.dark.length, 1);
			const [d] = r.dark;
			assert.ok(d.measured, 'Chrome hat dunkel gerendert');
			assert.ok(d.png?.endsWith('ansicht-1280-dunkel.png'));
			// Genau der feste Farbwert auf dunkler Fläche, nichts sonst.
			assert.deepEqual(
				d.contrast.map((f) => [f.rule, f.element, f.measured.color, f.measured.background]),
				[['view/dark-contrast', 'p.fest', '#333333', '#121212']]
			);
			assert.ok(Number(d.contrast[0].measured.ratio) < 3);
			assert.equal(d.skipped.image, 1);
			// Kontrast ist eine Warnung, kein Fehler: ok hängt am Überlauf.
			assert.equal(r.ok, true);
		} finally {
			rmSync(r.outDir, { recursive: true, force: true });
		}
	}
);

test(
	'inspect: dark all fotografiert jede Breite dunkel, auch schmal im Iframe; MCP nennt die dunklen Bilder (nur mit Chrome)',
	{ skip },
	() => {
		const page = `${head}<p>Mit Token</p></main></body></html>`;
		const r = api.inspect(page, { widths: [320, 1280], dark: 'all' });
		rmSync(r.outDir, { recursive: true, force: true });
		assert.deepEqual(
			r.dark.map((d) => [d.width, d.measured, d.contrast.length]),
			[
				[320, true, 0],
				[1280, true, 0]
			]
		);
		const call = (/** @type {number} */ id, /** @type {object} */ args) =>
			handle({
				jsonrpc: '2.0',
				id,
				method: 'tools/call',
				params: { name: 'zds_inspect', arguments: { html: page, widths: [1280], ...args } }
			}).result;
		// Vorgabe: knappes JSON; ohne dunkel kein Feld dark.
		const off = call(1, { dark: 'off' });
		assert.equal(JSON.parse(off.content[0].text).dark, undefined);
		const format = process.env.ZDS_MCP_FORMAT;
		process.env.ZDS_MCP_FORMAT = 'full';
		try {
			const dark = call(2, {});
			assert.equal(dark.structuredContent.dark.length, 1);
			assert.match(dark.content[0].text, /1280 px dunkel/);
			assert.match(dark.content[0].text, /auch das dunkle/);
			// Je Ansicht das Bild (kurze Seite: ohne eigenes oberes Stück), hell und dunkel.
			assert.equal(dark.content.filter((/** @type {any} */ c) => c.type === 'image').length, 2);
		} finally {
			if (format === undefined) delete process.env.ZDS_MCP_FORMAT;
			else process.env.ZDS_MCP_FORMAT = format;
		}
	}
);

test('inspect: knappes MCP-JSON nennt das dunkle Bild und die Kontrastbefunde', () => {
	const finding = {
		rule: 'view/dark-contrast',
		level: 'warn',
		message: 'Dunkel kaum lesbar: p.fest',
		suggestion: 'Tokens nehmen',
		element: 'p.fest',
		measured: {}
	};
	const out = JSON.parse(
		/** @type {string} */ (
			leanJson('zds_inspect', {
				ok: true,
				findings: [],
				views: [{ width: 1280, measured: true, overflow: false }],
				dark: [
					{
						width: 1280,
						png: '/x/ansicht-1280-dunkel.png',
						measured: true,
						checked: 3,
						skipped: { image: 1 },
						contrast: [finding]
					}
				]
			})
		)
	);
	assert.deepEqual(out.dark, [
		{
			width: 1280,
			image: 'ansicht-1280-dunkel.png',
			checked: 3,
			contrast: [
				{ rule: 'view/dark-contrast', message: 'Dunkel kaum lesbar: p.fest', fix: 'Tokens nehmen' }
			],
			skipped: { image: 1 }
		}
	]);
	assert.match(out.next, /dunkle/);
});
