// build: Startpunkt und Teile gegen den beschrifteten Satz evals/build-cases.json. Die Schwellen
// sind erreichte Werte; sinken sie, ist eine Änderung an Gewichten oder Schlüsselwörtern schlechter.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { FIT_MIN } from '../src/core/suggest.js';

/**
 * @typedef {{ part: string, top: string, topAnyOf?: string[] }} PartCase
 * @typedef {{ idea: string, start: string, startAnyOf?: string[], parts?: PartCase[], heldOut?: boolean }} BuildCase
 */
/** @type {BuildCase[]} */
const CASES = JSON.parse(
	readFileSync(new URL('../evals/build-cases.json', import.meta.url), 'utf8')
);

const START_MIN = 0.95;
const PART_MIN = 0.8;

const norm = (/** @type {string} */ s) => s.toLowerCase().replace(/\s+/g, ' ').trim();

/** Erster Kandidat eines Teils als Slug, „keine“ ohne Kandidat. @param {any} kit @param {string} part */
function topOf(kit, part) {
	const p =
		kit.parts.find((/** @type {any} */ x) => norm(x.part) === norm(part)) ??
		kit.parts.find(
			(/** @type {any} */ x) =>
				norm(part).includes(norm(x.part)) || norm(x.part).includes(norm(part))
		);
	return !p || p.result === 'keine' || !p.top ? 'keine' : p.top.split(' ').pop();
}

/** @param {BuildCase[]} cases */
function measure(cases) {
	let start = 0;
	let parts = 0;
	let partTotal = 0;
	/** @type {string[]} */
	const misses = [];
	for (const c of cases) {
		const kit = /** @type {any} */ (api.build(c.idea));
		if ((c.startAnyOf ?? [c.start]).includes(kit.start.name)) start++;
		else misses.push(`Start „${c.idea}“: ${kit.start.name} statt ${c.start}`);
		for (const e of c.parts ?? []) {
			partTotal++;
			const got = topOf(kit, e.part);
			if ((e.topAnyOf ?? [e.top]).includes(got)) parts++;
			else misses.push(`Teil „${e.part}“: ${got} statt ${e.top}`);
		}
	}
	return { start: start / cases.length, parts: partTotal ? parts / partTotal : 1, misses };
}

test('build-Fälle: mindestens 50, jede Seiten-Vorlage erwartet, gut 10 zurückgehalten', () => {
	assert.ok(CASES.length >= 50);
	const expected = new Set(CASES.flatMap((c) => c.startAnyOf ?? [c.start]));
	for (const t of api.listTemplates({ kind: 'page' }))
		assert.ok(expected.has(t.name), `kein Fall erwartet ${t.name}`);
	assert.ok(expected.has('page'), 'Fälle ohne Vorlage');
	assert.ok(CASES.filter((c) => c.heldOut).length >= 10);
});

test('build-Fälle: Start und Teile treffen (Schwellen = erreichte Werte)', (t) => {
	const all = measure(CASES);
	const held = measure(CASES.filter((c) => c.heldOut));
	t.diagnostic(
		`alle: Start ${Math.round(all.start * 100)} %, Teile ${Math.round(all.parts * 100)} %; zurückgehalten: Start ${Math.round(held.start * 100)} %, Teile ${Math.round(held.parts * 100)} %`
	);
	for (const m of all.misses) t.diagnostic(m);
	assert.ok(all.start >= START_MIN, `Start ${all.start} unter ${START_MIN}`);
	assert.ok(all.parts >= PART_MIN, `Teile ${all.parts} unter ${PART_MIN}`);
});

test('build: die vier bekannten Fehlgriffe sind behoben', () => {
	const borse = /** @type {any} */ (
		api.build(
			'Börse und Finanzen: Börsenticker, Aufmacher, vier Artikel, Reihe zum Wischen, Brotkrumen'
		)
	);
	assert.equal(borse.start.name, 'ressort');
	assert.equal(topOf(borse, 'Aufmacher'), 'teaser');
	assert.ok(['teaser', 'teaser-list'].includes(topOf(borse, 'vier Artikel')));

	const author = /** @type {any} */ (
		api.build(
			'Profilseite einer Autorin: Porträt, Name, Funktion, neueste Artikel als Aufmacher und Raster, Themen, Blättern'
		)
	);
	assert.notEqual(topOf(author, 'Name'), 'input', 'Name ist Inhalt, kein Eingabefeld');
	// Seit 30.11.: Name, Funktion und Porträt trägt der Autorenkopf der Vorlage, ohne weiteren Kandidaten.
	const namePart = author.parts.find((/** @type {any} */ p) => p.part === 'Name');
	assert.equal(namePart.result, 'vorlage');
	assert.equal(author.start.name, 'author');

	const home = /** @type {any} */ (
		api.build('Startseite mit Aufmacher, Schlagzeilen, Meistgelesen, Podcasts-Karussell')
	);
	// Seit 30.11. hat die Startseite eine eigene Vorlage (Entscheidung Sören).
	assert.equal(home.start.name, 'homepage');
	assert.equal(topOf(home, 'Podcasts-Karussell'), 'carousel');

	const topic = /** @type {any} */ (
		api.build('Themenseite Landtagswahl: Hinweis, Ergebnisse, Analysen, Fragen zum Aufklappen')
	);
	assert.ok(['ressort', 'page', 'topic'].includes(topic.start.name), `nicht ${topic.start.name}`);
});

test('build: Passung, Begründung und Absicht', () => {
	const none = /** @type {any} */ (api.build('Kreuzworträtsel zum Mitspielen'));
	assert.equal(none.start.basis, 'fallback');
	assert.ok(none.start.fit < FIT_MIN);
	assert.ok(none.start.reason);
	const page = /** @type {any} */ (api.build('Übersicht aller Podcasts mit Karussell'));
	assert.equal(page.intent, 'page');
	assert.ok(page.start.fit >= FIT_MIN);
	assert.match(page.start.reason, /passt wegen: „Podcasts“/);
	const edit = /** @type {any} */ (
		api.build('Füge der Artikelseite eine Newsletter-Anmeldung hinzu')
	);
	assert.equal(edit.intent, 'edit');
	assert.equal(edit.start.name, 'article');
	assert.equal(topOf(edit, edit.parts[0].part), 'newsletter-signup');
	const part = /** @type {any} */ (api.build('Eine Knopfreihe mit Speichern und Abbrechen'));
	assert.equal(part.intent, 'part');
	assert.equal(part.start.basis, 'fallback');
	assert.ok(part.blocks.some((/** @type {any} */ b) => b.name === 'action-row'));
	// Rückwärts verträglich: die bisherigen Felder bleiben.
	for (const key of ['type', 'query', 'start', 'alternatives', 'blocks', 'components', 'parts'])
		assert.ok(key in page, key);
	for (const key of ['name', 'title', 'basis', 'command', 'description'])
		assert.ok(key in page.start, key);
});
