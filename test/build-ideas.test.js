// build mit freien Ideen, wie Entwickler sie schreiben (Runde 29.11.): Seitenrahmen erkennen,
// keine Treffer über ein einzelnes Wort, Aufzählungen zusammenhalten, Reihenfolge der Idee.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

const WAHL =
	'Themenseite zur Bundestagswahl: großer Aufmacher mit Bild, Liste mit fünf aktuellen Artikeln, Box mit den wichtigsten Themen als Links, Bereich Meistgelesen mit drei Artikeln, Balkengrafik mit den Umfragewerten der Parteien, am Ende Blättern. Mit Kopf und Fuß von ZEIT ONLINE';
const ABO =
	'Seite ‚Abo verwalten‘ mit Hinweis, dass das Abo am 1. März endet; das aktuelle Abo (Name, Preis, nächste Abbuchung) mit Knopf ‚Abo ändern‘; Formular für die Lieferadresse (Anrede als Auswahl, Vorname, Nachname, Straße, PLZ, Ort, Anmerkung mehrzeilig) mit Speichern; Schalter für drei Newsletter; Liste der letzten drei Rechnungen mit Download; häufige Fragen zum Aufklappen; ‚Abo kündigen‘ mit Sicherheitsabfrage';
const ARTIKEL =
	'Artikelseite für ein Interview: Kopf mit Spitzmarke, Titel, Vorspann, Autorin und Datum, Vorlesen-Funktion und Merken; großes Bild mit Bildunterschrift; Text mit vier Fragen und Antworten, dazwischen ein herausgehobenes Zitat und ein Infokasten zur Person; darunter Schlagwörter, Teilen-Leiste, Newsletter-Anmeldung und drei weiterführende Artikel';
const SPIELE =
	'Übersichtsseite ‚Spiele‘: Seitenkopf mit Titel und kurzem Text; Karussell ‚Heute neu‘ mit vier Spielen; Raster mit sechs Spiel-Kacheln, jede mit Bild, Name, Kategorie-Markierung und Knopf ‚Spielen‘; Umschalter ‚Alle / Wortspiele / Logik / Quiz‘ über dem Raster; Zeile ‚Dein Fortschritt: 3 von 7 Tagen gespielt‘ mit Balken; Hinweis auf das Spiele-Abo mit Knopf; Podcast-Empfehlung mit Abspielknopf. Mit Kopf und Fuß von ZEIT ONLINE';

/** @param {string} idea */
const kitOf = (idea) => /** @type {any} */ (api.build(idea));

/** Teil, der mit `start` beginnt. @param {any} kit @param {string} start */
function part(kit, start) {
	const p = kit.parts.find((/** @type {any} */ x) => x.part.startsWith(start));
	assert.ok(p, `kein Teil „${start}…“ in ${kit.parts.map((/** @type {any} */ x) => x.part)}`);
	return p;
}

/** Slug des ersten Kandidaten, „keine“ ohne. @param {any} p */
const topOf = (p) => (p.result === 'keine' || !p.top ? 'keine' : p.top.split(' ').pop());

/** Die Teile stehen in der Reihenfolge der Idee. @param {any} kit @param {string} idea */
function assertOrder(kit, idea) {
	const at = kit.parts.map((/** @type {any} */ p) => idea.indexOf(p.part.slice(0, 12)));
	assert.ok(
		at.every((/** @type {number} */ i) => i >= 0),
		`Teil nicht in der Idee: ${at}`
	);
	assert.deepEqual(
		at,
		[...at].sort((a, b) => a - b),
		'Reihenfolge der Idee'
	);
}

/** Notiz im Gerüst zu einem Teil. @param {any} kit @param {string} start */
const noteOf = (kit, start) =>
	kit.skeleton?.notes.find((/** @type {any} */ n) => n.part.startsWith(start))?.note ?? '';

