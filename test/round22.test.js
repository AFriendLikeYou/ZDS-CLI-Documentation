// @ts-check
// Runde 22 (29.11.): Vergleich Markdown gegen JSON. Der Schalter ZDS_MCP_FORMAT und die knappen
// JSON-Formen (src/mcp/lean.js) halten diese Tests fest.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leanJson } from '../src/mcp/lean.js';
import { handle } from '../src/mcp/server.js';

const call = (
	/** @type {string} */ name,
	/** @type {object} */ args,
	/** @type {string} */ format
) => {
	const before = process.env.ZDS_MCP_FORMAT;
	if (format) process.env.ZDS_MCP_FORMAT = format;
	else delete process.env.ZDS_MCP_FORMAT;
	try {
		return /** @type {any} */ (
			handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })
		).result;
	} finally {
		if (before === undefined) delete process.env.ZDS_MCP_FORMAT;
		else process.env.ZDS_MCP_FORMAT = before;
	}
};

test('Format: Vorgabe knappes JSON, markdown nur Text, full Text und alle Daten', () => {
	const args = { slug: 'button', detail: 'brief' };
	assert.ok(call('zds_component', args, 'full').structuredContent);
	const standard = call('zds_component', args, '');
	assert.equal(standard.structuredContent, undefined);
	assert.equal(JSON.parse(standard.content[0].text).slug, 'button');
	const md = call('zds_component', args, 'markdown');
	assert.equal(md.structuredContent, undefined);
	assert.throws(() => JSON.parse(md.content[0].text));
	const json = call('zds_component', args, 'json');
	assert.equal(json.structuredContent, undefined);
	const data = JSON.parse(json.content[0].text);
	assert.deepEqual(data.props.variant.values, ['default', 'primary', 'zplus']);
	assert.ok(!('provenance' in data), 'keine Felder für die Doku-Website');
});

test('Format json: Markup und Leitfäden bleiben roher Text', () => {
	const r = call('zds_render', { slug: 'button' }, 'json');
	assert.match(r.content[0].text, /^<button/);
	assert.equal(leanJson('zds_docs', {}, {}), null);
});

test('Format json: Prüfung fasst Befunde je Regel zusammen und hängt die Liste an', () => {
	const html =
		'<main><section class="z-section"><p style="color:#c00">a</p><p style="color:#c00">b</p></section></main>';
	const data = JSON.parse(call('zds_check', { html }, 'json').content[0].text);
	const fixed = data.findings.find((/** @type {any} */ f) => f.rule === 'style/fixed-color');
	assert.equal(fixed.lines.length, 2);
	assert.ok(data.usage.components.some((/** @type {any} */ c) => c.slug === 'section'));
});

test('Bauplan: jede Vorlage ergibt aus ihrem Plan dasselbe Markup', async () => {
	const api = await import('../src/core/api.js');
	const norm = (/** @type {string} */ s) => s.replace(/\s+/g, ' ').replace(/> </g, '><').trim();
	for (const t of api.listTemplates()) {
		const plan = api.templatePlan(t.name);
		assert.equal(norm(api.renderPlan(plan)), norm(api.template(t.name).html), t.name);
		// Kleine Blocks (Knopfreihe) sind als Plan nicht kürzer; ganze Seiten deutlich.
		if (t.kind === 'page')
			assert.ok(
				JSON.stringify(plan).length * 3 < api.template(t.name).html.length,
				`${t.name}: Plan höchstens ein Drittel so lang`
			);
	}
});

test('Bauplan über MCP: holen, ändern, als ganze Seite bauen', () => {
	const plan = JSON.parse(
		call('zds_template', { name: 'ressort', plan: true }, '').content[0].text
	);
	// Seit 30.11.: { allowed, nodes }; die Antwort geht so, wie sie ist, an zds_render.
	assert.ok(plan.allowed.teaser);
	plan.nodes[0].children.Inhalt[0].children.Inhalt[0].values.title = 'Koalition einigt sich';
	const html = call('zds_render', { plan, document: true, title: 'Politik' }, '').content[0].text;
	assert.match(html, /^<!doctype html>/);
	assert.match(html, /Koalition einigt sich/);
	assert.match(call('zds_render', {}, '').content[0].text, /ERR_NO_INPUT/);
});

