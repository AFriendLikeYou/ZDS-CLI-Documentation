// Kleine Seite aus einer großen Vorlage (01.12.2026): Nennt die Idee das, bleiben im Plan die Abschnitte,
// die ihre Teile tragen; von Hand geht dasselbe mit zds template <name> --plan --only.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

const content = (/** @type {any} */ plan) =>
	api.planContent(plan).map((/** @type {any} */ n) => (typeof n === 'string' ? 'roh' : n.slug));

test('buildPlan: „kleine Startseite“ behält nur die genannten Abschnitte und sagt es', () => {
	const all = api.planContent(api.templatePlan('homepage')).length;
	const small = /** @type {any} */ (
		api.buildPlan('Kleine Startseite mit Aufmacher, Schlagzeilen und Meistgelesen')
	);
	assert.deepEqual(content(small.plan), ['teaser', 'ranking-accordion', 'section']);
	assert.match(small.from, new RegExp(`auf 3 von ${all} Abschnitten gekürzt`));
	const html = api.renderPlan(small.plan);
	assert.ok(api.check(html).findings.every((f) => f.level !== 'error'));
});

test('buildPlan: ohne das Wort bleibt die ganze Vorlage', () => {
	const all = api.planContent(api.templatePlan('homepage')).length;
	const full = /** @type {any} */ (
		api.buildPlan('Startseite mit Aufmacher, Schlagzeilen, Meistgelesen, Podcasts-Karussell')
	);
	assert.equal(api.planContent(full.plan).length, all);
	assert.doesNotMatch(full.from, /gekürzt/);
});

test('keepInPlan: Nummer, Slug und Titel; Unbekanntes nennt, was es gibt', () => {
	const plan = api.templatePlan('homepage');
	const done = api.keepInPlan(plan, [1, 'ranking-accordion', 'Schlagzeilen']);
	assert.equal(done.kept, 3);
	assert.deepEqual(content(plan), ['teaser', 'ranking-accordion', 'section']);
	assert.throws(
		() => api.keepInPlan(api.templatePlan('homepage'), ['Wetter']),
		(/** @type {any} */ e) => e.code === 'ERR_INVALID_VALUE' && e.suggestions.length > 0
	);
});

test('build: ein Verb vor einem Bindestrich ist ein Name, kein Auftrag', () => {
	const kit = /** @type {any} */ (api.build('Suchseite mit Treffern und Hinzufügen-Knopf'));
	assert.equal(kit.intent, 'page');
	const edit = /** @type {any} */ (
		api.build('Füge der Artikelseite eine Newsletter-Anmeldung hinzu')
	);
	assert.equal(edit.intent, 'edit');
});
