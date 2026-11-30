// @ts-check
// inspect: dunkler Kontrast auch bei der schmalsten Breite, nur gemessen, ohne zweites Bild (30.11.2026).
import assert from 'node:assert/strict';
import { readdirSync, rmSync } from 'node:fs';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { DEFAULT_WIDTHS, darkLines, darkProbeWidthsFor, findChrome } from '../src/core/inspect.js';

test('inspect: dunkel gemessen wird bei „wide“ zusätzlich die schmalste Breite', () => {
	assert.deepEqual(darkProbeWidthsFor(DEFAULT_WIDTHS), [320]);
	assert.deepEqual(darkProbeWidthsFor([1280, 320], 'wide'), [320]);
	assert.deepEqual(darkProbeWidthsFor([1280]), []);
	assert.deepEqual(darkProbeWidthsFor([320, 1280], 'all'), []);
	assert.deepEqual(darkProbeWidthsFor([320, 1280], 'off'), []);
	const lines = darkLines({
		width: 1280,
		png: null,
		measured: true,
		checked: 20,
		skipped: {},
		contrast: [],
		alsoMeasured: [320]
	}).join('\n');
	assert.match(lines, /20 Textstellen gemessen \(auch bei 320 px, ohne Bild\)/);
});

test(
	'inspect: schwacher Text nur am Handy fällt dunkel auf, ein Bild dunkel (nur mit Chrome)',
	{ skip: !findChrome() },
	() => {
		const page =
			'<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/tokens.css"><link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/zds.css"><style>body{background:var(--z-ds-color-background-0);color:var(--z-ds-color-text-100)} .mobil{display:none} @media (max-width: 40em){.mobil{display:block}}</style></head><body><main><p>Mit Token</p><p class="mobil" style="color:#333333">Nur am Handy</p></main></body></html>';
		const r = api.inspect(page, { widths: [320, 1280] });
		try {
			assert.deepEqual(readdirSync(r.outDir).sort(), [
				'ansicht-1280-dunkel.png',
				'ansicht-1280.png',
				'ansicht-320.png',
				'ergebnis.json'
			]);
			assert.equal(r.dark.length, 1);
			const [d] = r.dark;
			assert.deepEqual(d.alsoMeasured, [320]);
			assert.deepEqual(
				d.contrast.map((f) => [f.rule, f.element, f.measured.color]),
				[['view/dark-contrast', 'p.mobil', '#333333']]
			);
		} finally {
			rmSync(r.outDir, { recursive: true, force: true });
		}
	}
);