test('Astryx: Lücken mit Art und Slack-Text, Zählung, Nur-Lesen-Modus, Anzeigenamen', async () => {
	const api = await import('../src/core/api.js');
	const { setDocsOnly } = await import('../src/mcp/server.js');
	const g = api.gapEntry('Auswahlfeld', { category: 'component', page: 'Leserbrief', previous: 2 });
	assert.equal(g.categoryLabel, 'Komponente fehlt');
	assert.match(g.slack, /Bisher 3 Meldungen/);
	assert.throws(() => api.gapEntry('X', { category: 'farbe' }), /Art „farbe“/);
	const list = api.gapSummary(`${g.markdown}\n${api.gapEntry('Auswahlfeld').markdown}`);
	assert.equal(list[0].count, 2);
	setDocsOnly(true);
	try {
		const tools = /** @type {any} */ (handle({ jsonrpc: '2.0', id: 1, method: 'tools/list' }))
			.result.tools;
		assert.ok(!tools.some((/** @type {any} */ t) => t.name === 'zds_inspect'));
		// Die Vorschau heißt nur „Vorschau“: Ihr Titel steht im Kopf der Karte hinter dem Namen des Servers
		assert.ok(
			tools.every(
				(/** @type {any} */ t) =>
					t.title.startsWith('ZDS: ') || t.name === 'zds_preview' || t.name === 'zds_preview_app'
			)
		);
		const init = /** @type {any} */ (
			handle({ jsonrpc: '2.0', id: 2, method: 'initialize', params: {} })
		);
		assert.equal(init.result.serverInfo.title, 'ZEIT Designsystem');
	} finally {
		setDocsOnly(false);
	}
});

test('Astryx: Wörter aus anderen Kommandozeilen führen zum Befehl', async () => {
	const { execFileSync } = await import('node:child_process');
	let out = '';
	try {
		execFileSync('node', ['src/cli/zds.js', 'lint', '--json'], { encoding: 'utf8' });
	} catch (err) {
		out = /** @type {any} */ (err).stdout;
	}
	assert.equal(JSON.parse(out).suggestions[0].name, 'zds check');
});

test('Ja-Punkte 29.11.: Entwürfe ohne Figma, Prüfart je Regel, Nachfolger, Geschmack nach Idee, Plan = Vorauswahl', async () => {
	const api = await import('../src/core/api.js');
	const { COMPONENTS } = await import('../src/core/registry.js');
	// Entwürfe ohne Figma-Vorlage: gekennzeichnet und von check immer gemeldet.
	for (const slug of ['select', 'textarea']) {
		const def = /** @type {any} */ (COMPONENTS.get(slug)?.def);
		assert.ok(def?.proposal?.figma, `${slug}: Erinnerung an Figma`);
		const rules = api.check(`<main>${api.render(slug)}</main>`).findings.map((f) => f.rule);
		assert.ok(rules.includes('zds/proposal'), `${slug}: zds/proposal`);
	}
	assert.ok(
		api
			.check('<style>.x{color:var(--z-ds-color-data-label)}</style>')
			.findings.some((f) => f.rule === 'style/proposal-token')
	);
	// Doc Spec: Prüfart je Regel; ein Nachfolger muss es geben.
	assert.equal(api.component('button').rules[0].checkedBy, 'zds check');
	for (const { def } of COMPONENTS.values())
		if (/** @type {any} */ (def).replacedBy)
			assert.ok(
				COMPONENTS.has(/** @type {any} */ (def).replacedBy),
				`${def.slug}: Nachfolger fehlt`
			);
	// Geschmack: Datengrafik nur, wenn die Idee danach klingt.
	assert.ok(api.imagine('Wahlergebnis als Balken').taste.some((l) => l.startsWith('Datengrafik')));
	assert.ok(
		!api.imagine('Kommentar-Zähler mit Icon').taste.some((l) => l.startsWith('Datengrafik'))
	);
	// Plan und Vorauswahl einig.
	const part = /** @type {any} */ (api.build('Seite mit Themen-Links in einer Reihe')).parts[0];
	assert.match(part.top, /topic-row/);
});

test('Plugin-Prüfung 29.11.: große Seiten in eine Datei, Formularfelder mit name', async () => {
	const { mkdtempSync, readFileSync } = await import('node:fs');
	const { tmpdir } = await import('node:os');
	const { join } = await import('node:path');
	const api = await import('../src/core/api.js');
	const dir = mkdtempSync(join(tmpdir(), 'zds-file-'));
	const before = process.cwd();
	process.chdir(dir);
	try {
		const done = call('zds_template', { name: 'ressort', document: true, file: 'page.html' }, '');
		assert.match(done.content[0].text, /^Geschrieben: page\.html/);
		assert.match(readFileSync('page.html', 'utf8'), /^<!doctype html>/);
		assert.match(call('zds_check', { file: 'page.html' }, '').content[0].text, /findings/);
		assert.match(
			call('zds_render', { slug: 'button', file: '../x.html' }, '').content[0].text,
			/nur \.html-Dateien/
		);
	} finally {
		process.chdir(before);
	}
	// Ohne file: Hinweis, wenn die Antwort für manche Assistenten zu lang ist.
	const big = call('zds_template', { name: 'ressort', document: true }, '');
	assert.ok(big.content.some((/** @type {any} */ c) => /rund 50\.000/.test(c.text)));
	assert.match(api.render('input', { name: 'email' }), / name="email"/);
	assert.doesNotMatch(api.render('input'), / name=/);
	assert.match(
		api.render('checkbox', { name: 'publish', value: 'ja' }),
		/name="publish" value="ja"/
	);
});
