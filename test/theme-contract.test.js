import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { handle } from '../src/mcp/server.js';

test('Theme-Vertrag: Stufen nur aus Rollen-Tokens, hell und dunkel aus dem Paket', () => {
	const c = api.themeContract();
	const names = new Set(api.tokens({}).map((t) => t.name.replace(/^--z-ds-(color-)?/, '')));
	for (const list of Object.values(c.steps))
		for (const v of list) if (!/^\d+$/.test(v)) assert.ok(names.has(v), `${v} ist kein Token`);
	assert.deepEqual(c.steps.fill, ['background-0', 'background-10', 'background-20']);
	assert.ok(c.steps.text.includes('text-100') && c.steps.text.includes('accent-100'));
	assert.ok(!c.steps.text.includes('text-40'), 'Deaktiviert ist keine Stufe für Entwürfe');
	assert.deepEqual(c.steps.radius, ['2', '4'], 'Rundung wie zeit.de: 2 oder 4');
	const text100 = c.groups
		.find((g) => g.purpose === 'Text')
		?.tokens.find((t) => t.short === 'text-100');
	assert.equal(text100?.light, '#252525');
	assert.equal(text100?.dark, '#ffffff', 'Dunkelwert kommt aus dem Paket');
	// Zweitnamen: space-m steht als Alias an space-16, nicht als eigene Zeile
	const space16 = c.groups
		.find((g) => g.purpose === 'Abstand')
		?.tokens.find((t) => t.short === 'space-16');
	assert.ok(space16?.alias?.includes('space-m'));
	assert.ok(c.gaps.some((g) => g.startsWith('data-ground: kein eigener Dunkelwert')));
	assert.match(c.text, /^# Theme-Vertrag/);
});

test('Theme-Vertrag über MCP und CLI-Schalter', async () => {
	const r = await handle({
		jsonrpc: '2.0',
		id: 1,
		method: 'tools/call',
		params: { name: 'zds_tokens', arguments: { contract: true } }
	});
	assert.match(r.result.content[0].text, /## Stufen für Entwürfe/);
});
