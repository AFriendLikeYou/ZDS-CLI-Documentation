// Teaser-Layout „Cell Folgen“ (zeit.de .zon-teaser--cell-follow) nach der gespeicherten Seite
// „Folgen verwalten“ (30.11.): Bild, Name als Link, Follow Button rechts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

const page = (/** @type {string} */ body) =>
	`<!doctype html><html lang="de"><head><title>Folgen</title></head><body><main>${body}</main></body></html>`;

const errors = (/** @type {string} */ html) =>
	api.check(page(html)).findings.filter((f) => f.rule.startsWith('teaser/'));

test('Cell Folgen: Klassen, Name als Link, Bild und Follow Button mit aria-pressed', () => {
	const html = api.render('teaser', {
		layout: 'cellFollow',
		subject: 'author',
		title: 'Robert Pausch',
		href: 'https://www.zeit.de/autoren/P/Robert_Pausch/index'
	});
	assert.match(html, /<article class="z-teaser z-teaser--cell-follow z-teaser--is-author">/);
	assert.match(html, /<img src="data:image\/svg[^"]*" width="64" height="64" alt="">/);
	assert.match(
		html,
		/<a class="z-teaser__link" href="https:\/\/www\.zeit\.de\/autoren\/P\/Robert_Pausch\/index">\s*<h3 class="z-teaser__heading">\s*<span class="z-teaser__title z-teaser__title--extrasmall">Robert Pausch<\/span>/
	);
	assert.match(html, /aria-hidden="true">Robert Pausch<\/a>/);
	assert.match(
		html,
		/<button type="button" class="z-button z-follow-button" aria-pressed="false">Folgen<\/button>\s*<\/div>\s*<\/article>/
	);
	assert.doesNotMatch(
		html,
		/z-teaser__kicker|z-teaser__summary|z-teaser__byline|z-teaser__actions/
	);
	assert.match(
		api.render('teaser', { layout: 'cellFollow', followLabel: 'Serie folgen' }),
		/>Serie folgen</
	);
	assert.match(
		api.render('teaser', { layout: 'cellFollow', subject: 'podcastSeries' }),
		/z-teaser--cell-follow z-teaser--is-podcast-series/
	);
	assert.match(
		api.render('teaser', { layout: 'cellFollow', imageSrc: '/a.jpg' }),
		/<img src="\/a\.jpg" width="64" height="64"/
	);
	assert.doesNotMatch(api.render('teaser', { layout: 'cellFollow', image: false }), /<figure/);
});

test('Cell Folgen: api.check meldet keinen Befund, auch für mehrere Zeilen', () => {
	const rows = ['author', 'podcastSeries', 'article']
		.map((subject) => api.render('teaser', { layout: 'cellFollow', subject, title: 'Name' }))
		.join('\n');
	assert.deepEqual(api.check(rows).findings, []);
});

test('Cell Folgen: andere Layouts bleiben unverändert', () => {
	assert.match(api.render('teaser', {}), /<article class="z-teaser z-teaser--standard">/);
	const cell = api.render('teaser', { layout: 'cell', subject: 'author' });
	assert.match(cell, /class="z-teaser z-teaser--cell z-teaser--is-author"/);
	assert.match(cell, /width="84" height="84"/);
	assert.doesNotMatch(cell, /z-follow-button|cell-follow/);
	assert.doesNotMatch(api.render('teaser', { layout: 'list' }), /z-follow-button/);
});

test('teaser/one-layout: zwei Layout-Klassen bleiben gemeldet (Warnung, einmal), auch mit cell-follow', () => {
	const one = api.render('teaser', { layout: 'cellFollow' });
	assert.ok(!errors(one).some((f) => f.rule === 'teaser/one-layout'));
	for (const extra of ['z-teaser--cell', 'z-teaser--list', 'z-teaser--standard']) {
		const two = one.replace('z-teaser--cell-follow', `z-teaser--cell-follow ${extra}`);
		assert.ok(
			errors(two).some((f) => f.rule === 'teaser/one-layout' && f.level === 'warn') &&
				!api.check(page(two)).findings.some((f) => f.rule === 'zds/variant-conflict'),
			extra
		);
	}
	const none = one.replace(' z-teaser--cell-follow', '');
	assert.ok(errors(none).some((f) => f.rule === 'teaser/one-layout'));
});
