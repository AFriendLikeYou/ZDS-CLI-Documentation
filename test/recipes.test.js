import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

test('Rezepte: Vorlagen und Prüfregeln, die sie nennen, gibt es', () => {
	const templates = new Set(api.listTemplates().map((t) => t.name));
	const html = api
		.listTemplates()
		.map((t) => api.template(t.name).html)
		.join('\n');
	for (const r of api.listRecipes()) {
		for (const t of r.templates) assert.ok(templates.has(t), `${r.name}: Vorlage ${t} fehlt`);
		assert.ok(r.slots.length > 0, `${r.name}: keine Stellen`);
		assert.ok(r.why.length > 20, `${r.name}: Warum fehlt`);
		for (const id of r.checks) {
			const [slug] = id.split('/');
			const known =
				slug === 'zds' || slug === 'style' || slug === 'page'
					? true
					: (api.component(slug).rules ?? []).some((x) => x.id === id);
			assert.ok(known, `${r.name}: Regel ${id} gibt es nicht`);
		}
	}
	assert.ok(html.length > 0);
});

test('Rezepte: jede Vorlage gehört zu höchstens einem Rezept', () => {
	const seen = new Map();
	for (const r of api.listRecipes())
		for (const t of r.templates) {
			assert.ok(!seen.has(t), `${t} in ${seen.get(t)} und ${r.name}`);
			seen.set(t, r.name);
		}
});

test('Rezepte: build und template liefern das Rezept, ZDS_RECIPES=off schaltet es ab', () => {
	assert.equal(
		api.build('Archivsuche mit Jahresfilter und Trefferliste').recipe?.recipe,
		'list-with-filter'
	);
	assert.equal(api.build('Leserbrief: Name, E-Mail, Nachricht, Absenden').recipe?.recipe, 'form');
	assert.equal(api.template('account-settings').recipe?.recipe, 'settings');
	process.env.ZDS_RECIPES = 'off';
	try {
		assert.equal(api.build('Archivsuche mit Jahresfilter').recipe, undefined);
		assert.equal(api.template('account-settings').recipe, undefined);
	} finally {
		delete process.env.ZDS_RECIPES;
	}
});

test('Rezepte: Entwürfe nur, wenn ihr Schlüsselwort fällt', () => {
	assert.notEqual(api.build('Themenseite Klima mit Aufmacher').recipe?.recipe, 'side-column');
	assert.equal(api.recipe('side-column').status, 'draft');
});

test('Rezepte aus den Center Pages: Quelle genannt, Entwürfe gekennzeichnet, Spalten gibt es', () => {
	const columns = Object.keys(api.component('grid').props.columns.options);
	for (const name of ['collection', 'author-page', 'topic-overview', 'directory']) {
		const r = api.recipe(name);
		assert.match(r.source ?? '', /Figma|zeit\.de/, `${name}: Quelle fehlt`);
		assert.equal(api.recipeBrief(r).source, r.source);
		for (const slot of r.slots)
			for (const [, value] of slot.use.matchAll(/columns=([a-z-]+)/g))
				assert.ok(columns.includes(value), `${name}: grid columns=${value} gibt es nicht`);
	}
	assert.equal(api.recipe('collection').status, 'ready');
	assert.equal(api.recipe('author-page').status, 'ready');
	assert.equal(api.template('author').recipe?.recipe, 'author-page');
	assert.equal(api.template('series').recipe?.recipe, 'collection');
	assert.equal(api.template('author-directory').recipe?.recipe, 'directory');
	for (const name of ['topic-overview'])
		assert.equal(api.recipeBrief(api.recipe(name)).status, 'Entwurf: erst nachfragen');
	assert.notEqual(api.build('Artikel einer Autorin über Klima').recipe?.recipe, 'author-page');
});

test('Centerpage Header: Knopf nennt die Art der Seite, Rezept „Folgen verwalten“ gehört zur Vorlage following', () => {
	const found = (/** @type {Record<string, unknown>} */ values) =>
		api
			.check(api.render('centerpage-header', values))
			.findings.filter((f) => f.rule === 'centerpage-header/follow-label');
	assert.deepEqual(found({}), []);
	assert.deepEqual(found({ followLabel: 'Kolumne folgen', kicker: 'Kolumne' }), []);
	assert.equal(found({ followLabel: 'Jetzt dabei sein' }).length, 1);
	assert.deepEqual(found({ follow: false }), []);
	assert.equal(api.recipe('follow-dashboard').status, 'ready');
	assert.equal(api.template('following').recipe?.recipe, 'follow-dashboard');
});

test('Themenseite: Vorlage topic gehört zum Rezept topic-page, breite Teaser im Wechsel ohne lead', () => {
	const t = api.template('topic');
	assert.equal(t.recipe?.recipe, 'topic-page');
	// Beiträge im Wechsel, danach vier Ranglisten mit je drei Teasern (r), dann acht Meldungen (m).
	const order = [...t.html.matchAll(/class="z-(teaser|news-teaser)(?: ([^"]*))?"/g)]
		.map((m) =>
			m[1] === 'news-teaser'
				? 'm'
				: /--wide/.test(m[2] ?? '')
					? 'W'
					: /--ranked/.test(m[2] ?? '')
						? 'r'
						: /--news/.test(m[2] ?? '')
							? 'n'
							: 's'
		)
		.join('');
	assert.equal(order, `ssWssWss${'r'.repeat(12)}${'m'.repeat(8)}`);
	assert.doesNotMatch(t.html, /z-teaser--is-lead/);
	assert.deepEqual(
		api.check(t.html).findings.filter((f) => f.level === 'error'),
		[]
	);
});
