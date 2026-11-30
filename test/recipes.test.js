import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { MARKUP_RULES } from '../src/core/check.js';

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
					: MARKUP_RULES.some((x) => x.id === id) ||
						(api.component(slug).rules ?? []).some((x) => x.id === id);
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

/**
 * Baustein-Nennungen in Rezepttexten: „slug prop=wert …“ und „slug mit eigenschaft (und eigenschaft)“.
 * Ein Wert, den es nicht gibt („teaser standard“, „layout=list mit tile“), lässt Agenten scheitern,
 * die das Rezept wörtlich nehmen.
 */
const recipeTexts = (/** @type {any} */ r) => [
	...r.slots.flatMap((/** @type {any} */ s) => [s.use, s.rule ?? '']),
	...Object.values(r.states ?? {}),
	...(r.never ?? [])
];

test('Rezepte: jeder genannte Baustein-Wert ist renderbar', () => {
	const slugs = api
		.listComponents()
		.map((c) => c.slug)
		.sort((a, b) => b.length - a.length);
	const templates = new Set(api.listTemplates().map((t) => t.name));
	const problems = [];
	for (const r of api.listRecipes())
		for (const text of recipeTexts(r)) {
			for (const [, name] of text.matchAll(/(?<![\w-])block ([a-z-]+)/g))
				if (!templates.has(name))
					problems.push(`${r.name}: Block ${name} gibt es nicht („${text}“)`);
			for (const slug of slugs) {
				const at = new RegExp(
					`(?<![\\w-])${slug}(?![\\w-])((?:\\s+[a-zA-Z]+=(?:"[^"]*"|[^\\s,;:)]+))*)(\\s+mit\\s+([a-zA-Z]+)(?:\\s+und\\s+([a-zA-Z]+))?)?(\\s+[a-zA-Z]+)?`,
					'g'
				);
				for (const m of text.matchAll(at)) {
					const def = api.component(slug);
					const props = def.props ?? {};
					const values = Object.fromEntries(
						[...m[1].matchAll(/([a-zA-Z]+)=("[^"]*"|[^\s,;:)]+)/g)].map(([, k, v]) => [
							k,
							v.replace(/^"|"$/g, '')
						])
					);
					try {
						api.render(slug, values);
					} catch (e) {
						problems.push(
							`${r.name}: ${slug} ${m[1].trim()} → ${/** @type {Error} */ (e).message}`
						);
					}
					// „mit X“: X ist eine Eigenschaft des Bausteins, kein Auswahlwert.
					for (const word of [m[3], m[4]].filter(Boolean))
						if (!(word in props) && /^[a-z][a-zA-Z]+$/.test(word) && optionKeys(props).has(word))
							problems.push(
								`${r.name}: „${slug} … mit ${word}“: ${word} ist ein Auswahlwert, keine Eigenschaft`
							);
					// Ein Auswahlwert ohne Eigenschaft („teaser standard“) gilt nicht.
					const bare = m[5]?.trim().toLowerCase();
					if (!m[1] && !m[2] && bare && optionWords(props).has(bare))
						problems.push(
							`${r.name}: „${slug} ${bare}“: Wert ohne Eigenschaft, so nicht renderbar`
						);
				}
			}
		}
	assert.deepEqual(problems, []);
});

/** Schlüssel aller Auswahlwerte. @param {Record<string, any>} props */
const optionKeys = (props) =>
	new Set(Object.values(props).flatMap((p) => Object.keys(p.options ?? {})));
/** Schlüssel und Beschriftungen aller Auswahlwerte, klein. @param {Record<string, any>} props */
const optionWords = (props) =>
	new Set(
		Object.values(props).flatMap((p) =>
			Object.entries(p.options ?? {}).flatMap(([k, o]) => [
				k.toLowerCase(),
				String(o.label ?? '').toLowerCase()
			])
		)
	);

test('Rezepte: jedes Stichwort gehört genau einem Rezept, Schwerpunkt und Themenseite der Themenseite', () => {
	const owner = new Map();
	for (const r of api.listRecipes())
		for (const k of r.keywords) {
			assert.ok(!owner.has(k), `„${k}“ in ${owner.get(k)} und ${r.name}`);
			owner.set(k, r.name);
		}
	for (const k of ['schwerpunkt', 'themenseite', 'dossier'])
		assert.equal(owner.get(k), 'topic-page', k);
	assert.equal(owner.get('archiv'), 'volume-archive');
	// Kein Rezept nennt in when ein Stichwort eines anderen (früher „Schwerpunkt ohne Bereiche“ in collection).
	assert.doesNotMatch(api.recipe('collection').when, /Schwerpunkt/);
	assert.doesNotMatch(api.recipe('overview').when, /Schwerpunkt|Thema/);
});

test('Rezepte widersprechen Vorlage und Live-Seite nicht mehr', () => {
	assert.equal(api.template('archive').recipe?.recipe, 'volume-archive');
	assert.ok(!api.recipe('list-with-filter').templates.includes('archive'));
	const follow = api.recipe('follow-dashboard');
	// Live stehen die gefolgten Podcasts als Kacheln: Das Rezept verbietet Kacheln nur für die anderen Arten.
	assert.ok(follow.slots.some((s) => /layout=tile/.test(s.use)));
	assert.ok(follow.never?.every((n) => !/^Einträge als Kacheln/.test(n)));
	assert.match(api.recipe('media').slots[0].use, /layout=poster/);
	assert.match(api.recipe('directory').slots[0].rule ?? '', /centerpage-header/);
	assert.ok(api.recipe('author-page').slots.some((s) => s.use.startsWith('author-questions')));
});
