import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

// Befunde aus dem A/B-Test mit Rezepten (30.11.2026) und die Regeln daraus.
const rules = (html, re) =>
	api
		.check(html)
		.findings.filter((f) => re.test(f.rule))
		.map((f) => f.rule);

test('search-form: Jahre von–bis und eigene Gruppe in einem Formular, ohne Befund', () => {
	const html = api.render('search-form', {
		layout: 'open',
		period: 'years',
		groupLabel: 'Ressort',
		groupItems: 'Politik; Wirtschaft; Kultur; Wissen'
	});
	assert.match(html, /search-query-from/);
	assert.match(html, /<legend class="z-search-form__legend">Ressort<\/legend>/);
	assert.equal((html.match(/z-checkbox__label/g) ?? []).length, 4);
	assert.deepEqual(api.check(html).findings, []);
	assert.match(api.render('search-form', { layout: 'open' }), /24 Stunden/, 'Vorgabe unverändert');
});

test('empty-state: Block ohne Befund, Rezept list-with-filter verweist darauf', () => {
	assert.deepEqual(
		api
			.check(api.template('empty-state').html)
			.findings.map((f) => f.rule)
			.filter((r) => r !== 'zds/placeholder-text'),
		[]
	);
	assert.match(api.recipe('list-with-filter').states.leer, /empty-state/);
});

test('Vorlagen: Themenleiste im Seitenkopf als Platzhalter statt echter Themen', () => {
	const html = api.template('ressort').html;
	assert.ok(!html.includes('Ukraine-Liveblog'));
	assert.match(html, /\[Thema 1\]/);
});

test('Neue Regeln: Stufen, ausgeblendet, Schatten, Versalien, Linkziel', () => {
	const re = /style\/(breakpoint|hidden-mobile|shadow|caps)|zds\/link-purpose/;
	assert.deepEqual(rules('<style>@media (min-width: 50em) { .a { color: red } }</style>', re), [
		'style/breakpoint'
	]);
	assert.deepEqual(rules('<style>@media (min-width: 48em) { .a { color: red } }</style>', re), []);
	assert.deepEqual(
		rules('<style>@media (max-width: 47.999em) { .a { display: none } }</style>', re),
		['style/hidden-mobile']
	);
	assert.deepEqual(rules('<style>.a { box-shadow: 0 2px 4px #000 }</style>', re), ['style/shadow']);
	assert.deepEqual(rules('<style>.a:focus-visible { box-shadow: 0 0 0 2px red }</style>', re), []);
	assert.deepEqual(rules('<style>.a { text-transform: uppercase }</style>', re), ['style/caps']);
	assert.deepEqual(rules('<main><a href="/x">Mehr</a></main>', re), ['zds/link-purpose']);
	assert.deepEqual(rules('<main><a href="/x">Alle Artikel zum Klima</a></main>', re), []);
	for (const t of api.listTemplates())
		assert.deepEqual(rules(api.template(t.name).html, re), [], t.name);
});

test('grid/form-fields: Zahlenfelder (inputmode numeric) zählen nicht als Freitext', () => {
	const num = (id) => api.render('input', { id, label: id, type: 'number' });
	const html = `<div class="z-grid z-grid--auto"><div>${num('a')}</div><div>${num('b')}</div><div>${num('c')}</div></div>`;
	assert.deepEqual(rules(html, /grid\/form-fields/), []);
});

test('zds/default-text: Beispielthemen im Seitenkopf auch neben Platzhaltern', () => {
	const page = api.pageDocument(
		api.render(
			'page',
			{},
			{
				children: {
					Kopf: [{ slug: 'header' }],
					Inhalt: [{ slug: 'page-header', values: { title: '[Titel]' } }]
				}
			}
		)
	);
	assert.ok(rules(page, /zds\/default-text/).length >= 2);
	for (const t of api.listTemplates())
		assert.deepEqual(rules(api.template(t.name).html, /zds\/default-text/), [], t.name);
});
