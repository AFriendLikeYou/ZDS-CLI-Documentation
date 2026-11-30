// @ts-check
// Themenseite: die drei Teile aus der gespeicherten Seite von zeit.de (30.11.2026) — aufklappbare
// Kernpunkte (wrappable), Ranglisten als Akkordeon (ranking-accordion) und Meldungen (news-list).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

const css = (/** @type {string} */ slug) =>
	readFileSync(new URL(`../src/components/${slug}/${slug}.css`, import.meta.url), 'utf8');

const errors = (/** @type {string} */ html) =>
	api.check(html).findings.filter((f) => f.level === 'error');

test('wrappable: Checkbox mit role=button, label zeigt darauf, beide Beschriftungen', () => {
	const html = api.render('wrappable', { id: 'intro' });
	assert.match(
		html,
		/<input class="z-wrappable__checkbox" type="checkbox" id="intro" role="button">/
	);
	assert.match(html, /<label class="z-wrappable__label z-text-button" for="intro">/);
	assert.match(html, /Mehr anzeigen/);
	assert.match(html, /Weniger anzeigen/);
	assert.match(html, /z-wrappable--uninitialized/);
	assert.match(api.render('wrappable', { open: true }), /role="button" checked>/);
	assert.deepEqual(errors(html), []);
	const broken = html.replace('for="intro"', 'for="other"');
	assert.ok(api.check(broken).findings.some((f) => f.rule === 'wrappable/label-for'));
});

test('text-block collapsible: Wrappable um die Textfläche, Text Block außen; umgekehrt meldet check', () => {
	const html = api.render('text-block', { collapsible: true, collapsibleId: 'kern' });
	assert.match(
		html,
		/^<div class="z-text-block">\n\t<div class="z-wrappable z-wrappable--uninitialized">[\s\S]*<div class="z-wrappable__content">\n\t\t\t<div class="z-text-block__text">/
	);
	assert.match(html, /id="kern"/);
	assert.deepEqual(errors(html), []);
	const inside = api.nest(api.render('wrappable'), [api.render('text-block')]);
	assert.ok(api.check(inside).findings.some((f) => f.rule === 'wrappable/text-block-inside'));
});

test('wrappable: CSS wie zeit.de — 9em, Fokus am label, reduzierte Bewegung, .js', () => {
	const c = css('wrappable');
	assert.match(c, /--grid-animate-height-min-em: 9em/);
	assert.match(c, /\.z-wrappable__checkbox:focus-visible ~ \.z-wrappable__label \{\s*outline/);
	assert.match(
		c,
		/@media screen and \(prefers-reduced-motion: no-preference\) \{\s*\.z-wrappable__content \{\s*transition: grid-template-rows/
	);
	assert.match(c, /\.js \.z-wrappable--uninitialized \.z-wrappable__label \{\s*display: none/);
	assert.ok(api.component('wrappable').behavior?.entries.length);
});

test('ranking-accordion: vier Abschnitte, der erste offen, ids verknüpft, Stellen je Abschnitt', () => {
	const html = api.render('ranking-accordion');
	const titles = [...html.matchAll(/aria-controls="[^"]+">([^<]+)</g)].map((m) => m[1]);
	assert.deepEqual(titles, [
		'Meistgelesen',
		'Beliebt bei Abonnenten',
		'Meistkommentiert',
		'Weitere Themen'
	]);
	assert.equal(html.match(/z-accordion z-ranking-accordion__section is-active/g)?.length, 1);
	assert.equal(html.match(/aria-expanded="true"/g)?.length, 1);
	for (const n of [1, 2, 3, 4]) assert.match(html, new RegExp(`<!-- Rangliste${n}:`));
	assert.deepEqual(errors(html), []);
	assert.ok(
		api
			.component('ranking-accordion')
			.behavior?.entries.some((b) => /nur einer offen/.test(b.effect))
	);
});

test('ranking-accordion: Raster first / second / third wie .kpi-area__teasers', () => {
	const c = css('ranking-accordion');
	assert.match(c, /grid-template-areas: 'first' 'second' 'third'/);
	assert.match(c, /grid-template-areas: 'first second' 'first third'/);
	assert.match(c, /column-gap: var\(--z-ds-space-32\)/);
});

test('news-list: Raster aus News Teasern, zwei Spalten erst ab 61.25em', () => {
	const c = css('news-list');
	assert.match(c, /gap: var\(--z-ds-space-16\) var\(--z-ds-space-32\)/);
	assert.match(
		c,
		/min-width: 61\.25em\) \{\s*\.z-news-list__wrapper \{\s*grid-template-columns: 1fr 1fr/
	);
	const html = api.render('news-list');
	assert.match(html, /<!-- Inhalt:/);
	const wrong = html.replace(/<!-- Inhalt:[^>]*-->/, api.render('teaser'));
	assert.ok(api.check(wrong).findings.some((f) => f.rule === 'news-list/news-teaser'));
});

test('Vorlage topic: Reihenfolge der Live-Seite und gültiges Markup', () => {
	const { html } = api.template('topic');
	const at = (/** @type {string} */ s) => {
		const i = html.indexOf(s);
		assert.ok(i >= 0, `${s} fehlt`);
		return i;
	};
	const order = [
		'class="z-image-header',
		// Wie live (.markup > .wrappable): der Text Block außen, der Wrappable darin.
		'class="z-text-block',
		'class="z-wrappable',
		'class="z-teaser',
		'class="z-pager',
		'class="z-ranking-accordion',
		'class="z-news-list'
	].map(at);
	assert.deepEqual(
		order,
		[...order].sort((a, b) => a - b)
	);
	assert.equal(html.match(/class="z-news-teaser"/g)?.length, 8);
	assert.equal(html.match(/class="z-teaser z-teaser--ranked/g)?.length, 12);
	assert.doesNotMatch(html, /<!-- (Rangliste\d|Inhalt):/);
	assert.deepEqual(errors(html), []);
});
