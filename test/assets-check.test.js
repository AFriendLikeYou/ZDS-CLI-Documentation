import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

// 30.11.2026: In 55 von 89 Agenten-Berichten blieb offen, ob die Pfade am Ort der Seite auflösen.
test('zds/asset-missing: meldet relative Dateien, die neben der Seite fehlen, sonst nichts', () => {
	const dir = mkdtempSync(join(tmpdir(), 'zds-assets-'));
	const file = join(dir, 'seite.html');
	const html = api.pageDocument(api.template('series').html, { title: 'Serie' });
	writeFileSync(file, html);
	const missing = (/** @type {string} */ h, /** @type {object} */ opts) =>
		api
			.check(h, opts)
			.findings.filter((f) => f.rule === 'zds/asset-missing')
			.map((f) => f.message);
	// Ohne Datei (Markup aus der Zwischenablage) wird nicht geprüft.
	assert.deepEqual(missing(html, {}), []);
	const found = missing(html, { file });
	assert.equal(found.length, 4, found.join('\n'));
	assert.match(found.join('\n'), /dist\/zds\.css/);
	// Liegt das Paket neben der Seite, ist alles da.
	const dist = join(dir, 'node_modules/@zeitonline/zds/dist');
	mkdirSync(dist, { recursive: true });
	for (const name of ['fonts.css', 'tokens.css', 'zds.css', 'behaviors.js'])
		writeFileSync(join(dist, name), '');
	assert.deepEqual(missing(html, { file }), []);
	// Adressen mit Schema oder absolutem Pfad hängen vom Server ab; Ausnahme über zds-ignore.
	const other =
		'<link rel="stylesheet" href="https://example.org/a.css"><script src="/b.js"></script>';
	assert.deepEqual(missing(other, { file }), []);
	const local = '<link rel="stylesheet" href="fehlt.css">';
	assert.equal(missing(local, { file }).length, 1);
	assert.deepEqual(
		missing(`<!-- zds-ignore zds/asset-missing – liegt auf dem Server -->${local}`, { file }),
		[]
	);
});

// 30.11.2026: Die erste Fassung ließ Zahlen zusammenkleben („1.5.999“ → „1.6“), das Logo zerfiel.
test('shortenPath: gleiche Anzahl Zahlen, höchstens ein halbes Hundertstel Abweichung', async () => {
	const { shortenPath } = await import('../src/core/icons.js');
	const { LOGOS } = await import('../src/core/registry.js');
	const numbers = (/** @type {string} */ d) =>
		(d.match(/[-+]?(?:\d+\.\d*|\.\d+|\d+)(?:e[-+]?\d+)?/gi) ?? []).map(Number);
	assert.equal(shortenPath('M1.5.999 5-.0004 3.9996-.0049 2.1234.5678'), 'M1.5 1 5 0 4 0 2.12.57');
	assert.equal(shortenPath('a1 1 0 01.5 2.25'), 'a1 1 0 01.5 2.25');
	let count = 0;
	for (const svg of Object.values(LOGOS))
		for (const [, d] of svg.matchAll(/\sd="([^"]+)"/g)) {
			const before = numbers(d);
			const after = numbers(shortenPath(d));
			assert.equal(after.length, before.length);
			before.forEach((n, i) => assert.ok(Math.abs(n - after[i]) <= 0.00501, `${n} → ${after[i]}`));
			count += before.length;
		}
	assert.ok(count > 5000, 'das ZEIT-Logo wurde geprüft');
});

// Runde 5 und 6: „Zum Beispiel Hamburg“ blieb zweimal im Feld „Name“ stehen und fiel erst im Bild auf.
test('zds/default-text: Beispiel im Feld (placeholder) wird gemeldet, ein leeres oder eigenes nicht', () => {
	const page = (/** @type {Record<string, unknown>} */ values) =>
		api.pageDocument(
			`<main class="z-page__main">${api.render('input', { label: 'Name', id: 'n', hintText: 'Ihr Name', errorText: 'Bitte Namen eingeben.', ...values })}</main>`,
			{ title: 'Kontakt' }
		);
	const found = (/** @type {string} */ html) =>
		api.check(html).findings.filter((f) => f.rule === 'zds/default-text');
	assert.equal(found(page({})).length, 1);
	assert.match(found(page({}))[0].message, /Zum Beispiel Hamburg/);
	assert.equal(found(page({ placeholder: '' })).length, 0);
	assert.equal(found(page({ placeholder: 'Zum Beispiel Maren Okafor' })).length, 0);
});
