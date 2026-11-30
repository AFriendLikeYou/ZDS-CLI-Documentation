// @ts-check
// Abgleich mit zeit.de (30.11.2026): Bereichstitel der Autorenseite, Fragebogen im Autorenkopf, Pfeil im
// Text Button (.headed-readmore a), Fehlerzustand und Link in der Checkbox.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

const css = (/** @type {string} */ slug) =>
	readFileSync(new URL(`../src/components/${slug}/${slug}.css`, import.meta.url), 'utf8');
const errors = (/** @type {string} */ html) =>
	api.check(html).findings.filter((f) => f.level === 'error');

test('section titleSize small: 20 px und Zeilenhöhe 1,5 wie .author__subheadline', () => {
	assert.match(
		api.render('section', { titleSize: 'small' }),
		/class="z-section z-section--title-small"/
	);
	assert.match(
		css('section'),
		/\.z-section--title-small \.z-section__title \{\s*font-size: var\(--z-ds-fontsize-20\);\s*line-height: var\(--z-ds-lineheight-15\)/
	);
	assert.equal(api.template('author').html.match(/z-section--title-small/g)?.length, 2);
});

test('author-header withQuestions: Stelle „Fragebogen“ im Profil unter der Biografie', () => {
	const html = api.render(
		'author-header',
		{ withQuestions: true },
		{ children: { Fragebogen: [{ slug: 'author-questions' }] } }
	);
	assert.match(
		html,
		/<div class="z-author-header__profile">\n\t\t<p>[^<]+<\/p>\n\t\t<div class="z-author-questions">/
	);
	assert.doesNotMatch(api.render('author-header'), /Fragebogen/);
	// Ohne Biografie steht die Stelle trotzdem im Profil.
	assert.match(
		api.render('author-header', { bio: '', withQuestions: true }),
		/<div class="z-author-header__profile">\n\t\t<!-- Fragebogen:/
	);
	const page = api.template('author').html;
	assert.ok(page.indexOf('z-author-questions') < page.indexOf('z-author-header__following'));
	assert.deepEqual(errors(page), []);
});

test('text-button arrow: Pfeil hinter der Beschriftung wie .headed-readmore a', () => {
	const html = api.render('text-button', { element: 'link', label: 'Alle Podcasts', arrow: true });
	assert.match(
		html,
		/>Alle Podcasts <svg class="z-text-button__arrow z-icon-stroke" width="14" height="14"[^>]*aria-hidden="true"><path d="m4 1 6 6-6 6"><\/path><\/svg><\/a>$/
	);
	assert.match(api.template('following').html, /z-text-button__arrow/);
});

test('checkbox: Fehlerzustand mit Text und aria-describedby, Link in der Beschriftung', () => {
	const html = api.render('checkbox', {
		label: 'Ich habe die Datenschutzerklärung gelesen.',
		linkText: 'Datenschutzerklärung',
		href: '/datenschutz',
		error: true,
		errorText: 'Bitte setzen Sie den Haken.',
		id: 'consent'
	});
	assert.match(html, /aria-invalid="true" aria-describedby="consent-error"/);
	assert.match(html, /Ich habe die <a href="\/datenschutz">Datenschutzerklärung<\/a> gelesen\./);
	assert.match(
		html,
		/<p class="z-checkbox__error" id="consent-error">Bitte setzen Sie den Haken\.<\/p>/
	);
	assert.deepEqual(errors(html), []);
	// Unsicheres Ziel: kein Link, nur Text.
	assert.doesNotMatch(
		api.render('checkbox', { linkText: 'Newsletter', href: 'javascript:alert(1)' }),
		/<a /
	);
	const broken = html.replace(/\n<p class="z-checkbox__error"[^\n]*<\/p>/, '');
	assert.ok(api.check(broken).findings.some((f) => f.rule === 'checkbox/error-text'));
	assert.match(css('checkbox'), /border-color: var\(--z-ds-color-error-70\)/);
});
