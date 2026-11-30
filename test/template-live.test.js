import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

// Die fünf Seiten-Vorlagen vom 30.11. gegen die gespeicherten Seiten von zeit.de (Gutachten V10).
// Gemessen wird mit evals/zeitde-abgleich.mjs; hier steht, was sich ohne Browser festhalten lässt.

test('Vorlagen: keine englischen Platzhalter auf der Seite', () => {
	for (const { name } of api.listTemplates()) {
		const html = api.template(name).html;
		assert.deepEqual(html.match(/\[[a-z][A-Za-z]*(?: \d+)?\]/g) ?? [], [], name);
	}
});

test('Vorlagen: Brotkrumen nur, wo die Live-Seite welche hat', () => {
	for (const name of ['author', 'series', 'following'])
		assert.doesNotMatch(api.template(name).html, /z-breadcrumbs/, name);
	for (const name of ['topic', 'author-directory'])
		assert.match(api.template(name).html, /z-breadcrumbs/, name);
});

test('Autorenseite: Fragebogen mit den festen Fragen von zeit.de', () => {
	const html = api.template('author').html;
	const questions = [...html.matchAll(/<h3 class="z-author-questions__title">([^<]+)</g)].map(
		(m) => m[1]
	);
	assert.equal(questions.length, 6);
	assert.equal(questions[0], 'Das treibt mich an');
	assert.ok(html.indexOf('z-author-questions') > html.indexOf('z-author-header'));
	// Paare ohne Antwort fallen weg.
	assert.doesNotMatch(
		api.render('author-questions', { questions: 'Frage|; Frage 2|Ja' }),
		/Frage</
	);
});

test('Folgen verwalten: Bereiche wie live, Platzhalter nur für Sichtbares', () => {
	const t = api.template('following');
	const titles = [...t.html.matchAll(/class="z-section__title"[^>]*>(?:<a[^>]*>)?([^<]+)/g)].map(
		(m) => m[1]
	);
	assert.deepEqual(titles, [
		'Ihre Lieblingsautoren',
		'Ihre Lieblingsserien und -kolumnen',
		'Bekannte Autorinnen und Autoren',
		'Beliebte Podcasts',
		'Beliebte Serien und Kolumnen'
	]);
	assert.equal((t.html.match(/z-teaser--is-podcast-series/g) ?? []).length, 4);
	assert.match(t.html, /Alle Podcasts/);
	assert.doesNotMatch(t.html, /Alle Serien und Kolumnen/);
	// Im Bauplan nur Platzhalter, die man sieht: Titel der Zeilen und der Text im Nutzermenü.
	const plan = JSON.stringify(api.templatePlan('following'));
	assert.doesNotMatch(plan, /\[(Kicker|Anriss|Autorin|Datum|Anzahl)/);
});

test('Autorenverzeichnis: Kopf ist der Page Header (live .centerpage-header)', () => {
	const html = api.template('author-directory').html;
	assert.match(html, /z-page-header__title/);
	assert.doesNotMatch(html, /z-centerpage-header/);
});

/** Folge der Teaser im Plan: s Standard, W breit; nur die erste Liste. @param {any} plan */
const rhythm = (plan) => {
	const out = [];
	const walk = (/** @type {any} */ n) => {
		if (Array.isArray(n)) return n.forEach(walk);
		if (!n || typeof n !== 'object') return;
		if (n.slug === 'teaser' && n.values?.layout !== 'ranked')
			out.push(`${n.values?.layout === 'wide' ? 'W' : 's'}${/\d+/.exec(n.values?.title ?? '')}`);
		Object.values(n).forEach(walk);
	};
	walk(plan);
	return out.join(' ');
};

test('--repeat: Themenseite hält den Wechsel zwei Standard, ein breiter', () => {
	const plan = api.templatePlan('topic');
	assert.ok(api.repeatInPlan(plan, 'teaser', 12));
	assert.equal(rhythm(plan), 's1 s2 W3 s4 s5 W6 s7 s8 W9 s10 s11 W12');
	assert.ok(api.repeatInPlan(plan, 'teaser', 4));
	assert.equal(rhythm(plan), 's1 s2 W3 s4');
	// Gleiche Einträge: der letzte wird kopiert, die Zahl zählt weiter.
	const series = api.templatePlan('series');
	api.repeatInPlan(series, 'teaser', 7);
	assert.equal(rhythm(series), 's1 s2 s3 s4 s5 s6 s7');
});

test('--repeat: Ziel wählbar mit @n und @all', () => {
	const count = (/** @type {any} */ list) => list.filter((n) => n?.slug === 'teaser').length;
	const carousels = (/** @type {any} */ plan) => {
		const lists = [];
		const walk = (/** @type {any} */ n) => {
			if (Array.isArray(n)) {
				if (count(n) >= 2) lists.push(count(n));
				return n.forEach(walk);
			}
			if (n && typeof n === 'object') Object.values(n).forEach(walk);
		};
		walk(plan);
		return lists;
	};
	const before = carousels(api.templatePlan('video'));
	const second = api.templatePlan('video');
	assert.ok(api.repeatInPlan(second, 'teaser@2', 7));
	assert.deepEqual(carousels(second), [before[0], 7, ...before.slice(2)]);
	const all = api.templatePlan('video');
	assert.ok(api.repeatInPlan(all, 'teaser@all', 4));
	assert.ok(carousels(all).every((n) => n === 4));
	assert.equal(api.repeatInPlan(api.templatePlan('video'), 'teaser@9', 4), false);
	// Platzhalter „[… 2.6 …]“: gezählt wird die letzte Zahl, die Nummer des Karussells bleibt.
	assert.match(JSON.stringify(second), /Video 2\.7\b/);
	assert.doesNotMatch(JSON.stringify(second), /Video 3\.7\b/);
	// Plan bleibt renderbar und ohne Fehler.
	const topic = api.templatePlan('topic');
	api.repeatInPlan(topic, 'teaser', 12);
	for (const plan of [second, topic])
		assert.deepEqual(
			api.check(api.renderPlan(plan)).findings.filter((f) => f.level === 'error'),
			[]
		);
});
