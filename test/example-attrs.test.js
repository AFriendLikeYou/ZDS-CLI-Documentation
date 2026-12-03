// @ts-check
// Beispielwerte in Attributen und Teiltexten (zds/default-text), 30.11.2026: Auf Agenten-Seiten standen
// Zeitstempel und Adressen der Beispiel-Teaser zwischen eigenen Texten.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

const page = (/** @type {string} */ body) => `<main>${body}</main>`;
const defaults = (/** @type {string} */ html) =>
	api.check(html).findings.filter((f) => f.rule === 'zds/default-text');

test('default-text: Artikeladresse und Zeitstempel der Vorgabe im Attribut', () => {
	const html = page(
		'<article class="z-teaser"><a href="https://www.zeit.de/2026/51/jugendarbeitslosigkeit-grossbritannien">Eigener Titel über Wohnungsbau</a><time datetime="2026-11-27T19:01:21+01:00">3. Dezember</time></article>'
	);
	const found = defaults(html);
	assert.equal(found.length, 2, JSON.stringify(found));
	assert.match(found[0].message, /href/);
	assert.match(found[1].message, /datetime/);
	// Relativ geschrieben und als Teilen-Link (kodiert) zählt dieselbe Adresse auch.
	assert.equal(
		defaults(page('<a href="/2026/51/jugendarbeitslosigkeit-grossbritannien">Eigener Text</a>'))
			.length,
		1
	);
	assert.equal(
		defaults(
			page(
				'<a href="whatsapp://send?text=https%3A%2F%2Fwww.zeit.de%2Fwirtschaft%2F2026-11%2Fgucci-preise-luxus">Teilen</a>'
			)
		).length,
		1
	);
});

test('default-text: Bildbeschreibung der Vorgabe im alt', () => {
	const found = defaults(page('<img src="a.jpg" alt="Eine Gucci-Filiale von außen">'));
	assert.equal(found.length, 1);
	assert.match(found[0].message, /alt/);
});

test('default-text: keine Fehlalarme bei allgemeinen Werten', () => {
	const html = page(
		[
			'<a href="https://www.zeit.de/wirtschaft">Wirtschaft</a>',
			'<a href="/thema-1">Thema</a><a href="/adresse-1">Adresse</a><a href="#">Oben</a><a href="/">Start</a>',
			'<a href="https://www.zeit.de/2026/51/index">Ausgabe 51</a>',
			'<time datetime="2026-11-25">25.11.</time>',
			'<input class="z-input__field" value="Politik"><input value="25">',
			'<p>Die Politik der Mode: 45 Min. Lesezeit, zuletzt vor 2 Stunden geändert.</p>'
		].join('')
	);
	assert.deepEqual(defaults(html), []);
});

test('default-text: Beispielbegriff in Anführungszeichen als Teil eines Satzes', () => {
	const found = defaults(
		page(
			'<div class="z-search-counter"><h2 class="z-search-counter__hits">12 Suchergebnisse für »Atomkraft«</h2></div>'
		)
	);
	assert.equal(found.length, 1);
	assert.match(found[0].message, /Atomkraft/);
	// Ohne Anführungszeichen ist ein einzelnes Wort ein normales Wort.
	assert.deepEqual(
		defaults(
			page(
				'<div class="z-search-counter"><h2 class="z-search-counter__hits">Alles über Atomkraft</h2></div>'
			)
		),
		[]
	);
});

test('Vorlagen: neutrale Adressen statt Artikeladressen, Zeitstempel als Datum', () => {
	const html = api.template('ressort').html;
	assert.doesNotMatch(html, /jugendarbeitslosigkeit-grossbritannien/);
	assert.match(html, /href="\/adresse-\d+"/);
	assert.doesNotMatch(html, /datetime="2026-11-27T/);
	// Neutrale Adressen meldet check weder als Beispiel noch als Fehler.
	for (const { name } of api.listTemplates())
		for (const document of [false, true]) {
			const rest = api
				.check(api.template(name, { document }).html)
				.findings.filter((f) => !['zds/placeholder-text', 'zds/proposal'].includes(f.rule));
			assert.deepEqual(rest, [], `${name}${document ? ' --document' : ''}`);
		}
});
