import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { COMPONENTS } from '../src/core/registry.js';

// Regeln aus Sätzen der Layout-Rezepte (src/templates/recipes.js), die vorher nur als Text dastanden.
const NEW = [
	'button/action-last',
	'search-form/filter-place',
	'toggle/no-save',
	'carousel/min-items'
];
const rules = (html) =>
	api
		.check(html)
		.findings.filter((f) => NEW.includes(f.rule))
		.map((f) => f.rule);

const field = (id) =>
	`<div class="z-input"><label class="z-input__label" for="${id}">Feld</label><input class="z-input__field" id="${id}" type="text"></div>`;
const primary = () => api.render('button', { variant: 'primary', label: 'Absenden' });
const teaser = (layout) => api.render('teaser', { layout });
const section = (inner) => `<section class="z-section">${inner}</section>`;

test('Rezept-Regeln: keine Vorlage bekommt einen neuen Befund', () => {
	for (const t of api.listTemplates())
		assert.deepEqual(rules(api.template(t.name).html), [], t.name);
});

test('Rezept-Regeln: jede Regel hat Text, Fix, Level warn und steht in einem Rezept', () => {
	const ids = new Set(api.listRecipes().flatMap((r) => r.checks));
	for (const id of NEW) {
		const rule = COMPONENTS.get(id.split('/')[0]).def.rules.find((r) => r.id === id);
		assert.ok(rule, `${id} fehlt`);
		assert.equal(rule.level, 'warn', id);
		assert.ok(rule.text && rule.fix, `${id}: text oder fix fehlt`);
		assert.ok(ids.has(id), `${id} steht in keinem Rezept`);
	}
});

test('button/action-last: Hauptaktion nach den Feldern, nicht davor', () => {
	const found = api
		.check(`<form>${primary()}${field('a')}${field('b')}</form>`)
		.findings.filter((f) => f.rule === 'button/action-last');
	assert.equal(found.length, 1);
	assert.ok(found[0].line, 'Meldung mit Zeile');
	assert.deepEqual(rules(`<form>${field('a')}${field('b')}${primary()}</form>`), []);
	assert.deepEqual(
		rules(`<form>${field('a')}${primary()}${field('b')}</form>`),
		['button/action-last'],
		'auch ein Feld nach der Aktion'
	);
	assert.deepEqual(
		rules(`<form>${field('a')}${primary()}${field('b')}${primary()}</form>`),
		[],
		'mehrstufig: die letzte Aktion steht am Ende'
	);
	assert.deepEqual(rules(`<div>${primary()}${field('a')}</div>`), [], 'nur in einem <form>');
});

test('search-form/filter-place: Filter über den Treffern, nicht daneben oder darunter', () => {
	const form = api.render('search-form', { layout: 'open' });
	const list = teaser('list') + teaser('list');
	const grid = (columns) =>
		`<div class="z-grid z-grid--${columns}"><div>${form}</div><div>${list}</div></div>`;
	assert.deepEqual(rules(section(grid('narrow-wide'))), ['search-form/filter-place']);
	assert.deepEqual(rules(section(grid('wide-narrow'))), ['search-form/filter-place']);
	assert.deepEqual(rules(section(list + form)), ['search-form/filter-place']);
	assert.deepEqual(rules(section(form + list)), []);
	assert.deepEqual(
		rules(`<main>${section(list)}${section(form)}</main>`),
		[],
		'eine Liste in einem anderen Abschnitt darüber zählt nicht'
	);
});

// teaser/lead-first und teaser/one-wide gab es am 30.11.2026 für wenige Stunden. Entfernt, weil zeit.de selbst
// anders baut: Themen- und Schwerpunktseite setzen nach je zwei Standard-Teasern einen breiten (ssWssW…), das
// Ressort mehrere breite in einem Bereich (WsWssWss…).

test('toggle/no-save: kein Speichern-Knopf in einem Abschnitt nur mit Schaltern', () => {
	const toggles =
		api.render('toggle', { label: 'Newsletter' }) + api.render('toggle', { label: 'Push' });
	assert.deepEqual(rules(section(toggles + primary())), ['toggle/no-save']);
	assert.deepEqual(rules(`<form>${toggles}<button type="submit">Speichern</button></form>`), [
		'toggle/no-save'
	]);
	assert.deepEqual(rules(section(toggles)), []);
	assert.deepEqual(
		rules(section(`<form>${toggles}${field('name')}${primary()}</form>`)),
		[],
		'mit einem anderen Feld speichert der Knopf die Angaben'
	);
	assert.deepEqual(rules(section(toggles) + section(field('n') + primary())), []);
});

test('carousel/min-items: Karussell ab drei Einträgen', () => {
	const carousel = (n) =>
		api
			.render('carousel', { label: 'Videos' })
			.replace(/<!--[^]*?-->/, Array.from({ length: n }, () => teaser('poster')).join(''));
	assert.deepEqual(rules(carousel(2)), ['carousel/min-items']);
	assert.deepEqual(rules(carousel(1)), ['carousel/min-items']);
	assert.deepEqual(rules(carousel(3)), []);
	assert.deepEqual(
		rules(api.render('carousel', { label: 'Videos' })),
		[],
		'leer: wird noch gefüllt'
	);
});
