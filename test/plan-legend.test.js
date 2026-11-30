import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as api from '../src/core/api.js';

// Runden 7 und 8: 5 bis 9 von 16 bis 26 Aufrufen je Seite waren `component <slug> --props`.
test('planLegend: je Baustein des Plans eine Zeile mit Auswahlwerten, Schaltern und Namen', () => {
	const plan = api.templatePlan('topic');
	const allowed = api.planLegend(plan);
	assert.ok(allowed.teaser && allowed.pager && allowed['image-header']);
	assert.match(allowed.teaser, /layout: [\w|*]*default\*/);
	assert.match(allowed.teaser, /true\|false\*|true\*\|false/);
	// Bedingungen stehen dabei, damit kein Wert ohne Wirkung gesetzt wird.
	assert.match(allowed.teaser, /\(nur mit [^)]+\)/);
	// Knapp: deutlich kleiner als die Kurzlisten derselben Bausteine zusammen.
	const props = Object.keys(allowed)
		.map((slug) => api.propsDoc(slug).text.length)
		.reduce((a, b) => a + b, 0);
	assert.ok(JSON.stringify(allowed).length < props * 0.4, 'Legende unter 40 % der Kurzlisten');
});

test('Plan mit allowed lässt sich bauen wie der bloße Plan', () => {
	const plan = api.templatePlan('faq');
	const wrapped = { allowed: api.planLegend(plan), nodes: plan };
	assert.equal(api.renderPlan(wrapped), api.renderPlan(plan));
});

test('CLI: --plan gibt allowed und nodes aus, --bare nur die Liste', () => {
	const run = (/** @type {string[]} */ args) =>
		JSON.parse(execFileSync('node', ['src/cli/zds.js', ...args], { encoding: 'utf8' }));
	const full = run(['template', 'faq', '--plan']);
	assert.deepEqual(Object.keys(full), ['allowed', 'nodes']);
	assert.ok(Array.isArray(run(['template', 'faq', '--plan', '--bare'])));
});

// Zweiter Hebel: Pflichtwerte im Plan ohne Vorlage.
test('Gerüst-Plan: Felder mit Kennung, Namen und Art, Auswahlmenü mit Möglichkeiten', () => {
	const found = /** @type {any} */ (
		api.buildPlan(
			'Mitgliedschaft kündigen: Vorname und E-Mail, Grund auswählen, Begründung, Speichern'
		)
	);
	/** @type {any[]} */
	const nodes = [];
	const visit = (/** @type {any} */ n) => {
		if (!n || typeof n === 'string') return;
		nodes.push(n);
		for (const list of Object.values(n.children ?? {})) /** @type {any[]} */ (list).forEach(visit);
	};
	found.plan.forEach(visit);
	const by = (/** @type {string} */ label) =>
		nodes.find((n) => n.values?.label === `[${label}]`).values;
	assert.equal(by('Vorname').id, 'vorname');
	assert.equal(by('Vorname').name, 'vorname');
	assert.equal(by('Vorname').placeholder, '');
	assert.equal(by('E-Mail').type, 'email');
	assert.equal(by('Grund auswählen').id, 'grund');
	assert.equal(by('Grund auswählen').items.length, 3);
	assert.equal(by('Begründung').name, 'begruendung');
	const ids = nodes.map((n) => n.values?.id).filter(Boolean);
	assert.equal(new Set(ids).size, ids.length, 'Kennungen eindeutig');
});
