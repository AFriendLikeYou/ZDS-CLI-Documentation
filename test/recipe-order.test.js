// @ts-check
// Sätze der Layout-Rezepte als Regeln (30.11.2026): Takt der Themenseite, ein breiter Teaser auf Serien-
// und Autorenseiten, keine Zwischenüberschriften in der Serie, Gefolgtes vor Vorschlägen, Blättern am
// Ende, Register über der Liste, Platzhalter nie als einzige Beschriftung.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { MARKUP_RULES } from '../src/core/check.js';

const NEW = [
	'teaser/topic-rhythm',
	'teaser/second-wide',
	'teaser/list-headings',
	'teaser/follow-order',
	'pager/last',
	'alphabet-pager/before-list',
	'input/placeholder-only'
];
const rules = (/** @type {string} */ html) =>
	api
		.check(html)
		.findings.filter((f) => NEW.includes(f.rule))
		.map((f) => f.rule);
const std = () => api.render('teaser', { title: 'Eigener Titel' });
const wide = () => api.render('teaser', { layout: 'wide', title: 'Eigener Titel' });
const section = (/** @type {string} */ inner) => `<section class="z-section">${inner}</section>`;
const main = (/** @type {string} */ inner) => `<main>${inner}</main>`;
const imageHeader = '<div class="z-image-header"><h1>Thema</h1></div>';

test('Rezept-Regeln: Stufen, Text und Rezept', () => {
	const inRecipes = new Set(api.listRecipes().flatMap((r) => r.checks));
	for (const id of NEW) {
		const rule = MARKUP_RULES.find((r) => r.id === id);
		assert.ok(rule, `${id} fehlt`);
		assert.equal(rule.level, id === 'input/placeholder-only' ? 'error' : 'warn', id);
		assert.ok(inRecipes.has(id), `${id} steht in keinem Rezept`);
	}
});

test('Rezept-Regeln: keine Vorlage (aus gespeicherten Live-Seiten) bekommt einen Befund', () => {
	for (const { name } of api.listTemplates())
		for (const document of [false, true])
			assert.deepEqual(rules(api.template(name, { document }).html), [], name);
});

test('teaser/topic-rhythm: nur mit Themenkopf, Takt Standard, Standard, breit', () => {
	const good = [std(), std(), wide(), std(), std(), wide(), std()].join('');
	assert.deepEqual(rules(main(imageHeader + section(good))), []);
	const bad = [std(), wide(), std(), std(), wide()].join('');
	assert.deepEqual(rules(main(imageHeader + section(bad))), ['teaser/topic-rhythm']);
	// Ohne Kopf mit Bild (Ressort, Startseite) gilt der Takt nicht.
	assert.deepEqual(rules(main(section(bad))), []);
	// Nur Standard-Teaser: keine Themenseite erkennbar.
	assert.deepEqual(rules(main(imageHeader + section([std(), std(), std(), std()].join('')))), []);
});

test('teaser/second-wide und teaser/list-headings: nur auf Serien- und Autorenseiten', () => {
	const head = '<div class="z-centerpage-header"><h1>Serie</h1></div>';
	assert.deepEqual(rules(main(head + wide() + section(std() + std()))), []);
	assert.deepEqual(rules(main(head + wide() + section(std() + wide() + std()))), [
		'teaser/second-wide'
	]);
	assert.deepEqual(
		rules(main('<div class="z-author-header"><h1>Name</h1></div>' + section(wide() + wide()))),
		['teaser/second-wide']
	);
	assert.deepEqual(rules(main(section(wide() + std() + wide()))), []);
	assert.deepEqual(rules(main(head + section(std() + '<h2>Teil zwei</h2>' + std()))), [
		'teaser/list-headings'
	]);
	// Überschrift vor oder nach der Liste und ohne Serienkopf: still.
	assert.deepEqual(rules(main(head + '<h2>Alle Folgen</h2>' + section(std() + std()))), []);
	assert.deepEqual(rules(main(section(std() + '<h2>Teil zwei</h2>' + std()))), []);
});

test('teaser/follow-order: Gefolgtes über den Vorschlägen', () => {
	const t = api.template('following').html;
	assert.deepEqual(rules(t), []);
	const sections = [...t.matchAll(/<section class="z-section"[\s\S]*?<\/section>/g)].map(
		(m) => m[0]
	);
	const [followed, ...rest] = sections;
	const moved = t
		.replace(followed, '')
		.replace(rest[rest.length - 1], rest[rest.length - 1] + followed);
	assert.deepEqual(rules(moved), ['teaser/follow-order']);
});

test('pager/last: Blättern nach der Liste, Ranglisten und Meldungen dürfen folgen', () => {
	const pager = section(api.render('pager'));
	assert.deepEqual(rules(main(section(std() + std()) + pager)), []);
	assert.deepEqual(rules(main(pager + section(std() + std()))), ['pager/last']);
	assert.deepEqual(rules(main(section(std()) + pager + api.render('ranking-accordion'))), []);
});

test('alphabet-pager/before-list: Register über der Namensliste', () => {
	const t = api.template('author-directory').html;
	assert.deepEqual(rules(t), []);
	const register =
		/<section class="z-section">(?:(?!<\/section>)[\s\S])*?z-alphabet-pager[\s\S]*?<\/section>/.exec(
			t
		)?.[0];
	assert.ok(register);
	const moved = t.replace(register, '').replace('</main>', `${register}</main>`);
	assert.deepEqual(rules(moved), ['alphabet-pager/before-list']);
});

test('input/placeholder-only: Fehler ohne sichtbares Label, Suchfelder ausgenommen', () => {
	const found = (/** @type {string} */ html) =>
		api
			.check(html)
			.findings.filter((f) => /input|placeholder/.test(f.rule))
			.map((f) => `${f.level} ${f.rule}`);
	// Ganz ohne Namen: zds/input-label, ein Fehler (nur beim Suchfeld eine Warnung).
	assert.deepEqual(found('<input id="a" type="email" placeholder="E-Mail-Adresse">'), [
		'error zds/input-label'
	]);
	const second = '<label for="z">Ort</label><input id="z">';
	assert.deepEqual(
		found(
			`<form><label class="visually-hidden" for="a">Name</label><input id="a" placeholder="Vor- und Nachname">${second}</form>`
		),
		['error input/placeholder-only']
	);
	assert.deepEqual(
		found(`<form><input aria-label="Name" placeholder="Vor- und Nachname">${second}</form>`),
		['error input/placeholder-only']
	);
	// Ein einzelnes Feld mit verstecktem Label ist erlaubt (input hideLabel, wie die Suche von zeit.de).
	assert.deepEqual(
		found(
			'<form><label class="visually-hidden" for="a">Ort</label><input id="a" placeholder="Zum Beispiel Hamburg"><button>Los</button></form>'
		),
		[]
	);
	assert.deepEqual(
		found('<label for="a">Name</label><input id="a" placeholder="Zum Beispiel Anna">'),
		[]
	);
	// Suche: zds/input-label bleibt die Warnung, die es war.
	assert.deepEqual(found('<input type="search" placeholder="Suche">'), ['warn zds/input-label']);
	assert.deepEqual(
		found('<form role="search"><input aria-label="Suchbegriff" placeholder="Suche"></form>'),
		[]
	);
	// .z-input__field ohne jede Beschriftung meldet input/label, nicht doppelt.
	assert.deepEqual(found('<input class="z-input__field" id="b" placeholder="Name">'), [
		'error input/label'
	]);
});
