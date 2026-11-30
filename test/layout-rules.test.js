import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

const NEW = /^(?:grid\/columns-fit|grid\/form-fields|page\/one-surface|style\/reorder)$/;
const rules = (html) =>
	api
		.check(html)
		.findings.filter((f) => NEW.test(f.rule))
		.map((f) => f.rule);
const teaser = () => ({ slug: 'teaser', values: { layout: 'list' } });
const field = (type) =>
	`<div class="z-input"><label for="f">Feld</label><input id="f" type="${type}"></div>`;

test('Layout-Regeln: alle zeit.de-Vorlagen bleiben ohne neue Befunde', () => {
	for (const t of api.listTemplates({}))
		assert.deepEqual(rules(api.template(t.name, {}).html), [], t.name);
});

test('grid/columns-fit: featured braucht drei, narrow-wide zwei, halves eine gerade Zahl', () => {
	const grid = (columns, n) =>
		api.render('grid', { columns }, { children: Array.from({ length: n }, teaser) });
	assert.deepEqual(rules(grid('featured', 2)), ['grid/columns-fit']);
	assert.deepEqual(rules(grid('featured', 3)), []);
	assert.deepEqual(rules(grid('narrow-wide', 3)), ['grid/columns-fit']);
	assert.deepEqual(rules(grid('halves', 3)), ['grid/columns-fit']);
	assert.deepEqual(rules(grid('halves', 4)), []);
	assert.deepEqual(rules(grid('auto', 5)), [], 'auto darf eine offene letzte Zeile haben');
});

test('grid/form-fields: drei Freitext-Felder nebeneinander nur in Gruppe oder auto-narrow', () => {
	const three = [field('text'), field('email'), field('text')]
		.map((f) => `<div>${f}</div>`)
		.join('');
	assert.deepEqual(rules(`<div class="z-grid z-grid--auto">${three}</div>`), ['grid/form-fields']);
	assert.deepEqual(rules(`<div class="z-grid z-grid--auto-narrow">${three}</div>`), []);
	assert.deepEqual(
		rules(
			`<fieldset><legend>Geburtstag</legend><div class="z-grid z-grid--auto">${three}</div></fieldset>`
		),
		[]
	);
	const numbers = [field('number'), field('number'), field('date')]
		.map((f) => `<div>${f}</div>`)
		.join('');
	assert.deepEqual(
		rules(`<div class="z-grid z-grid--auto">${numbers}</div>`),
		[],
		'kurze Werte zählen nicht als Freitext'
	);
});

test('page/one-surface: eine Fläche je Seite, Kacheln einer Reihe zählen einmal', () => {
	assert.deepEqual(
		rules('<main><div class="z-box">a</div><div class="z-notice-box">b</div></main>'),
		['page/one-surface']
	);
	assert.deepEqual(rules('<main><div class="z-notice-box">b</div></main>'), []);
	assert.deepEqual(
		rules(
			'<main><div class="z-grid z-grid--halves"><article class="z-teaser z-teaser--tile z-teaser--list">a</article><article class="z-teaser z-teaser--tile z-teaser--list">b</article></div></main>'
		),
		[]
	);
	assert.deepEqual(
		rules('<div class="z-box">a</div><div class="z-box">b</div>'),
		[],
		'ohne <main> kein Seitenbefund'
	);
});

test('style/reorder: order und -reverse melden, order: 0 nicht', () => {
	assert.deepEqual(rules('<style>.a { order: 2 }</style>'), ['style/reorder']);
	assert.deepEqual(rules('<style>.a { flex-direction: column-reverse }</style>'), [
		'style/reorder'
	]);
	assert.deepEqual(rules('<style>.a { order: 0 }</style>'), []);
});
