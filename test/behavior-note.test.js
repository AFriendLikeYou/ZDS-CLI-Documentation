// @ts-check
// Bedienung vor dem Bauen (Gutachten Bausteine 30.11.2026, Punkt 3): brief und --props sagen in
// einer Zeile, ob ein Skript dabei ist oder was die Seite selbst verdrahten muss.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as api from '../src/core/api.js';
import { COMPONENTS } from '../src/core/registry.js';
import { leanJson } from '../src/mcp/lean.js';

const CLI = fileURLToPath(new URL('../src/cli/zds.js', import.meta.url));

test('behavior: jeder Baustein mit Skript beschreibt seine Bedienung', () => {
	const missing = [...COMPONENTS.values()]
		.filter((c) => c.def.files.js && !c.def.behavior)
		.map((c) => c.def.slug);
	assert.deepEqual(missing, []);
});

test('behavior: Knöpfe ohne Skript sagen es in brief und --props', () => {
	for (const slug of ['bookmark', 'stepper', 'modal', 'box', 'teaser', 'volume-header']) {
		const note = api.behaviorNote(slug);
		assert.match(note ?? '', /^Kein Skript: /, slug);
		assert.match(api.componentDoc(slug, { detail: 'brief' }), /^Bedienung: Kein Skript: /m, slug);
		assert.match(api.propsDoc(slug).text, /\nBedienung: Kein Skript: /, slug);
	}
	assert.match(
		api.behaviorNote('filter-chips') ?? '',
		/^Skript dabei .*Selbst verdrahten: Filtert nichts/
	);
	assert.match(api.behaviorNote('accordion') ?? '', /^Skript dabei \(dist\/behaviors\.js\): /);
	assert.equal(api.behaviorNote('button'), null);
	// In den Daten auf jeder Stufe, das ganze behavior-Feld weiter erst ab compact.
	const brief = /** @type {any} */ (api.component('stepper', { detail: 'brief' }));
	assert.match(brief.behaviorNote, /Kein Skript/);
	assert.equal(brief.behavior, undefined);
});

test('--props: Bedingung, erster Satz, Werte mit Etikett und Bedienung', () => {
	const doc = api.propsDoc('teaser');
	const line = (/** @type {string} */ name) => doc.props.find((p) => p.name === name)?.line ?? '';
	assert.match(
		line('rank'),
		/^rank: Text, z\. B\. „1“ \(nur mit layout=ranked\) — Platz in der Rangliste/
	);
	assert.match(line('titleSize'), /smaller \(Kleiner\)/);
	assert.match(line('titleSize'), /default\* \(Normal\)/);
	assert.match(line('frequency'), /\(nur mit layout=cell und subject=podcastSeries\)/);
	for (const p of doc.props) assert.ok(p.summary.length <= 82, `${p.name}: ${p.summary}`);

	const text = execFileSync('node', [CLI, 'component', 'teaser', 'bookmark', '--props'], {
		encoding: 'utf8'
	});
	assert.match(text, /^rank: .*\(nur mit layout=ranked\)/m);
	assert.match(text, /^bookmark — Werte für values/m);
	assert.match(text, /^Bedienung: Kein Skript: aria-pressed/m);

	const lean = JSON.parse(
		leanJson('zds_component', api.component('stepper', { detail: 'brief' }), {
			slug: 'stepper',
			detail: 'props'
		}) ?? '{}'
	);
	assert.match(lean.behavior, /^Kein Skript/);
	assert.match(lean.values.value, /^Text, z\. B\. „2“ — /);
});
