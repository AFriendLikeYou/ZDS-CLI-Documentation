// @ts-check
// Abgleich der Merkliste, Gefolgten Inhalte und Homepage mit zeit.de (30.11.2026): die Werte und
// Varianten, die die gemessenen Abweichungen behoben haben. Gemessen wird mit evals/zeitde-abgleich.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

const css = (/** @type {string} */ slug) =>
	readFileSync(new URL(`../src/components/${slug}/${slug}.css`, import.meta.url), 'utf8');

test('page-header titleSize=small: Titel der Merkliste, h1 bleibt', () => {
	const html = api.render('page-header', { title: 'Ihre Merkliste', titleSize: 'small' });
	assert.match(html, /<header class="z-page-header z-page-header--small">/);
	assert.match(html, /<h1 class="z-page-header__title">Ihre Merkliste<\/h1>/);
	assert.match(
		css('page-header'),
		/\.z-page-header--small \.z-page-header__title \{[^}]*fontsize-24/
	);
	assert.match(api.template('bookmarks').html, /z-page-header--small/);
});

test('carousel variant=shop: Folien 20rem wie zon-carousel[variant=shop], auf der Homepage', () => {
	assert.match(api.render('carousel', { variant: 'shop' }), /class="z-carousel z-carousel--shop /);
	assert.match(css('carousel'), /\.z-carousel\.z-carousel--shop \{[^}]*slide-width: 20rem/);
	const html = api.template('homepage').html;
	const shop = html.slice(html.indexOf('aria-label="ZEIT Shop"') - 120);
	assert.match(shop, /^[^>]*z-carousel--shop/m);
});

test('section withSubtitle: Unterzeile in der Überschrift, ohne Schalter kein Markup', () => {
	const plain = api.render('section', {});
	assert.doesNotMatch(plain, /z-section__subtitle/);
	assert.equal(api.render('section', { subtitle: 'egal' }), plain);
	const html = api.render('section', { withSubtitle: true, subtitle: 'Podcasts denen Sie folgen' });
	assert.match(
		html,
		/<h2 class="z-section__title"[^>]*>Neu im Ressort<span class="z-section__subtitle">Podcasts denen Sie folgen<\/span><\/h2>/
	);
	assert.equal(api.template('feed').html.match(/z-section__subtitle/g)?.length, 5);
});

test('teaser tile mit podcastSeries: quadratisches Cover, Artikel-Kachel unverändert', () => {
	const cover = api.render('teaser', { layout: 'tile', subject: 'podcastSeries' });
	assert.match(
		cover,
		/z-teaser__media-addition--podcastcover" src="[^"]+" width="110" height="110"/
	);
	assert.doesNotMatch(api.render('teaser', { layout: 'tile' }), /podcastcover/);
	assert.doesNotMatch(
		api.render('teaser', { layout: 'tile', subject: 'podcastSeries', image: false }),
		/z-teaser__media/
	);
	// Im Raster wie .headed-grid>.zon-teaser--tile: Bild 5,5rem, kein zusätzlicher Abstand.
	assert.match(css('teaser'), /\.z-grid > \.z-teaser--tile \.z-teaser__media \{\s*height: 5\.5rem/);
	assert.match(
		css('teaser'),
		/\.z-teaser--tile:not\(\.z-grid > \.z-teaser--tile\) \+ \.z-teaser--list/
	);
});