test('Themenseite: Kopf und Fuß sind der Seitenrahmen, Balkengrafik eine Lücke', () => {
	const kit = kitOf(WAHL);
	// Seit 30.11. gibt es die Vorlage topic (Themen- und Schwerpunktseite nach zeit.de).
	assert.equal(kit.start.name, 'topic');
	const frame = part(kit, 'Mit Kopf und Fuß');
	assert.equal(frame.result, 'rahmen');
	assert.match(noteOf(kit, 'Mit Kopf und Fuß'), /Seitenrahmen/);
	for (const p of kit.parts) assert.ok(!['article-header', 'article-footer'].includes(topOf(p)));
	assert.equal(topOf(part(kit, 'Balkengrafik')), 'keine');
	assert.equal(topOf(part(kit, 'großer Aufmacher')), 'teaser');
	assert.equal(topOf(part(kit, 'Bereich Meistgelesen')), 'most-read');
	assert.equal(topOf(part(kit, 'am Ende Blättern')), 'pager');
	assert.ok(['topic-row', 'topic'].includes(topOf(part(kit, 'Box mit den wichtigsten Themen'))));
	assertOrder(kit, WAHL);
});

test('Abo verwalten: Konto-Einstellungen, kein Newsletter wegen „Abo“, Lücken statt Fehlgriffe', () => {
	const kit = kitOf(ABO);
	assert.equal(kit.start.name, 'account-settings');
	assert.ok(kit.alternatives.some((/** @type {any} */ a) => a.name === 'subscription-order'));
	for (const p of kit.parts)
		if (!/newsletter/i.test(p.part)) assert.notEqual(topOf(p), 'newsletter-signup', p.part);
	assert.equal(topOf(part(kit, 'Hinweis, dass das Abo')), 'notice-box');
	assert.equal(topOf(part(kit, 'das aktuelle Abo')), 'keine');
	assert.equal(topOf(part(kit, 'Formular für die Lieferadresse')), 'input');
	assert.equal(topOf(part(kit, 'Anrede als Auswahl')), 'select');
	assert.equal(topOf(part(kit, 'Anmerkung mehrzeilig')), 'textarea');
	assert.ok(['toggle', 'settings-list'].includes(topOf(part(kit, 'Schalter für drei'))));
	assert.equal(topOf(part(kit, 'Liste der letzten drei Rechnungen')), 'keine');
	assert.ok(['faq', 'accordion'].includes(topOf(part(kit, 'häufige Fragen'))));
	assert.ok(['modal', 'confirm-delete'].includes(topOf(part(kit, '‚Abo kündigen‘'))));
	assertOrder(kit, ABO);
});

test('Interview: ein Artikelkopf für die ganze Aufzählung, Teile der Vorlage als „steckt in der Vorlage“', () => {
	const kit = kitOf(ARTIKEL);
	assert.equal(kit.start.name, 'article');
	assert.equal(kit.skeleton.basis, 'template');
	const heads = kit.parts.filter((/** @type {any} */ p) => topOf(p) === 'article-header');
	assert.equal(heads.length, 1, 'genau ein Artikelkopf');
	for (const w of ['Spitzmarke', 'Titel', 'Vorspann', 'Autorin', 'Datum', 'Vorlesen', 'Merken'])
		assert.ok(heads[0].part.includes(w), w);
	assert.ok(!kit.parts.some((/** @type {any} */ p) => /Interview/.test(p.part)));
	assert.ok(['quote', 'keine'].includes(topOf(part(kit, 'dazwischen ein herausgehobenes Zitat'))));
	assert.equal(topOf(part(kit, 'ein Infokasten zur Person')), 'box');
	assert.equal(topOf(part(kit, 'Teilen-Leiste')), 'article-footer');
	assert.match(noteOf(kit, 'Teilen-Leiste'), /steckt in der Vorlage article/);
	assert.match(noteOf(kit, 'großes Bild'), /steckt in der Vorlage article/);
	assert.notEqual(topOf(part(kit, 'drei weiterführende Artikel')), 'article-tags');
	assertOrder(kit, ARTIKEL);
});

