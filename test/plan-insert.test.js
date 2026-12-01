// Block-Plan in Seiten-Plan (01.12.2026): zds template <block> --plan --into plan.json, im MCP
// zds_template mit plan true und into. Vorher mischte der Agent das JSON von Hand.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { handle } from '../src/mcp/server.js';

const inhalt = (/** @type {any} */ plan) =>
	plan.nodes.find((/** @type {any} */ n) => n.slug === 'page').children.Inhalt;
const names = (/** @type {any[]} */ list) =>
	list.map((n) => (typeof n === 'string' ? 'roh' : n.slug));

test('insertIntoPlan: ohne Stelle ans Ende des Inhalts, der Seiten-Plan bleibt unverändert', () => {
	const page = api.templatePlan('bookmarks');
	const before = JSON.stringify(page);
	const done = api.insertIntoPlan(page, api.templatePlan('faq'));
	assert.equal(JSON.stringify(page), before);
	const list = inhalt(done.plan);
	assert.equal(list.at(-1).slug, 'section');
	assert.equal(list.at(-1).values.title, 'Häufige Fragen');
	assert.ok('accordion' in done.plan.allowed, 'erlaubte Werte des Blocks stehen dabei');
	assert.match(done.where, /Ende/);
});

test('insertIntoPlan: Stelle nach Slug, Titel, Nummer und in der Tiefe', () => {
	const page = api.templatePlan('bookmarks');
	const faq = api.templatePlan('faq');
	const start = names(inhalt(api.planWithLegend(page)));
	const bySlug = inhalt(api.insertIntoPlan(page, faq, { after: 'filter-chips' }).plan);
	assert.equal(bySlug[start.indexOf('filter-chips') + 1].values.title, 'Häufige Fragen');
	const byTitle = inhalt(api.insertIntoPlan(page, faq, { before: 'Ihre Merkliste' }).plan);
	assert.equal(byTitle[0].values.title, 'Häufige Fragen');
	const byNumber = inhalt(api.insertIntoPlan(page, faq, { after: 1 }).plan);
	assert.equal(byNumber[1].values.title, 'Häufige Fragen');
	// Der pager steht in einem Abschnitt: Der Block kommt dort davor.
	const deep = inhalt(api.insertIntoPlan(page, faq, { before: 'pager' }).plan);
	const section = deep.find((/** @type {any} */ n) =>
		n.children?.Inhalt?.some((/** @type {any} */ c) => c.slug === 'pager')
	);
	const kids = names(section.children.Inhalt);
	assert.equal(kids.indexOf('pager') - 1, kids.lastIndexOf('section'));
});

test('insertIntoPlan: unbekannte Stelle nennt, was im Inhalt steht; das Ergebnis lässt sich bauen', () => {
	const page = api.templatePlan('bookmarks');
	assert.throws(
		() => api.insertIntoPlan(page, api.templatePlan('faq'), { after: 'gibt-es-nicht' }),
		(/** @type {any} */ e) => e.code === 'ERR_INVALID_VALUE' && e.suggestions.length > 0
	);
	const done = api.insertIntoPlan(page, api.templatePlan('faq'), { after: 'filter-chips' });
	const html = api.renderPlan(done.plan);
	assert.match(html, /z-accordion/);
	assert.ok(api.check(html).findings.every((f) => f.level !== 'error'));
});

test('zds_template: plan true mit into gibt den Seiten-Plan mit dem Block zurück', () => {
	const into = api.planWithLegend(api.templatePlan('bookmarks'));
	const res = /** @type {any} */ (
		handle({
			jsonrpc: '2.0',
			id: 1,
			method: 'tools/call',
			params: {
				name: 'zds_template',
				arguments: { name: 'faq', plan: true, into, before: 'pager' }
			}
		})
	);
	// Das Modell liest den Text: der ganze Plan als JSON, dahinter der Hinweis, wohin der Block kam.
	const text = res.result.content.map((/** @type {any} */ c) => c.text).join('\n');
	assert.ok(text.includes('Häufige Fragen'));
	assert.ok(text.includes('"accordion"'));
	assert.match(text, /vor „pager“ gesetzt/);
});
