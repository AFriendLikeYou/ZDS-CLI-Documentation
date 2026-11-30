// @ts-check
// Ausgaben von zds component (Gutachten Bausteine, R6) und Plattform-Links der Podcasts (T4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../src/core/api.js';
import { COMPONENTS } from '../src/core/registry.js';
import { shortenRepeats } from '../src/core/markdown.js';
import { PLATFORM_EXAMPLE_HREFS } from '../src/components/podcast-platforms.js';

test('compact und full: ein ganzes Beispiel, Varianten nur mit ihrer Änderung', () => {
	for (const slug of ['teaser', 'alphabet-pager', 'header', 'box'])
		for (const detail of ['compact', 'full']) {
			const md = api.componentDoc(slug, { detail });
			const examples = md.slice(md.indexOf('## Beispiele'), md.indexOf('## Regeln'));
			assert.equal(examples.match(/```html/g)?.length, 1, `${slug}/${detail}`);
			const data = /** @type {any[]} */ (api.component(slug, { detail }).examples);
			assert.ok(data[0].html, `${slug}/${detail}: Standard mit Markup`);
			for (const ex of data.slice(1)) {
				assert.equal(ex.html, undefined, `${slug}/${detail}: ${ex.title} mit ganzem Markup`);
				assert.ok(ex.changes, `${slug}/${detail}: ${ex.title} ohne Änderung`);
			}
		}
});

test('Einbinden ganz nur in full, sonst eine Zeile mit tokens.css und zds.css', () => {
	for (const slug of COMPONENTS.keys()) {
		for (const detail of ['brief', 'compact']) {
			const md = api.componentDoc(slug, { detail });
			assert.doesNotMatch(md, /^## Einbinden$/m, `${slug}/${detail}`);
			assert.match(
				md,
				/^Einbinden: `dist\/tokens\.css` und `dist\/zds\.css`/m,
				`${slug}/${detail}`
			);
		}
		assert.match(api.componentDoc(slug, { detail: 'full' }), /^## Einbinden$/m, slug);
	}
});

test('Lange Wiederholungen im Beispiel gekürzt, render gibt alles aus', () => {
	const html = api.render('date-picker');
	const shown = /** @type {any[]} */ (api.component('date-picker').examples)[0].html;
	assert.match(shown, /<!-- … gekürzt: \d+ gleich gebaute Zeilen -->/);
	assert.ok(shown.length < html.length / 2, `${shown.length} von ${html.length}`);
	for (let year = 1927; year <= 2026; year++) assert.match(html, new RegExp(`>${year}<`));
	// Kurze Folgen bleiben stehen.
	const few = ['<ul>', '\t<li>A</li>', '\t<li>B</li>', '\t<li>C</li>', '</ul>'].join('\n');
	assert.equal(shortenRepeats(few), few);
});

test('Plattform-Links: Vorgabe unverändert, eigene Liste in allen drei Bausteinen', () => {
	const own = [
		['Spotify', 'https://open.spotify.com/show/abc'],
		['Apple Podcasts', 'https://podcasts.apple.com/podcast/id1'],
		['RSS-Feed', '/podcasts/beispiel/rss'],
		['Unsicher', 'javascript:alert(1)']
	];
	for (const slug of ['podcast-metadata', 'popover', 'podcast-player']) {
		const def = COMPONENTS.get(slug).def;
		const p = def.props.platformLinks;
		assert.ok(p.type === 'text' && p.list, `${slug}: Liste`);
		assert.notEqual(/** @type {any} */ (p).example, true, `${slug}: Beispiel über exampleTexts`);
		assert.deepEqual(def.exampleTexts, PLATFORM_EXAMPLE_HREFS, slug);
		assert.equal(api.render(slug, { platformLinks: String(p.default) }), api.render(slug), slug);
		const html = api.render(slug, { platformLinks: own });
		for (const href of PLATFORM_EXAMPLE_HREFS) assert.ok(!html.includes(href), `${slug}: ${href}`);
		assert.match(html, /href="https:\/\/open\.spotify\.com\/show\/abc"/);
		assert.match(html, /href="\/podcasts\/beispiel\/rss"/);
		assert.match(html, /Podcast als RSS-Feed/);
		assert.doesNotMatch(html, /javascript:/);
		// Als Text dasselbe wie als Array.
		assert.equal(api.render(slug, { platformLinks: own.map((e) => e.join('|')).join('; ') }), html);
	}
	assert.deepEqual(COMPONENTS.get('popover').def.props.platformLinks.onlyWith, {
		menu: 'podcastFeed'
	});
});
