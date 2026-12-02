// Vorschau als Prototyp (01.12.2026, Sören: „es sollte im Prototyp keine echten Links oder Adressen
// gesetzt werden“): Bildadressen werden Farbverläufe, Links nach außen zeigen auf „#“.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prototypeNote, prototypeOnly } from '../src/mcp/prototype-only.js';

test('prototypeOnly: Bildadressen werden Verläufe, data:-Bilder bleiben', () => {
	const html =
		'<img class="a" src="https://i.example.org/1.jpg" srcset="https://i.example.org/1@2x.jpg 2x" alt="">' +
		'<img src="https://i.example.org/1.jpg" alt=""><img src="/bilder/2.jpg" alt="">' +
		'<img src="data:image/svg+xml,%3Csvg%3E%3C/svg%3E" alt="">';
	const r = prototypeOnly(html);
	assert.equal(r.images, 2);
	assert.ok(!/example\.org|\/bilder\//.test(r.html));
	const srcs = [...r.html.matchAll(/src="([^"]*)"/g)].map((m) => m[1]);
	assert.equal(srcs[0], srcs[1]);
	assert.equal(srcs[0], srcs[2], 'überall das festgelegte Ersatzbild (heller Fliederverlauf)');
	assert.match(decodeURIComponent(srcs[0]), /#e3ddf3/);
	assert.equal(srcs[3], 'data:image/svg+xml,%3Csvg%3E%3C/svg%3E');
	assert.ok(srcs.slice(0, 3).every((s) => /linearGradient/.test(decodeURIComponent(s))));
});

test('prototypeOnly: Links nach außen zeigen auf #, Sprungmarken und neutrale Pfade bleiben', () => {
	const html =
		'<a class="x" href="https://www.youtube.com/watch?v=1">a</a><a href="mailto:a@example.org">b</a>' +
		'<a href="//example.org">c</a><a href="#inhalt">d</a><a href="/adresse-1">e</a>' +
		'<iframe src="https://example.org/embed" title="x"></iframe><video src="https://example.org/v.mp4"></video>';
	const r = prototypeOnly(html);
	assert.equal(r.links, 3);
	assert.ok(!/youtube|example\.org/.test(r.html));
	assert.match(r.html, /href="#inhalt"/);
	assert.match(r.html, /href="\/adresse-1"/);
	assert.match(r.html, /<iframe title="x">/);
});

test('prototypeNote: nur, wenn der Agent Bildadressen gesetzt hat', () => {
	// Links allein melden nichts: Beispiel-Links bringen die Bausteine selbst mit.
	assert.equal(prototypeNote({ images: 0 }), '');
	assert.match(prototypeNote({ images: 2 }), /2 Bildadressen.*gradient/);
});
