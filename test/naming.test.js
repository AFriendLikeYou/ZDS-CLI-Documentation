// @ts-check
// Namensregeln (src/core/naming.js) und Übergang alter Namen (Gutachten Bausteine, V13).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COMPONENTS } from '../src/core/registry.js';
import { listEntries, listItems, normalizeValues } from '../src/core/instantiate.js';
import * as api from '../src/core/api.js';
import {
	ENUM_VALUE,
	GERMAN_PARTS,
	GLOSSARY,
	SHARED_TYPE_EXCEPTIONS,
	TOGGLE_PREFIXES,
	TOGGLE_PREFIX_EXCEPTIONS
} from '../src/core/naming.js';

/** Art einer Eigenschaft: Liste, Text, Schalter oder Auswahl. @param {any} p */
const kind = (p) => (p.type === 'text' && p.list ? 'list' : p.type);

const all = () =>
	[...COMPONENTS.values()].flatMap(({ def }) =>
		Object.entries(def.props).map(([name, p]) => ({ slug: def.slug, name, p }))
	);

test('Gleicher Name, gleiche Art: in allen Bausteinen (Ausnahmen mit Grund in naming.js)', () => {
	/** @type {Map<string, Set<string>>} */
	const kinds = new Map();
	for (const { slug, name, p } of all())
		(kinds.get(name) ?? kinds.set(name, new Set()).get(name))?.add(`${kind(p)}:${slug}`);
	const mixed = [...kinds]
		.filter(([name, set]) => new Set([...set].map((s) => s.split(':')[0])).size > 1)
		.filter(([name]) => !(name in SHARED_TYPE_EXCEPTIONS))
		.map(([name, set]) => `${name} (${[...set].join(', ')})`);
	assert.deepEqual(mixed, []);
	// Eine Ausnahme ohne Fall ist überholt.
	for (const name of Object.keys(SHARED_TYPE_EXCEPTIONS)) assert.ok(kinds.has(name), name);
});

test('Glossar: jede Eigenschaft mit festem Namen hat dessen Art', () => {
	const wrong = all()
		.filter(({ name, p }) => name in GLOSSARY && GLOSSARY[name].type !== kind(p))
		.map(({ slug, name, p }) => `${slug}.${name}: ${kind(p)} statt ${GLOSSARY[name].type}`);
	assert.deepEqual(wrong, []);
});

test('Schalter ohne show…/hide…/no…-Präfix, Auswahlwerte in camelCase, Namen englisch', () => {
	const toggles = all()
		.filter(({ p, name }) => p.type === 'boolean' && TOGGLE_PREFIXES.test(name))
		.map(({ slug, name }) => `${slug}.${name}`)
		.filter((id) => !(id in TOGGLE_PREFIX_EXCEPTIONS));
	assert.deepEqual(toggles, []);
	const values = all().flatMap(({ slug, name, p }) =>
		p.type === 'enum'
			? Object.keys(p.options)
					.filter((v) => !ENUM_VALUE.test(v))
					.map((v) => `${slug}.${name}=${v}`)
			: []
	);
	assert.deepEqual(values, []);
	const german = all()
		.filter(({ name }) => GERMAN_PARTS.test(name))
		.map(({ slug, name }) => `${slug}.${name}`);
	assert.deepEqual(german, []);
});

test('Alte Namen: kein Alias verdeckt eine Eigenschaft oder einen Wert', () => {
	for (const { def } of COMPONENTS.values())
		for (const [name, p] of Object.entries(def.props)) {
			for (const old of p.aliases ?? [])
				assert.ok(
					!(old in def.props),
					`${def.slug}.${name}: Alias ${old} ist selbst eine Eigenschaft`
				);
			if (p.type === 'enum')
				for (const [value, o] of Object.entries(p.options))
					for (const old of o.aliases ?? [])
						assert.ok(!(old in p.options), `${def.slug}.${name}=${value}: Alias ${old}`);
		}
});

