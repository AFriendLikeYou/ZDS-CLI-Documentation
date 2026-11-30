import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COMMANDS, ERROR_CODES } from '../src/cli/commands.js';
import * as api from '../src/core/api.js';

// Vertrag der CLI: Jede Antwort mit --json ist { type, data }. Welche Typen es gibt, sagt zds manifest.
// Bis 30.11. fehlten dort zwölf (template-plan, build-plan, inserted …), weil nur der Haupttyp je
// Befehl erklärt war.
const source = readFileSync(new URL('../src/cli/zds.js', import.meta.url), 'utf8');

test('Antworttypen: jeder Typ, den die CLI ausgibt, steht im Manifest, und keiner zu viel', () => {
	const used = [
		...new Set([...source.matchAll(/\b(?:out|emit)\(\s*'([a-z-]+)'/g)].map((m) => m[1]))
	];
	const declared = /** @type {any} */ (api.manifest()).responseTypes;
	assert.deepEqual(
		used.filter((u) => !declared.includes(u)),
		[],
		'nicht erklärt'
	);
	assert.deepEqual(
		declared.filter((/** @type {string} */ d) => !used.includes(d)),
		[],
		'erklärt, nie benutzt'
	);
});

test('Fehlercodes: jeder Code, den der Kern wirft, steht in ERROR_CODES', () => {
	const files = [
		'src/core/api.js',
		'src/core/instantiate.js',
		'src/cli/zds.js',
		'src/mcp/server.js'
	];
	const thrown = new Set(
		files.flatMap((f) =>
			[
				...readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').matchAll(
					/ZdsError\(\s*'(ERR_[A-Z_]+)'/g
				)
			].map((m) => m[1])
		)
	);
	const known = Array.isArray(ERROR_CODES)
		? ERROR_CODES.map((/** @type {any} */ e) => e.code ?? e)
		: Object.keys(ERROR_CODES);
	assert.deepEqual(
		[...thrown].filter((c) => !known.includes(c)),
		[]
	);
});

test('Befehle: jede Option mit Beschreibung oder Vorgabe, jeder Befehl mit Zusammenfassung und Antworttyp', () => {
	for (const c of /** @type {any[]} */ (COMMANDS)) {
		assert.ok(c.summary && c.summary.length > 20, `zds ${c.name}: summary`);
		// mcp startet den Server und antwortet nicht selbst.
		assert.ok(c.responseType || c.name === 'mcp', `zds ${c.name}: responseType`);
		for (const o of c.options ?? [])
			assert.ok(o.description || 'default' in o, `zds ${c.name} ${o.flag}: Beschreibung`);
	}
});
