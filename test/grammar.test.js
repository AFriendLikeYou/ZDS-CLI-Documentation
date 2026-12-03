// @ts-check
// Grammatik (Brief „ZDS als Grammatik“, Phase 1): Abstandsmatrix, Kompositionsregeln, Vertrag der
// Vorlage contact-form mit vier Zuständen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

const rules = (/** @type {string} */ html) => api.check(html).findings.map((f) => f.rule);
const form = (/** @type {string} */ state = 'empty') =>
	api.template('contact-form', { state }).html;

test('Abstandsmatrix: jede Beziehung hat Rolle, Stufe und einen Token, den es gibt', () => {
	const names = new Set(api.tokens().map((t) => t.name));
	assert.equal(api.SPACING_RELATIONS.length, 6);
	for (const r of api.SPACING_RELATIONS) {
		assert.ok(['stack', 'inline', 'inset'].includes(r.role), r.id);
		assert.ok(r.step && r.relation && r.example && r.today, r.id);
		assert.ok(names.has(r.token), `${r.id}: ${r.token}`);
		assert.doesNotMatch(r.step, /\d/, `${r.id}: Stufe als Name, kein Pixelwert`);
	}
});

test('Kompositionsregeln: fünf, jede mit Grund, Lösung und Quelle, bei den Bausteinen mitgeliefert', () => {
	assert.equal(api.COMPOSITION_RULES.length, 5);
	for (const r of api.COMPOSITION_RULES) {
		assert.ok(r.why && r.fix && r.source && r.rule && r.scope, r.id);
		assert.ok(r.check || r.values, `${r.id}: wird geprüft`);
		for (const slug of r.components) {
			const doc = /** @type {any} */ (api.component(slug, { detail: 'compact' }));
			assert.ok(
				doc.composition.some((/** @type {any} */ c) => c.id === r.id && c.why && c.fix),
				`${slug} liefert ${r.id}`
			);
		}
	}
	assert.match(JSON.stringify(api.componentDoc('button', { detail: 'full' })), /form\/one-primary/);
	const g = /** @type {any} */ (api.manifest()).grammar;
	assert.equal(g.rules.length, 5);
	assert.equal(g.spacing.length, 6);
	assert.ok(g.contracts.some((/** @type {any} */ c) => c.template === 'contact-form'));
	assert.ok(g.gaps.some((/** @type {any} */ x) => x.slug === 'textarea' && x.fallback));
});

test('Kontaktformular: ohne Fehler keine Befunde der Grammatik, zweite Hauptaktion wird gemeldet', () => {
	for (const state of ['empty', 'error', 'sending', 'success']) {
		const result = api.check(form(state));
		assert.deepEqual(
			result.findings.filter((f) => f.level === 'error'),
			[],
			state
		);
		assert.deepEqual(
			result.findings.map((f) => f.rule).filter((r) => r !== 'zds/proposal'),
			[],
			state
		);
	}
	const second = form().replace(
		'<button type="button" class="z-text-button',
		'<button type="button" class="z-button z-button--primary">Entwurf speichern</button><button type="button" class="z-text-button'
	);
	const found = api.check(second).findings.filter((f) => f.rule === 'form/one-primary');
	assert.equal(found.length, 1);
	assert.equal(found[0].level, 'error');
	assert.match(found[0].suggestion, /Text Button|variant=default/);
	// Im Formular meldet nur die strengere Regel, nicht beide.
	assert.ok(!rules(second).includes('button/one-primary'));
});

test('Reihenfolge, Absenden im Formular, Pflichtfeld mit Fehlertext', () => {
	const box = api.render('checkbox', {
		label: 'Ich habe die Datenschutzerklärung gelesen.',
		linkText: 'Datenschutzerklärung',
		href: '/datenschutz'
	});
	const field = api.render('input', { label: 'Name', placeholder: '' });
	const submit = api.render('button', { type: 'submit', variant: 'primary', label: 'Senden' });
	assert.ok(rules(`<form>${box}${field}${submit}</form>`).includes('form/order'));
	assert.ok(rules(`<form>${field}${submit}${box}</form>`).includes('form/order'));
	assert.ok(!rules(`<form>${field}${box}${submit}</form>`).includes('form/order'));
	assert.ok(rules(`<div>${field}${submit}</div>`).includes('form/submit-in-form'));
	// Ein einzeln gezeigter Knopf ist ein Beispiel des Bausteins.
	assert.ok(!rules(submit).includes('form/submit-in-form'));
	const required = api.render('input', { label: 'Name', placeholder: '', required: true });
	assert.ok(rules(`<form>${required}${submit}</form>`).includes('form/required-error-text'));
	assert.ok(!rules(required).includes('form/required-error-text'));
});

test('Bauplan: linkText ohne href und Pflichtfeld ohne errorText fallen vor dem Rendern auf', () => {
	const found = api.checkPlan([
		{ slug: 'checkbox', values: { label: 'Ich stimme den AGB zu.', linkText: 'AGB' } },
		{ slug: 'input', values: { label: 'Name', placeholder: '', required: true } }
	]).findings;
	const link = found.find((f) => f.rule === 'form/link-href');
	assert.equal(link?.level, 'error');
	assert.match(link?.suggestion ?? '', /href/);
	assert.ok(found.some((f) => f.rule === 'form/required-error-text'));
	assert.deepEqual(
		api
			.checkPlan(api.templatePlan('contact-form'))
			.findings.filter((f) => f.rule.startsWith('form/')),
		[]
	);
});

test('Vertrag der Vorlage: Zustände, Stellen, Reihenfolge, Textlänge', () => {
	const t = /** @type {any} */ (api.template('contact-form'));
	assert.deepEqual(t.contract.states, ['empty', 'error', 'sending', 'success']);
	for (const state of t.contract.states)
		assert.deepEqual(
			api.checkContract(t.contract, api.templatePlan('contact-form', { state }), { state }),
			[],
			state
		);
	assert.match(form('error'), /aria-invalid="true"/);
	assert.match(form('sending'), /aria-busy="true"[\s\S]*Wird gesendet/);
	assert.doesNotMatch(form('sending'), /disabled/);
	assert.match(form('success'), /z-notice-box/);
	assert.doesNotMatch(form('success'), /<form/);
	assert.throws(
		() => api.template('contact-form', { state: 'kaputt' }),
		(/** @type {any} */ e) => e.code === 'ERR_INVALID_VALUE' && e.suggestions.length === 4
	);
	const plan = JSON.stringify(api.templatePlan('contact-form'));
	const broken = (/** @type {string} */ a, /** @type {string} */ b) => {
		assert.ok(plan.includes(a), a);
		return api
			.checkContract(t.contract, JSON.parse(plan.replace(a, b)))
			.map((/** @type {any} */ f) => f.rule);
	};
	assert.deepEqual(
		broken(
			'{"slug":"text-button","values":{"label":"Abbrechen"}}',
			'{"slug":"button","values":{"variant":"primary","type":"submit","label":"Entwurf speichern"}}'
		),
		['contract/slot-count']
	);
	assert.deepEqual(
		broken('"label":"Nachricht senden"', '"label":"Jetzt meine Nachricht an die Redaktion senden"'),
		['contract/text-length']
	);
	assert.deepEqual(broken('"type":"submit",', ''), ['contract/slot-value']);
	// Jeder Befund nennt den nächsten Schritt.
	for (const f of api.checkContract(t.contract, [
		{ slug: 'button', values: { variant: 'primary' } }
	]))
		assert.ok(f.suggestion.length > 10, f.rule);
});