test('Alte Namen und Werte gelten weiter, gleiches Markup, Hinweis statt Fehler', () => {
	const pairs = /** @type {[string, Record<string, any>, Record<string, any>][]} */ ([
		['copy-link', { hint: 'Kopiert!' }, { hintText: 'Kopiert!' }],
		['modal', { action: 'Löschen' }, { actionLabel: 'Löschen' }],
		['newsletter-signup', { action: '/anmelden' }, { actionHref: '/anmelden' }],
		['toast-message', { action: true }, { withAction: true }],
		['header', { open: 'menu' }, { openMenu: 'menu' }],
		['header', { topics: false }, { withTopics: false }],
		['article-footer', { tags: false }, { withTags: false }],
		['accordion', { content: 'Antwort' }, { text: 'Antwort' }],
		['teaser', { showDate: false }, { withDate: false }],
		['volume-header', { magazin: false }, { magazine: false }],
		['volume-header', { magazinTitle: 'Heft' }, { magazineTitle: 'Heft' }],
		['volume-overview', { imageSrc: '/a.jpg; /b.jpg' }, { covers: ['/a.jpg', '/b.jpg'] }],
		['carousel', { variant: 'poster-tiny' }, { variant: 'posterTiny' }],
		['teaser', { titleSize: 'extrasmall' }, { titleSize: 'extraSmall' }],
		['quote', { align: 'centered' }, { align: 'center' }],
		['toast-message', { position: 'top-right' }, { position: 'topRight' }],
		['grid', { columns: 'narrow-wide' }, { columns: 'narrowWide' }],
		['button-group', { selected: 'second' }, { selected: '2' }],
		['button-group', { selected: 'second' }, { selected: 'light' }],
		['filter-chips', { checkedValue: 'audio' }, { selected: 'audio' }],
		['filter-chips', { selected: 'second' }, { selected: 'artikel' }],
		[
			'select',
			{ items: 'Kultur=feuilleton|Politik' },
			{ items: [['Kultur', 'feuilleton'], ['Politik']] }
		],
		['select', { items: 'Kultur=feuilleton|Politik' }, { items: 'Kultur|feuilleton; Politik' }],
		['filter-menu', { items: 'Heute=today|Woche' }, { items: 'Heute|today; Woche' }],
		[
			'search-form',
			{ layout: 'open', groupItems: 'A|B' },
			{ layout: 'open', groupItems: ['A', 'B'] }
		]
	]);
	for (const [slug, old, now] of pairs) {
		assert.equal(api.render(slug, old), api.render(slug, now), `${slug} ${JSON.stringify(old)}`);
		const notes = api.renderWarnings(slug, old).filter((w) => w.kind === 'renamed');
		assert.ok(notes.length, `${slug} ${JSON.stringify(old)}: Hinweis fehlt`);
		assert.deepEqual(
			api.renderWarnings(slug, now).filter((w) => w.kind === 'renamed'),
			[],
			`${slug} ${JSON.stringify(now)}`
		);
	}
	assert.match(
		api.warningLines(api.renderWarnings('modal', { action: 'Weg' })).join(),
		/Alte Schreibweise: modal\.action heißt jetzt actionLabel/
	);
	// Beides gesetzt: Der heutige Name gilt.
	assert.deepEqual(
		normalizeValues(COMPONENTS.get('modal').def, { action: 'A', actionLabel: 'B' }).values,
		{
			actionLabel: 'B'
		}
	);
});

test('Ein Listenformat: Array, Text mit „;“ und „|“, Maskierung „\\;“', () => {
	assert.deepEqual(listEntries('A|/a; B|/b'), [
		['A', '/a'],
		['B', '/b']
	]);
	assert.deepEqual(listEntries([['A', '/a'], 'B|/b']), [
		['A', '/a'],
		['B', '/b']
	]);
	assert.deepEqual(listItems('Erster Satz\\; mit Semikolon; Zweiter'), [
		'Erster Satz; mit Semikolon',
		'Zweiter'
	]);
	assert.deepEqual(listItems(['Ein Satz; ganz', 'Zwei | Striche']), [
		'Ein Satz; ganz',
		'Zwei | Striche'
	]);
	assert.deepEqual(listEntries('Kultur=feuilleton|Politik', { legacy: true }), [
		['Kultur', 'feuilleton'],
		['Politik']
	]);
	// Ein Eintrag mit Wert in neuer Form bleibt ein Eintrag, sobald ein „;“ dabei ist.
	assert.deepEqual(listEntries('Kultur|feuilleton;', { legacy: true }), [
		['Kultur', 'feuilleton'],
		['']
	]);
	// Runde 7: Ein Satz mit Semikolon wurde zu zwei Punkten. Als Array bleibt er einer.
	const html = api.render('text-block', {
		content: 'list',
		items: ['Erstens; zweitens', 'Drittens']
	});
	assert.equal((html.match(/<li>/g) ?? []).length, 2);
	assert.match(html, /<li>Erstens; zweitens<\/li>/);
	assert.throws(
		() => api.render('button', { label: ['a'] }),
		(e) => e.code === 'ERR_INVALID_VALUE'
	);
});

test('Jede Liste nennt ihre Felder; --props zeigt die Array-Form', () => {
	const lists = all().filter(({ p }) => p.type === 'text' && p.list);
	assert.ok(lists.length >= 15);
	for (const { slug, name, p } of lists) {
		assert.ok(Array.isArray(p.list) && p.list.length, `${slug}.${name}`);
		assert.doesNotMatch(
			p.description,
			/getrennt mit \||durch Semikolon getrennt/,
			`${slug}.${name}`
		);
	}
	const line = api.propsDoc('topicbox').props.find((p) => p.name === 'items')?.line ?? '';
	assert.match(line, /\[\["Spitzmarke", "Titel", "Adresse"\], …\]/);
});

test('button-group: eigene Teile und Wahl per Wert; date-picker: jedes Jahr', () => {
	const html = api.render('button-group', {
		items: [
			['Liste', 'list'],
			['Raster', 'grid']
		],
		selected: 'grid'
	});
	assert.match(html, /value="grid" aria-pressed="true">Raster</);
	assert.match(html, /value="list" aria-pressed="false">Liste</);
	const links = api.render('button-group', {
		element: 'link',
		items: 'Alle|/alle; Wichtig|/wichtig',
		selected: 'Wichtig'
	});
	assert.match(links, /aria-current="page">Wichtig</);
	assert.match(links, /href="\/alle">Alle</);
	const year = api.render('date-picker', { year: 1990 });
	assert.match(year, /Jahrgang 1990/);
	assert.match(year, /value="1990" aria-pressed="true"/);
	assert.doesNotMatch(year, /value="(?:back|ahead)" disabled/);
	assert.match(api.render('date-picker', { year: '1946' }), /value="back" disabled/);
	assert.throws(
		() => api.render('date-picker', { year: 1930 }),
		(e) => e.code === 'ERR_INVALID_VALUE'
	);
});
