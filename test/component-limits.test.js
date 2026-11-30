// Grenzen der Bausteine, auf die Agenten beim Bau echter Seiten stießen (Runde 30.11.): echte Bilder,
// leerer Autor, einstellbare Filter-Pillen und Schlagwörter, Abbrechen-Knopf, Kachel im Stack.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

const srcs = (/** @type {string} */ html) =>
	[...html.matchAll(/<img[^>]* src="([^"]*)"/g)].map((m) => m[1]);

const IMAGE_COMPONENTS = [
	['teaser', {}],
	['teaser', { layout: 'list' }],
	['teaser', { layout: 'wide' }],
	['teaser', { layout: 'poster' }],
	['teaser', { layout: 'cell' }],
	['teaser', { layout: 'cellFollow' }],
	['article-header', { layout: 'fullwidth' }],
	['article-header', { image: true }],
	['article-image', { format: 'square' }],
	['gallery-image', {}],
	['image-header', {}],
	['kiosk-item', {}],
	['shop-teaser', {}],
	['newsletter-signup', {}],
	['podcast-header', {}],
	['podcast-player', {}]
];

test('imageSrc: eigenes Bild in jedem Baustein mit Inhaltsbild, unsichere Adressen fallen auf den Platzhalter', () => {
	for (const [slug, values] of IMAGE_COMPONENTS) {
		const own = srcs(
			api.render(slug, { ...values, imageSrc: 'https://example.org/a.jpg?x=1&y=2' })
		);
		assert.ok(
			own.includes('https://example.org/a.jpg?x=1&amp;y=2'),
			`${slug} ${JSON.stringify(values)}`
		);
		const placeholder = srcs(api.render(slug, values)).find((s) => s.startsWith('data:image/svg'));
		assert.ok(placeholder, `${slug}: Platzhalter`);
		for (const bad of ['javascript:alert(1)', 'java\tscript:alert(1)', 'vbscript:x', ' '])
			assert.ok(
				srcs(api.render(slug, { ...values, imageSrc: bad })).includes(placeholder),
				`${slug}: ${bad}`
			);
	}
	for (const ok of ['/bilder/a.jpg', 'bilder/a.jpg', '../a.png', 'data:image/png;base64,AAAA'])
		assert.ok(srcs(api.render('gallery-image', { imageSrc: ok })).includes(ok), ok);
	// Geschweifte Klammern werden kodiert, damit instantiate darin keine Platzhalter füllt.
	assert.ok(
		srcs(api.render('teaser', { imageSrc: '/a/{title}.jpg' })).includes('/a/%7Btitle%7D.jpg')
	);
	const cover = srcs(
		api.render('teaser', { layout: 'poster', podcastCover: true, podcastCoverSrc: '/c.jpg' })
	);
	assert.ok(cover.includes('/c.jpg'));
	assert.ok(
		srcs(api.render('author-header', { imageSrc: 'javascript:x' }))[0].startsWith('data:image/svg')
	);
});

test('teaser: leerer Autor ohne „Von“, ohne Datum und Autor keine Autorenzeile', () => {
	for (const layout of ['default', 'list', 'wide', 'ranked', 'tile']) {
		const noAuthor = api.render('teaser', { layout, author: '' });
		assert.ok(!noAuthor.includes('Von'), layout);
		assert.ok(noAuthor.includes('z-teaser__byline'), layout);
		const none = api.render('teaser', { layout, author: '', withDate: false });
		assert.ok(!none.includes('z-teaser__byline'), layout);
		assert.ok(
			!api.render('teaser', { layout, author: ' ', date: '' }).includes('z-teaser__byline')
		);
		assert.ok(
			api
				.render('teaser', { layout, author: '', withDate: false, issue: 'DIE ZEIT 1/2026' })
				.includes('z-teaser__issue')
		);
	}
});

test('filter-chips: Pillen aus items, gewählt per selected', () => {
	const html = api.render('filter-chips', {
		items: [['Alle (5)', 'all'], ['Video (3)']],
		selected: 'video-3'
	});
	assert.match(html, /value="all"> Alle \(5\)/);
	assert.match(
		html,
		/z-filter-chips__chip--active"><input[^>]*value="video-3" checked> Video \(3\)/
	);
	assert.equal((html.match(/checked/g) ?? []).length, 1);
	assert.match(api.render('filter-chips', { selected: '2' }), /value="artikel" checked/);
	assert.ok(!api.render('filter-chips', { items: [['<b>', 'x']] }).includes('<b>'));
	assert.equal(api.check(html).findings.length, 0);
});

test('article-footer und article-tags: Schlagwörter setzbar, nur sichere Adressen', () => {
	const html = api.render('article-footer', {
		tagLinks:
			'Klima|/thema/klima; Böse|javascript:alert(1); Energie|https://www.zeit.de/thema/energie'
	});
	assert.match(
		html,
		/href="\/thema\/klima" rel="tag">Klima<\/a><span class="visually-hidden">, <\/span>/
	);
	assert.match(html, /rel="tag">Energie<\/a><\/li>/);
	assert.ok(!html.includes('javascript:') && !html.includes('Gucci'));
	assert.ok(!api.render('article-footer', { withTags: false }).includes('z-article-tags'));
});

test('Beispielschlagwörter, -pillen und -themen meldet check auf fertigen Seiten', () => {
	const page = `<main class="z-page__main">${api.render('header')}${api.render('article-footer')}${api.render('filter-chips')}</main>`;
	const texts = api
		.check(page)
		.findings.filter((f) => f.rule === 'zds/default-text')
		.map((f) => f.message);
	for (const t of [
		'Gucci',
		'Prada',
		'alle (28)',
		'Ukraine-Liveblog',
		'Schwarz-rote Koalition',
		'Donald Trump'
	])
		assert.ok(
			texts.some((m) => m.includes(`„${t}“`)),
			t
		);
});

test('modal: Abbrechen-Knopf beschriftbar', () => {
	assert.match(api.render('modal'), /<button class="z-button" type="button">Abbrechen<\/button>/);
	assert.match(
		api.render('modal', { cancelLabel: 'Behalten' }),
		/<button class="z-button" type="button">Behalten<\/button>/
	);
});

test('stack/no-teasers: ein Teaser als Kachel ja, zwei Teaser nein', () => {
	const rule = (/** @type {string[]} */ parts) =>
		api
			.check(api.nest(api.render('stack'), parts))
			.findings.some((f) => f.rule === 'stack/no-teasers');
	assert.ok(
		!rule([api.render('teaser', { layout: 'tile' }), api.render('tag'), api.render('button')])
	);
	assert.ok(rule([api.render('teaser'), api.render('teaser')]));
});

test('quote: im Artikeltext auf der Spalte zentriert', () => {
	const css = readFileSync(new URL('../src/components/quote/quote.css', import.meta.url), 'utf8');
	assert.match(css, /\.z-article__body > \.z-quote \{\s*margin-inline: auto;/);
});
