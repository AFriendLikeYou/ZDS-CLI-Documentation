// @ts-check
// Beispielinhalt in Vorgaben (Gutachten Bausteine 30.11.2026, Punkt 2): echte Namen, Marken, Daten
// und Adressen sind als Beispiel markiert, damit zds/default-text sie meldet und --props
// „(Beispiel, ersetzen)“ zeigt. Listen bleiben unmarkiert: Vorlagen ersetzten sie sonst durch
// Platzhalter und brächen; ihre sichtbaren Namen stehen in exampleTexts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { exampleTexts } from '../src/core/check.js';
import { COMPONENTS } from '../src/core/registry.js';

/** Die 39 Vorgaben aus dem Gutachten (Abschnitt 3.5), die keine Liste sind. */
const MARKED = [
	'article-footer.commentsHref',
	'article-footer.articleUrl',
	'article-footer.shareUrl',
	'article-header.authorHref',
	'article-header.seriesHref',
	'article-header.imageAlt',
	'article-image.alt',
	'audio-player.duration',
	'breadcrumbs.section',
	'breadcrumbs.sectionHref',
	'gallery-image.alt',
	'kiosk-item.title',
	'kiosk-item.href',
	'news-teaser.datetime',
	'news-teaser.href',
	'newsletter-signup.actionHref',
	'podcast-header.color',
	'podcast-player.color',
	'podcast-player.seriesHref',
	'popover.shareUrl',
	'search-counter.hits',
	'search-counter.query',
	'search-form.query',
	'shop-teaser.title',
	'shop-teaser.href',
	'teaser.datetime',
	'teaser.href',
	'topic.href',
	'topicbox.topic',
	'topicbox.href',
	'volume-header.color',
	'volume-header.issue',
	'volume-header.href',
	'volume-header.date',
	'volume-header.datetime',
	'volume-header.epaperHref',
	'volume-header.magazineHref',
	'volume-navbar.issue',
	'volume-navbar.currentHref'
];

/** Listen, die schon vor dem Gutachten example trugen (Platzhalter je Eintrag in withPlaceholders). */
const LISTS_WITH_EXAMPLE = [
	'article-footer.tagLinks',
	'article-tags.tags',
	'filter-chips.items',
	'header.liveblog',
	'header.topicLinks'
];

const prop = (/** @type {string} */ id) => {
	const [slug, key] = id.split('.');
	return /** @type {any} */ (COMPONENTS.get(slug)?.def.props[key]);
};

test('Beispielinhalt: die Vorgaben aus dem Gutachten sind als Beispiel markiert', () => {
	for (const id of MARKED) assert.equal(prop(id)?.example, true, id);
});

test('Beispielinhalt: Listen tragen kein example (Vorlagen brächen), sondern exampleTexts', () => {
	for (const { def } of COMPONENTS.values())
		for (const [key, p] of Object.entries(def.props)) {
			const id = `${def.slug}.${key}`;
			if (p.type === 'text' && p.example && /\|/.test(String(p.default)))
				assert.ok(LISTS_WITH_EXAMPLE.includes(id), `${id}: Liste mit example: true`);
		}
	// Sichtbare Namen fester oder gelisteter Beispiele kennt check.
	const texts = exampleTexts([...COMPONENTS.values()].map((c) => c.def));
	for (const value of [
		'Internationale Politik',
		'25. November 2026',
		'DIE ZEIT 50/2026',
		'Achill in Sneakern'
	])
		assert.ok(texts.has(value), value);
});

test('Beispielinhalt: zds/default-text meldet stehen gebliebene Vorgaben', () => {
	const page = (/** @type {string} */ inner) => `<main>\n${inner}\n</main>`;
	for (const [slug, value] of [
		['volume-navbar', 'Achill in Sneakern'],
		['kiosk-item', 'ZEIT GESCHICHTE'],
		['volume-overview', '25. November 2026']
	]) {
		const found = api
			.check(page(api.render(slug)))
			.findings.filter((f) => f.rule === 'zds/default-text');
		assert.ok(
			found.some((f) => f.message.includes(value)),
			`${slug}: ${JSON.stringify(found.map((f) => f.message))}`
		);
	}
});

test('Beispielinhalt: Vorlagen behalten Adressen, Farben und Zeitstempel (kein „[href]“ im Attribut)', () => {
	for (const t of api.listTemplates()) {
		const html = api.template(t.name).html;
		assert.doesNotMatch(html, /(?:href|datetime|action)="\[/, t.name);
		assert.doesNotMatch(html, /style="[^"]*\[color\]/, t.name);
	}
});

test('modal: steht in der Vorgabe geschlossen, Zustände und Anatomie zeigen es offen', () => {
	assert.doesNotMatch(api.render('modal'), /<dialog[^>]* open/);
	assert.match(api.render('modal', {}, { state: 'default' }), /<dialog[^>]* open>/);
	assert.doesNotMatch(api.render('modal'), /\bDu\b|\bkannst\b/);
});

test('Podcast-Plattformen: dieselben Adressen in podcast-metadata, popover und podcast-player', () => {
	const links = (/** @type {string} */ html) =>
		[...html.matchAll(/href="(https:\/\/(?:open\.spotify|podcasts\.apple|www\.deezer)[^"]+)"/g)]
			.map((m) => m[1])
			.sort();
	const metadata = links(api.render('podcast-metadata'));
	assert.equal(metadata.length, 3);
	assert.deepEqual(links(api.render('popover', { menu: 'podcastFeed' })), metadata);
	for (const url of links(api.render('podcast-player'))) assert.ok(metadata.includes(url), url);
});
