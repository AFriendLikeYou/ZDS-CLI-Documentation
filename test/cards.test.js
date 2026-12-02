// @ts-check
// Auskunftskarten der Vorschau (cards.js) und die Strecke aus mehreren Seiten
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PREVIEW_TOOLS } from '../src/mcp/preview.js';
import { gapsCard } from '../src/mcp/cards.js';

const run = /** @type {(args: any) => any} */ (PREVIEW_TOOLS[0].run);

test('identify: Baustein in seiner Ausführung, unbekannte Ausführung wird gesagt', () => {
	const r = run({ identify: { slug: 'teaser', variant: 'poster' } });
	assert.match(r.text, /Teaser in der Ausführung „poster“/);
	assert.match(r.data.html, /z-teaser/);
	assert.ok(r.data.answer);
	assert.match(
		run({ identify: { slug: 'teaser', variant: 'gibtsnicht' } }).text,
		/kennt Teaser nicht/
	);
	assert.throws(() => run({ identify: { slug: 'gibtsnicht' } }), /gibt es nicht/);
});

test('review: aus dem System, Abweichung mit nächster Stufe, fehlendes Teil', () => {
	const r = run({
		review: {
			parts: ['Teaser', 'Tabs'],
			values: [
				{ kind: 'space', value: 13 },
				{ kind: 'space', value: 16 },
				{ kind: 'color', value: '#333333' }
			]
		}
	});
	assert.match(r.text, /Aus dem System: Teaser/);
	assert.match(r.text, /13 px weicht ab, nächste Stufe 12 oder 14/);
	assert.match(r.text, /#333333 ist kein Token/);
	assert.match(r.text, /Fehlt: Tabs/);
	assert.match(r.data.html, /Lücke melden/);
	assert.throws(() => run({ review: {} }), /review braucht/);
});

test('texts: jetzt und besser nebeneinander, Begründung ergänzt', () => {
	const r = run({ texts: [{ where: 'Knopf', now: 'Hier klicken', better: 'Abo abschließen' }] });
	assert.match(r.data.html, /Hier klicken/);
	assert.match(r.data.html, /sagt nicht, was passiert/);
	assert.match(r.data.html, /Alle übernehmen/);
});

test('gaps: häufigste zuerst; leere Liste gibt nur Text', () => {
	const md =
		'## Tabs\n- Art: Komponente fehlt\n- Datum: 2026-11-01\n\n## Tabs\n- Datum: 2026-11-02\n\n## Tooltip\n- Datum: 2026-11-03\n';
	const r = gapsCard(md);
	assert.match(r.text, /Tabs: 2×/);
	assert.ok(r.data.html.indexOf('Tabs') < r.data.html.indexOf('Tooltip'));
	assert.equal(gapsCard('').data.answer.textOnly, true);
});

test('flow: Seiten mit Verknüpfungen, kein „Damit weiterarbeiten“ im Text', () => {
	const r = run({
		flow: true,
		variants: [
			{
				name: 'Start',
				slug: 'button',
				values: { label: 'Weiter' },
				links: [{ text: 'Weiter', to: 'Ziel' }]
			},
			{ name: 'Ziel', slug: 'button', values: { label: 'Zurück' } }
		]
	});
	assert.equal(r.data.flow, true);
	assert.deepEqual(r.data.variants[0].links, [{ text: 'Weiter', to: 'Ziel' }]);
	assert.match(r.text, /Strecke aus 2 Seiten/);
	assert.doesNotMatch(r.text, /Damit weiterarbeiten/);
});
