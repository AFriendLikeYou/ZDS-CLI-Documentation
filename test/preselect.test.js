// Vorauswahl je Teil einer Seite (01.12.2026): ein Durchlauf, zwei Wertungen (mit und ohne Gewicht der
// Seite). Was vorher drei Durchläufe und Nachkorrekturen in build-parts.js waren, sind Regeln in suggestFor.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { suggestFor } from '../src/core/suggest.js';
import { COMPONENTS } from '../src/core/registry.js';

const entries = [...COMPONENTS.values()];
const blocks = api.listTemplates({ kind: 'block' });
const pages = api.listTemplates({ kind: 'page' });

/** Zusammenhang einer Start-Vorlage, wie build ihn je Teil mitgibt. @param {string} name @param {object} [more] */
function contextOf(name, more = {}) {
	const t = /** @type {any} */ (pages.find((p) => p.name === name));
	return {
		uses: t.uses,
		common: [],
		describes: `${t.description} ${t.keywords.join(' ')}`,
		form: false,
		terms: [],
		topic: [],
		self: name,
		...more
	};
}

/** @param {string} part @param {string} page @param {object} [more] */
const ask = (part, page, more) =>
	suggestFor(part, entries, blocks, { limit: 3, context: contextOf(page, more) });

test('Vorauswahl: ein wörtlich genannter Baustein gilt auch auf einer fremden Seite', () => {
	// Die Themenbox ist für Artikel gedacht; „Mehr zum Thema“ nennt sie trotzdem beim Namen.
	const named = ask('Kasten Mehr zum Thema mit drei Links', 'series', { many: true });
	assert.equal(named.candidates[0].slug, 'topicbox');
	assert.equal(named.result, 'eindeutig');
	// Zwei Wörter, die zusammen einen Namen ergäben („Themenbox“), sind kein Name.
	const guessed = ask('Box mit den wichtigsten Themen als Links', 'topic');
	assert.notEqual(guessed.candidates[0]?.slug, 'topicbox');
});

test('Vorauswahl: Größe und Neuheit zählen nur, wenn der Teil sonst nichts Sicheres sagt', () => {
	// „großem“ fällt im Zusammenhang einer Seite weg; „Bild“ allein sagt nichts. Zweiter Versuch mit dem Wort.
	const image = ask('großem Bild oben', 'article');
	assert.equal(image.candidates[0]?.slug, 'article-header');
	// Sagt der Teil genug, bleibt das Wort draußen: Der Abspielknopf ist kein Artikelkopf.
	const player = ask('großer Abspielknopf im Kopf', 'podcast-episode');
	assert.notEqual(player.candidates[0]?.slug, 'article-header');
});

test('Vorauswahl: eine Anzahl ab zwei meint keinen Baustein, den es je Seite einmal gibt', () => {
	const once = entries
		.filter((e) => (e.def.rules ?? []).some((r) => /\/one(?:-h1)?$/.test(r.id)))
		.map((e) => e.def.slug);
	assert.ok(once.length > 0);
	const many = ask('zwölf Folgen', 'series', { many: true });
	for (const c of many.candidates) assert.ok(!once.includes(c.slug), c.slug);
	// Und auf einer Seite ohne Formular keine Felder: gezählt werden Inhalte.
	const counted = ask('Auswahl der Redaktion mit drei Beiträgen', 'ressort', { many: true });
	for (const c of counted.candidates)
		assert.notEqual(COMPONENTS.get(c.slug)?.def.category, 'Formular', c.slug);
});

test('Vorauswahl: die Start-Vorlage ist nie selbst ein Teil, das Auswahlmenü gilt beim Namen', () => {
	const self = ask('Tabs für Profil und Abo', 'account-settings');
	assert.ok(!self.candidates.some((c) => c.kind === 'template' && c.slug === 'account-settings'));
	const menu = ask('Auswahl Sortieren', 'series');
	assert.equal(menu.candidates[0].slug, 'select');
	assert.equal(menu.result, 'mehrere');
});

test('Vorauswahl: kein Feld der Wertung gelangt nach außen', () => {
	const s = ask('Kasten Mehr zum Thema', 'article');
	for (const c of s.candidates)
		for (const key of ['plain', 'page', 'raw', 'factor', 'quality', 'phrase', 'sure', 'exact'])
			assert.ok(!(key in c), key);
});
