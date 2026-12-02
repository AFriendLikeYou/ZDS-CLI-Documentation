import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../src/core/api.js';
import { PREVIEW_TOOLS } from '../src/mcp/preview.js';

const rules = (/** @type {unknown} */ plan) => api.checkPlan(plan).findings.map((f) => f.rule);

test('Eigene Vorlagen: checkPlan meldet nichts (keine Falschmeldungen)', () => {
	for (const t of api.listTemplates()) {
		const { findings } = api.checkPlan(api.templatePlan(t.name));
		assert.deepEqual(
			findings.map((f) => f.message),
			[],
			`Vorlage ${t.name}`
		);
	}
});

test('Button im Teaser wird gemeldet, mit Pfad und Vorschlag', () => {
	const { ok, findings } = api.checkPlan([
		{
			slug: 'section',
			values: { title: 'Politik' },
			children: [
				{
					slug: 'teaser',
					values: { title: '[Titel]' },
					children: { Titel: [{ slug: 'button', values: { label: 'Mehr' } }] }
				}
			]
		}
	]);
	assert.equal(ok, false);
	const f = findings.find((x) => x.rule === 'plan/not-allowed-child');
	assert.ok(f, 'Befund plan/not-allowed-child');
	assert.equal(f.level, 'error');
	assert.equal(f.line, 1);
	assert.equal(f.path, 'section > Inhalt[0] > teaser > Titel[0] > button');
	assert.match(f.message, /kein Behälter/);
	assert.match(f.suggestion, /neben teaser/);
});

test('Teaser in einem Button wird gemeldet', () => {
	const findings = api.checkPlan([
		{ slug: 'button', values: { label: 'Los' }, children: [{ slug: 'teaser', values: {} }] }
	]).findings;
	assert.ok(findings.some((f) => f.rule === 'plan/not-allowed-child' && f.slug === 'teaser'));
});

test('Eigenschaft statt Kind: Bookmark im Teaser verweist auf teaser.bookmark', () => {
	const f = api
		.checkPlan([{ slug: 'teaser', values: { title: '[Titel]' }, children: [{ slug: 'bookmark' }] }])
		.findings.find((x) => x.rule === 'plan/not-allowed-child');
	assert.match(String(f?.suggestion), /Eigenschaft bookmark/);
});

test('Feste Stellen aus den Daten: page › Kopf nimmt keinen Teaser, Footer gehört in den Fuß', () => {
	const plan = api.templatePlan('topic');
	const page = /** @type {any} */ (plan.find((n) => typeof n !== 'string' && n.slug === 'page'));
	page.children.Kopf.push({ slug: 'teaser', values: {} });
	page.children.Inhalt[0] = { slug: 'footer', values: {} };
	const findings = api.checkPlan(plan).findings.filter((f) => f.rule === 'plan/not-allowed-child');
	assert.ok(findings.some((f) => /page › Kopf nimmt skip-link, header/.test(f.message)));
	assert.ok(findings.some((f) => /Footer gehört in page › Fuß/.test(f.message)));
	assert.ok(findings.every((f) => f.level === 'warn'));
});

test('Stelle nur mit Schalter: section › Aktion ohne Überschrift nennt headed=true', () => {
	const f = api
		.checkPlan([
			{
				slug: 'section',
				values: { title: 'x', headed: false },
				children: { Aktion: [{ slug: 'follow-button' }] }
			}
		])
		.findings.find((x) => x.rule === 'plan/no-slot');
	assert.match(String(f?.suggestion), /headed=true/);
});

test('Fehlender Pflichtwert (Beispieltext der Vorgabe) wird gemeldet', () => {
	const findings = api.checkPlan([{ slug: 'teaser', values: { title: '[Titel]' } }]).findings;
	const f = findings.find((x) => x.rule === 'plan/missing-value');
	assert.ok(f);
	assert.equal(f.level, 'warn');
	assert.match(f.message, /author/);
	assert.doesNotMatch(f.message, /Ohne [^.]*\btitle\b/);
});

test('Unbekannter slug, unbekannte und ungültige Werte werden gemeldet', () => {
	assert.deepEqual(rules([{ slug: 'teaserr' }]), ['plan/unknown-component']);
	const f = api.checkPlan([{ slug: 'teaserr' }]).findings[0];
	assert.match(f.suggestion, /teaser/);
	assert.ok(
		rules([{ slug: 'button', values: { label: 'x', farbe: 'rot' } }]).includes('plan/unknown-value')
	);
	assert.ok(
		rules([{ slug: 'button', values: { label: 'x', variant: 'lila' } }]).includes(
			'plan/invalid-value'
		)
	);
});

test('Legende und --props nennen erlaubte Kinder', () => {
	const allowed = api.planLegend(api.templatePlan('topic'));
	assert.match(allowed.page, /children: Kopf: skip-link\|header/);
	assert.match(
		api.propsDoc('news-list').text,
		/children \(je Stelle erlaubt\): Inhalt: news-teaser/
	);
	assert.equal(api.childrenText('button'), '');
});

test('zds_preview: Befunde zum Plan kommen dazu, gerendert wird trotzdem', () => {
	const [tool] = PREVIEW_TOOLS;
	const out = tool.run({
		plan: [
			{
				slug: 'section',
				values: { title: 'Politik' },
				children: [
					{ slug: 'teaser', values: { title: 'Ein Titel' }, children: [{ slug: 'button' }] },
					{ slug: 'button', values: { label: 'Mehr laden' } }
				]
			}
		]
	});
	const plan = out.data.findings.filter((/** @type {any} */ f) => f.rule.startsWith('plan/'));
	assert.ok(plan.some((/** @type {any} */ f) => f.rule === 'plan/not-allowed-child'));
	for (const f of plan)
		assert.deepEqual(Object.keys(f), ['rule', 'level', 'line', 'message', 'suggestion']);
	assert.equal(out.data.ok, false);
	assert.match(out.data.html, /Mehr laden/);
	assert.match(out.text, /plan\/not-allowed-child/);
	assert.throws(() => tool.run({ plan: [{ slug: 'teaserr' }] }), /teaserr/);
});
