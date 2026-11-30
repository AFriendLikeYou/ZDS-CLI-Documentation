// Plan ehrlicher machen (Gutachten Vorlagen 30.11.2026, V1): höhere Mindestpassung, „eindeutig“
// nur mit mehr als einem Wort oder dem Namen, Rezeptwahl über ganze Wörter, Abläufe ohne Vorlage
// im Seitenrahmen mit Rezept form, wörtliche Namen. Die Ideen hier sind bewusst andere als in
// evals/build-holdout.json.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { FIT_MIN } from '../src/core/suggest.js';

/** @param {string} idea */
const kitOf = (idea) => /** @type {any} */ (api.build(idea));

test('Mindestpassung 0,4 wie bei Astryx', () => {
	assert.equal(FIT_MIN, 0.4);
});

test('Ein Wort allein ist nicht „eindeutig“, außer es ist der Name', () => {
	const weather = api.suggest('Wetter');
	assert.notEqual(weather.result, 'eindeutig');
	assert.ok(weather.candidates.every((c) => c.confidence !== 'hoch'));
	// Der Name selbst bleibt eindeutig, auch mit einem Buchstaben daneben bei langen Wörtern.
	assert.equal(api.suggest('Karussell').result, 'eindeutig');
	assert.equal(api.suggest('Akordeon').result, 'eindeutig');
});

test('Wörtliche Namen: „Mehr zum Thema“ und „Liste von Autoren“', () => {
	const box = api.suggest('Kasten Mehr zum Thema am Ende des Textes');
	assert.equal(box.result, 'eindeutig');
	assert.equal(box.candidates[0].slug, 'topicbox');
	const authors = api.suggest('Liste von Autoren');
	assert.equal(authors.candidates[0]?.slug, 'author-list');
	assert.notEqual(authors.result, 'keine');
	// Ein Lücken-Satz eines Bausteins, der gar nicht getroffen ist, steht nicht daneben.
	assert.ok(authors.knownGaps.every((g) => authors.candidates.some((c) => c.slug === g.source)));
});

test('Abläufe ohne Vorlage: Seitenrahmen und Rezept form', () => {
	for (const idea of [
		'Mitgliedschaft kündigen mit Grund und Bestätigung',
		'Podcast-Benachrichtigungen abbestellen',
		'Abo pausieren',
		'Registrierung für das Leserforum'
	]) {
		const kit = kitOf(idea);
		assert.equal(kit.start.name, 'page', idea);
		assert.equal(kit.start.basis, 'fallback', idea);
		assert.match(kit.start.reason, /Ablauf/, idea);
		assert.equal(kit.recipe?.recipe, 'form', idea);
	}
	// Steht der Ablauf nur als Teil hinter der Seite, entscheidet die Seite.
	assert.equal(
		kitOf('Mein Konto: Hinweis zum Abo, Abo kündigen mit Rückfrage').start.name,
		'account-settings'
	);
});

test('Rezeptwahl über ganze Wörter, nicht über Wortteile', () => {
	// „Anmeldung“ enthält „meldung“ (feedback), ist aber keine.
	assert.notEqual(kitOf('Leserfest mit Programm und Anmeldung').recipe?.recipe, 'feedback');
	// „Merkliste … Artikeln“: Artikel stehen hinten als Teil, die Seite ist keine Artikelseite.
	assert.notEqual(kitOf('Leseliste mit gemerkten Artikeln').recipe?.recipe, 'article');
	// Als Bestimmungswort vor „Seite“ zählt das Wort („Kontaktseite“ → Kontakt).
	assert.equal(kitOf('Kontaktseite für Hinweise an die Redaktion').recipe?.recipe, 'form');
});

test('Unter der Mindestpassung: Start nur, wenn die Teile die Vorlage tragen', () => {
	const kit = kitOf(
		'Börse und Finanzen: Börsenticker, Aufmacher, vier Artikel, Reihe zum Wischen, Brotkrumen'
	);
	assert.equal(kit.start.name, 'ressort');
	assert.ok(kit.start.fit < FIT_MIN);
	assert.match(kit.start.reason, /Teile tragen sie/);
	const loose = kitOf('Kontaktformular: Name, E-Mail, Telefon, Nachricht, Absenden');
	assert.equal(loose.start.name, 'page');
});