test('Spiele: keine Vorlage passt, dann der leere Seitenrahmen ohne fremde Vorlage', () => {
	const kit = kitOf(SPIELE);
	assert.equal(kit.start.name, 'page');
	assert.equal(kit.start.basis, 'fallback');
	assert.deepEqual(kit.alternatives, []);
	assert.doesNotMatch(kit.start.reason, /Podcast|Newsletter/);
	assert.equal(part(kit, 'Mit Kopf und Fuß').result, 'rahmen');
	for (const p of kit.parts) assert.notEqual(topOf(p), 'newsletter-signup', p.part);
	assert.equal(topOf(part(kit, 'Zeile ‚Dein Fortschritt')), 'keine');
	assert.equal(topOf(part(kit, 'Hinweis auf das Spiele-Abo')), 'notice-box');
	assert.equal(topOf(part(kit, 'Karussell')), 'carousel');
	// „jede mit Bild, Name …“ beschreibt die Kacheln, kein eigener Teil.
	assert.ok(part(kit, 'Raster mit sechs Spiel-Kacheln').part.includes('Kategorie-Markierung'));
	assert.ok(!kit.parts.some((/** @type {any} */ p) => p.part === 'Name'));
	// Der Seitenkopf ist der page-header des Vorschlags, kein zweiter.
	assert.equal(
		kit.skeleton.lines.filter((/** @type {string} */ l) => /page-header/.test(l)).length,
		1
	);
	assertOrder(kit, SPIELE);
});

test('suggest: Kategorie-Markierung ist ein Tag, kein Filter', () => {
	assert.equal(api.suggest('Kategorie-Markierung auf Bild').candidates[0]?.slug, 'tag');
});

test('Auswahl, die mit „Alle“ beginnt, führt zu den Filter Chips, nicht zur Button Group oder einer Ressort-Vorlage', () => {
	const kit = api.build(
		'Übersicht aller Newsletter: Kopf mit großem Bild und Titel; vier Newsletter zum Anmelden; ein Umschalter ‚Alle / Politik / Wissen / Kultur‘ darüber; häufige Fragen'
	);
	const part = kit.parts.find((p) => /Umschalter/.test(p.part));
	assert.equal(part?.top ?? part?.use, 'filter-chips');
	// Ohne „Alle“ bleibt der Umschalter die Button Group.
	assert.equal(api.suggest('Umschalter Hell / Dunkel').candidates[0].slug, 'button-group');
});

test('Formular in einem Abschnitt: Felder nach „mit“ bleiben ein Teil, Kontaktseite ist keine Autorenseite', () => {
	const kit = kitOf(
		'Schwerpunktseite „Wohnen in der Krise“: Einleitung, vier Beiträge, Bereich „Schreiben Sie uns“ mit Name, E-Mail, Wohnort, Auswahl Miete oder Eigentum, drei verwandte Themen'
	);
	assert.equal(kit.start.name, 'topic');
	const parts = kit.parts.map((/** @type {any} */ p) => p.part);
	assert.ok(
		parts.some((p) => /Schreiben Sie uns.*Name, E-Mail, Wohnort, Auswahl/.test(p)),
		parts.join(' | ')
	);
	assert.ok(!parts.includes('E-Mail') && !parts.includes('Wohnort'));
	assert.ok(parts.includes('drei verwandte Themen'));
	const contact = kitOf('Kontaktseite mit Name, E-Mail und Nachricht, darunter Hinweise');
	assert.notEqual(contact.start.name, 'author');
	assert.equal(contact.recipe?.recipe, 'form');
});

test('Formularseite ohne Vorlage: Einleitung im Seitenkopf, Felder in einem Abschnitt, Paar im Raster, ein Knopf', () => {
	const kit = kitOf(
		'Seite „Schreiben Sie der Redaktion“: ein kurzer einleitender Satz, dann ein Formular mit Vorname und Nachname nebeneinander, E-Mail, einer Auswahl des Ressorts, dem Betreff, einem großen Feld für die Nachricht, einer Einwilligung zum Datenschutz und dem Knopf zum Absenden. Darunter drei häufige Fragen zum Aufklappen'
	);
	const lines = /** @type {string[]} */ (kit.skeleton.lines);
	const text = lines.join('\n');
	assert.match(text, /page-header withIntro=true/);
	assert.match(text, /grid columns=halves\n\s+input label=Vorname\n\s+input label=Nachname/);
	for (const field of [
		'input label=E-Mail',
		'select',
		'input label=Betreff',
		'textarea label=Nachricht',
		'checkbox'
	])
		assert.ok(
			lines.some((l) => l.trim() === field),
			field
		);
	assert.equal(
		lines.filter((l) => /^\s+button\b.*type=submit/.test(l)).length,
		1,
		'genau ein Absenden-Knopf'
	);
	assert.ok(
		lines.findIndex((l) => /button.*type=submit/.test(l)) >
			lines.findIndex((l) => /checkbox/.test(l))
	);
	assert.equal(kit.recipe?.recipe, 'form');
});
