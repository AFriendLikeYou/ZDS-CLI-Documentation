import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { countPage, measurePage, teaserVariant } from '../evals/content-measures.mjs';

// Inhaltsmaße von zeit.de (30.11.2026, 19 gespeicherte Seiten) und die Regel daraus.
const PAGE = `<div class="cp-area">
<article class="zon-teaser-standard"><span class="zon-teaser__kicker-text">Kurz</span>
<span class="zon-teaser__title">Ein  Titel</span><p class="zon-teaser__summary">Anriss.</p></article>
<article class="zon-teaser zon-teaser--news"><span class="zon-teaser__title">Meldung</span></article>
</div>`;

test('content-measures: Variante aus den Klassen, Texte ohne doppelten Leerraum, Anzahl je Bereich', () => {
	assert.equal(teaserVariant('zon-teaser-wide x'), 'wide');
	assert.equal(teaserVariant('zon-teaser zon-teaser--news'), 'news');
	assert.deepEqual(measurePage(PAGE), [
		{ place: 'teaser standard / kicker', text: 'Kurz' },
		{ place: 'teaser standard / title', text: 'Ein Titel' },
		{ place: 'teaser standard / summary', text: 'Anriss.' },
		{ place: 'teaser news / title', text: 'Meldung' }
	]);
	assert.deepEqual(countPage(PAGE), [{ place: 'section / Teaser je Bereich', count: 2 }]);
});

test('teaser/text-length: warnt über der Obergrenze von zeit.de, news darf länger', () => {
	const found = (/** @type {Record<string, unknown>} */ values) =>
		api
			.check(api.render('teaser', values))
			.findings.filter((f) => f.rule === 'teaser/text-length')
			.map((f) => f.message);
	assert.deepEqual(
		found({ title: 'x'.repeat(70), summary: 'y'.repeat(170), kicker: 'z'.repeat(40) }),
		[]
	);
	assert.equal(found({ title: 'x'.repeat(71) }).length, 1);
	assert.match(found({ summary: 'y'.repeat(171) })[0], /Anriss im Teaser hat 171 Zeichen/);
	assert.deepEqual(found({ layout: 'news', title: 'x'.repeat(82) }), []);
	assert.equal(found({ layout: 'news', title: 'x'.repeat(83) }).length, 1);
	assert.deepEqual(api.component('teaser').props.title.length, { typical: 42, max: 70 });
});

test('teaser/text-length: keine Vorlage verstößt dagegen', () => {
	for (const t of api.listTemplates())
		assert.deepEqual(
			api.check(api.template(t.name).html).findings.filter((f) => f.rule === 'teaser/text-length'),
			[],
			t.name
		);
});

test('teaser/lead-once: ein Aufmacher je Seite und als erster Teaser; keine Vorlage verstößt', () => {
	const found = (/** @type {string} */ html) =>
		api.check(html).findings.filter((f) => f.rule === 'teaser/lead-once').length;
	const lead = api.render('teaser', { layout: 'wide', lead: true });
	assert.equal(found(lead + api.render('teaser', { layout: 'wide' })), 0);
	assert.equal(found(lead + lead), 1);
	assert.equal(found(api.render('teaser', {}) + lead), 1);
	for (const t of api.listTemplates()) assert.equal(found(api.template(t.name).html), 0, t.name);
});
