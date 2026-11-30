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

// Runde 7: „template page --plan“ gibt es nicht, also baute ein Agent eine fremde Vorlage um.
test('buildPlan: ohne Vorlage das Gerüst als Bauplan, baubar und ohne Fehler in check', () => {
	const found = /** @type {any} */ (
		api.buildPlan(
			'Mitgliedschaft kündigen: Hinweis zur Laufzeit, Grund auswählen, Begründung, Speichern'
		)
	);
	assert.equal(found.from, 'Gerüst aus den Teilen der Idee');
	const page = found.plan[0];
	assert.equal(page.slug, 'page');
	assert.deepEqual(Object.keys(page.children).sort(), ['Fuß', 'Inhalt', 'Kopf']);
	const text = JSON.stringify(found.plan);
	assert.match(text, /<form action=/);
	assert.match(text, /<\/form>/);
	const html = api.pageDocument(api.renderPlan(found.plan), { title: 'Kündigen' });
	assert.deepEqual(
		api.check(html).findings.filter((f) => f.level === 'error'),
		[]
	);
});

test('buildPlan: mit passender Vorlage deren Plan; Anzahl-Hinweis am Teil', () => {
	const idea = 'Ressortseite Arbeit: Aufmacher, neun Beiträge, Blättern';
	assert.match(
		/** @type {any} */ (api.buildPlan(idea)).from,
		/^Vorlage ressort; schon eingearbeitet: teaser × 9/
	);
	const kit = /** @type {any} */ (api.build(idea));
	assert.match(
		kit.parts.find((/** @type {any} */ p) => p.part.startsWith('neun')).repeat,
		/--repeat teaser=9/
	);
});

test('Artikel mit Teilen nach dem Doppelpunkt ist eine Seite, ein Formular bleibt ein Teil', () => {
	assert.equal(
		/** @type {any} */ (
			api.build(
				'Artikel mit Karte zur Sturmflut: Kopf mit Dachzeile, Lesetext, vier Bilder, Zitat, Schlagwörter'
			)
		).start.name,
		'article'
	);
	assert.equal(
		/** @type {any} */ (api.build('Ein Bestellformular mit Name, E-Mail und Knopf')).intent,
		'part'
	);
});

// Runde 8
test('Ablauf: zusammengesetzte Teile zerfallen in ihre Felder; Checkbox mit Link, Knopf mit Beschriftung', () => {
	const kit = /** @type {any} */ (
		api.build(
			'Mitgliedschaft widerrufen: Vorname und Telefon, Zustimmung mit Link zu den Bedingungen, Knopf Jetzt widerrufen und Link zurück zur Übersicht'
		)
	);
	const text = kit.skeleton.lines.join('\n');
	assert.match(text, /input label=\[Vorname\]/);
	assert.match(text, /input label=\[Telefon\]/);
	assert.match(text, /checkbox label=\[Zustimmung[^\]]*\] linkText=/);
	assert.match(text, /button variant=primary type=submit label=\[Jetzt widerrufen\]/);
	assert.match(text, /text-button element=link label=\[zurück zur Übersicht\]/);
});

test('Plan: wörtlicher Name gewinnt, eine Anzahl meint nie einen Baustein, den es nur einmal gibt', () => {
	const kit = /** @type {any} */ (
		api.build(
			'Seite der Kolumne Stadtrad: Kopf mit Titel, acht Folgen als Beiträge, Kasten Mehr zum Thema mit drei Links'
		)
	);
	const top = (/** @type {string} */ s) =>
		kit.parts.find((/** @type {any} */ p) => p.part.startsWith(s));
	assert.equal(top('acht').top, 'teaser');
	assert.equal(top('Kasten').top, 'topicbox');
	assert.equal(top('Kasten').repeat, undefined);
	const found = /** @type {any} */ (api.buildPlan(kit.query));
	const json = JSON.stringify(found.plan);
	assert.equal(json.match(/"slug":"teaser"/g)?.length, 8);
	assert.equal(json.match(/"slug":"topicbox"/g)?.length, 1);
});

// Restpunkte R4 und R7 (30.11.)
test('Gerüst-Plan: Seitenkopf ohne Themenleiste und ohne Platzhalter', () => {
	const found = /** @type {any} */ (api.buildPlan('Zugang sperren: Begründung, Speichern'));
	const header = found.plan[0].children.Kopf.find((/** @type {any} */ n) => n.slug === 'header');
	assert.equal(header.values.withTopics, false);
	assert.doesNotMatch(JSON.stringify(header), /\[/);
});

test('Plan: benanntes Auswahlmenü ist select, Sortierung über Treffern bleibt der Search Counter', () => {
	const top = (/** @type {string} */ idea, /** @type {string} */ start) =>
		/** @type {any} */ (api.build(idea)).parts.find((/** @type {any} */ p) =>
			p.part.startsWith(start)
		).top;
	assert.equal(
		top('Seite der Reihe Stadtrad: Kopf, Auswahl Reihenfolge, acht Beiträge', 'Auswahl'),
		'select'
	);
	assert.equal(
		top('Suche: Suchfeld, Trefferzahl mit Sortierung, Treffer', 'Trefferzahl'),
		'search-counter'
	);
	// Eine Anzahl auf einer Seite ohne Formular zählt Inhalte, keine Felder.
	assert.notEqual(
		top(
			'Ressortseite Wissen: Aufmacher, Auswahl der Redaktion mit drei Beiträgen, Blättern',
			'Auswahl'
		),
		'select'
	);
});

// Runde 9
test('Vorauswahl: das Kopfwort entscheidet, was nach „mit“ oder „zur“ folgt, sagt nur den Inhalt', () => {
	const first = (/** @type {string} */ q) => api.suggest(q).candidates[0]?.slug;
	assert.equal(first('Karussell mit Folgen'), 'carousel');
	assert.equal(first('Hinweis zur Abstimmung'), 'notice-box');
	assert.equal(first('Teaser mit Bild'), 'teaser');
});

test('Plan: neu eingesetzte Bausteine tragen Listen als Platzhalter in der richtigen Form', () => {
	const found = /** @type {any} */ (
		api.buildPlan(
			'Seite der Reihe Stadtrad: Kopf mit Titel, acht Folgen als Beiträge, Kasten Mehr zum Thema mit vier Links'
		)
	);
	const json = JSON.stringify(found.plan);
	const items = /"slug":"topicbox","values":\{[^}]*"items":(\[\[.*?\]\])/.exec(json)?.[1];
	assert.ok(items, 'items steht im Plan');
	const list = JSON.parse(/** @type {string} */ (items));
	assert.equal(list.length, 4);
	assert.equal(list[0].length, 3);
	assert.match(list[0][2], /^\/adresse-1$/);
});

test('Ablauf: „Formular mit Name“ ist das Feld Name, der Abschnitt hat keine eigene Überschrift', () => {
	const kit = /** @type {any} */ (
		api.build('Mitgliedschaft widerrufen: Formular mit Vorname und Telefon, Speichern')
	);
	const text = kit.skeleton.lines.join('\n');
	assert.match(text, /input label=\[Vorname\]/);
	assert.doesNotMatch(text, /Formular mit/);
	assert.match(text, /section headed=false\n\s+stack gap=medium/);
});
