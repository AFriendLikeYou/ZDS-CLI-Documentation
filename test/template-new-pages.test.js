// @ts-check
// Merkliste, Gefolgte Inhalte und Homepage nach den gespeicherten Seiten von zeit.de (30.11.2026).
// Gemessen wird mit evals/zeitde-abgleich.mjs; hier steht, was sich ohne Browser festhalten lässt.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

const NEW = ['bookmarks', 'feed', 'homepage'];
const others = (/** @type {any} */ f) =>
	api.check(f).findings.filter((x) => x.rule !== 'zds/placeholder-text');

test('Neue Vorlagen: eine h1, nur Platzhalter-Hinweise, ohne Brotkrumen wie live', () => {
	for (const name of NEW) {
		const { html } = api.template(name);
		assert.equal(html.match(/<h1\b/g)?.length, 1, name);
		assert.deepEqual(others(html), [], name);
		assert.deepEqual(others(api.template(name, { document: true }).html), [], `${name} --document`);
		assert.doesNotMatch(html, /z-breadcrumbs/, name);
	}
});

test('Neue Vorlagen: Stichwörter gehören keiner anderen Vorlage und keinem anderen Rezept', () => {
	const mine = new Set(
		api
			.listTemplates()
			.filter((t) => NEW.includes(t.name))
			.flatMap((t) => t.keywords)
	);
	for (const t of api.listTemplates())
		if (!NEW.includes(t.name))
			for (const k of t.keywords) assert.ok(!mine.has(k), `„${k}“ auch in ${t.name}`);
	const own = new Set(['bookmark-list', 'followed-feed', 'homepage']);
	for (const r of api.listRecipes())
		if (!own.has(r.name))
			for (const k of r.keywords) assert.ok(!mine.has(k), `„${k}“ auch im Rezept ${r.name}`);
	assert.equal(api.template('bookmarks').recipe?.recipe, 'bookmark-list');
	assert.equal(api.template('feed').recipe?.recipe, 'followed-feed');
	assert.equal(api.template('homepage').recipe?.recipe, 'homepage');
});

test('Merkliste: Pillen über der Liste, Beiträge ohne Datum, Blättern am Ende', () => {
	const { html } = api.template('bookmarks');
	assert.ok(html.indexOf('z-filter-chips') < html.indexOf('z-teaser--standard'));
	assert.ok(html.lastIndexOf('z-teaser--standard') < html.indexOf('z-pager'));
	assert.doesNotMatch(html, /z-teaser__datetime/);
	assert.match(html, /<h1 class="z-page-header__title">Ihre Merkliste<\/h1>/);
	// Live haben einige Beiträge kein Bild.
	const teasers = html.split('<article class="z-teaser z-teaser--standard">').slice(1);
	assert.ok(teasers.some((t) => !/z-teaser__media/.test(t.split('</article>')[0])));
});

test('Gefolgte Inhalte: je Art erst das Neue im Karussell, dann wem man folgt', () => {
	const { html } = api.template('feed');
	const titles = [...html.matchAll(/class="z-section__title"[^>]*>(?:<a[^>]*>)?([^<]+)/g)].map(
		(m) => m[1]
	);
	assert.deepEqual(titles, [
		'Neue Artikel',
		'Ihre Lieblingsautoren',
		'Ihre Lieblingspodcasts',
		'Neue Artikel',
		'Ihre Lieblingsserien'
	]);
	assert.equal(html.match(/>Inhalte verwalten </g)?.length, 3);
	// Keine Folgen-Zeilen: Verwalten ist die Vorlage following.
	assert.doesNotMatch(html, /z-teaser--cell-follow/);
	assert.match(html, /<h1 class="z-page-header__title">Gefolgte Inhalte<\/h1>/);
});

test('Homepage: jede Bereichsart einmal, Fehlendes als Gap Marker', () => {
	const { html } = api.template('homepage');
	const gaps = [...html.matchAll(/data-zds-gap="([^"]+)"/g)].map((m) => m[1]);
	assert.deepEqual(gaps, [
		'Kurzüberblick',
		'Themen-Cluster',
		'Karussell mit Standard-Teasern',
		'Video-Bereich'
	]);
	assert.equal(html.match(/z-teaser--is-lead/g)?.length, 1);
	for (const part of [
		'z-ranking-accordion',
		'z-teaser--printbox',
		'z-section__topics',
		'z-follow-button--heading',
		'z-shop-teaser',
		'z-news-list',
		'z-carousel--kiosk'
	])
		assert.match(html, new RegExp(part), part);
	// Der Aufmacher steht vor allen anderen Teasern.
	assert.ok(html.indexOf('z-teaser--is-lead') < html.indexOf('z-teaser--standard'));
});
