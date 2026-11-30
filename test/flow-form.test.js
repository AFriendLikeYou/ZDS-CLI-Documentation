import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../src/core/api.js';
import { flowControl } from '../src/core/skeleton.js';

// Gutachten 30.11.2026: In Abläufen landete „Grund auswählen“ bei der Ausgaben-Navigation und
// „Anmerkung“ bei der Newsletter-Anmeldung. In einem Formular gibt es nur Felder, Hinweis, Aktion.
const top = (/** @type {any} */ kit, /** @type {string} */ part) =>
	kit.parts.find((/** @type {any} */ p) => p.part.startsWith(part))?.top;

test('Ablauf: kurze Teile werden Formular-Bausteine, ein Kalendertag eine Lücke', () => {
	const kit = /** @type {any} */ (
		api.build(
			'Mitgliedschaft pausieren: Beginn per Kalender, Häufigkeit monatlich oder jährlich, Begründung, Hinweis zu den Kosten, Speichern, Link zurück'
		)
	);
	assert.equal(kit.start.name, 'page');
	assert.equal(top(kit, 'Häufigkeit'), 'radio');
	assert.equal(top(kit, 'Begründung'), 'textarea');
	assert.equal(top(kit, 'Hinweis'), 'notice-box');
	assert.equal(top(kit, 'Speichern'), 'button');
	assert.equal(top(kit, 'Link zurück'), 'text-button');
	assert.equal(
		kit.parts.find((/** @type {any} */ p) => p.part.startsWith('Beginn')).result,
		'keine'
	);
	assert.ok(kit.gaps.some((/** @type {any} */ g) => g.part.startsWith('Beginn')));
});

test('Ablauf: das Gerüst hat einen Abschnitt für alle Felder, Hinweis vorn, Aktion am Ende', () => {
	const kit = /** @type {any} */ (
		api.build('Probeabo widerrufen: Anrede auswählen, Mitteilung, Hinweis zur Frist, Link zurück')
	);
	const text = kit.skeleton.lines.join('\n');
	assert.equal(text.match(/^\s+section /gm)?.length, 1);
	assert.ok(text.indexOf('notice-box') < text.indexOf('select '));
	// Kein Knopf genannt: Einer steht trotzdem am Ende, vor dem Link.
	assert.ok(text.indexOf(' button ') > text.indexOf('textarea'));
	assert.ok(text.indexOf(' button ') < text.indexOf('text-button'));
});

test('flowControl: lange Teile und Teile ohne Formularwort bleiben bei der Suche', () => {
	assert.equal(flowControl('drei Artikel aus dem Ressort Wirtschaft'), null);
	assert.equal(
		flowControl('eine lange Erklärung mit vielen Wörtern die auch das Wort Hinweis enthält'),
		null
	);
	assert.equal(flowControl('Einwilligung zum Datenschutz')?.slug, 'checkbox');
});

test('Ohne Ablauf greift der Formular-Wortschatz nicht', () => {
	const kit = /** @type {any} */ (
		api.build('Ressortseite Politik: Aufmacher, vier Beiträge, Hinweis zur Wahl, Blättern')
	);
	assert.notEqual(
		kit.parts.find((/** @type {any} */ p) => p.part.startsWith('Hinweis')).result,
		'formular'
	);
});
