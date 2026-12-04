// Neue Layout-Messungen (Schalter ZDS_EXP=layout2, src/core/inspect-layout2.js): je Messung ein Fall,
// der anschlägt, einer, der still bleibt, und alle Seiten-Vorlagen ohne Befund (null falsche Alarme
// ist die Bedingung, um den Schalter zu entfernen). Braucht Chrome, sonst übersprungen. Dauert wegen
// der Vorlagen einige Minuten.
process.env.ZDS_EXP = 'layout2';
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { findChrome } from '../src/core/inspect.js';

const skip = !findChrome();
const NEW = /^layout\/(proximity|order|uneven-cards|cut-text|edges)$/;
const LONG =
	'Ein langer Text, der in einer schmalen Karte über mehrere Zeilen läuft und sie deutlich höher macht als die Nachbarkarte daneben. '.repeat(
		3
	);
const box = 'border:1px solid var(--z-ds-color-border-100);padding:var(--z-ds-space-m)';
const section = (/** @type {string} */ title, /** @type {string} */ body) =>
	`<section class="z-section"><header class="z-section__head"><h2 class="z-section__title">${title}</h2></header><div class="z-section__body">${body}</div></section>`;
const page = (/** @type {string[]} */ parts) =>
	`<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/tokens.css"><link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/zds.css"></head><body><div class="z-page"><main class="z-page__main" id="main"><h1>Test</h1>${parts.join('\n')}</main></div></body></html>`;
const col = (/** @type {number} */ gap, /** @type {string} */ inner) =>
	`<div style="display:flex;flex-direction:column;gap:${gap}px">${inner}</div>`;

const CASES = [
	{
		rule: 'proximity',
		bad: section(
			'Nähe falsch',
			col(0, col(48, '<p>Label A</p><p>Wert A</p>') + col(48, '<p>Label B</p><p>Wert B</p>'))
		),
		good: section(
			'Nähe richtig',
			col(32, col(4, '<p>Label A</p><p>Wert A</p>') + col(4, '<p>Label B</p><p>Wert B</p>'))
		)
	},
	{
		rule: 'order',
		bad: section(
			'Umgedreht',
			'<div style="display:flex;flex-direction:column-reverse"><p>Erst lesen</p><p>Dann lesen</p></div>'
		),
		good: section('Reihenfolge', '<div><p>Erst lesen</p><p>Dann lesen</p></div>')
	},
	{
		rule: 'uneven-cards',
		bad: section(
			'Ungleich',
			`<div class="z-grid z-grid--halves"><div><div style="${box}"><p>Kurz</p></div></div><div><div style="${box}"><p>${LONG}</p></div></div></div>`
		),
		good: section(
			'Gleich',
			`<div class="z-grid z-grid--halves"><div><div style="${box}"><p>Kurz</p></div></div><div><div style="${box}"><p>Auch kurz</p></div></div></div>`
		)
	},
	{
		rule: 'cut-text',
		bad: section('Abgeschnitten', `<p style="height:24px;overflow:hidden">${LONG}</p>`),
		good: section('Ganz', `<p>${LONG}</p>`)
	}
];

const rulesOf = (/** @type {any} */ r, /** @type {number} */ width) =>
	(r.views.find((/** @type {any} */ v) => v.width === width)?.layout ?? [])
		.map((/** @type {any} */ f) => f.rule)
		.filter((/** @type {string} */ x) => NEW.test(x));

for (const c of CASES)
	test(
		`layout2 ${c.rule}: schlägt an und bleibt im guten Fall still (nur mit Chrome)`,
		{ skip },
		() => {
			const bad = api.inspect(page([c.bad]), { widths: [1280] });
			const good = api.inspect(page([c.good]), { widths: [1280] });
			rmSync(bad.outDir, { recursive: true, force: true });
			rmSync(good.outDir, { recursive: true, force: true });
			assert.ok(
				rulesOf(bad, 1280).includes(`layout/${c.rule}`),
				JSON.stringify(rulesOf(bad, 1280))
			);
			assert.deepEqual(rulesOf(good, 1280), []);
		}
	);

test(
	'layout2: alle Seiten-Vorlagen ohne neuen Befund bei 320 und 1280 px (nur mit Chrome)',
	{ skip },
	() => {
		const found = [];
		for (const t of api.listTemplates({ kind: 'page' })) {
			const r = api.inspect(api.template(t.name, { document: true }).document ?? '', {
				widths: [320, 1280]
			});
			rmSync(r.outDir, { recursive: true, force: true });
			for (const v of r.views)
				for (const f of v.layout)
					if (NEW.test(f.rule) && f.level !== 'info')
						found.push(`${t.name} ${v.width}: ${f.rule} ${f.element} ${f.message}`);
		}
		assert.deepEqual(found, []);
	}
);
