import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../src/core/api.js';
import { handleAsync } from '../src/mcp/server.js';
import { handleWithPreview } from '../src/mcp/app-server.js';
import {
	tolerantPlan,
	previewApp,
	fillPlan,
	previewMarkup,
	markFindings,
	figmaPreview,
	editData,
	UI_URI,
	UI_MIME
} from '../src/mcp/preview.js';

const rpc = (id, method, params) => handleAsync({ jsonrpc: '2.0', id, method, params });

test('Vorschau: zds_preview gehört zum normalen Server, mit UI-Verweis und Erweiterung', async () => {
	const init = await rpc(0, 'initialize', { protocolVersion: '2025-11-25' });
	assert.ok(init.result.capabilities.extensions['io.modelcontextprotocol/ui']);
	const { result } = await rpc(1, 'tools/list', {});
	const preview = result.tools.find((t) => t.name === 'zds_preview');
	assert.equal(preview._meta.ui.resourceUri, UI_URI);
	assert.equal(preview._meta['ui/resourceUri'], UI_URI, 'auch der ältere flache Schlüssel');
	assert.ok(
		!result.tools.some((t) => t.name === 'zds_preview_render'),
		'App rendert nicht mehr mit'
	);
	assert.ok(
		result.tools.some((t) => t.name === 'zds_render'),
		'bisherige Werkzeuge bleiben'
	);
	assert.equal(handleWithPreview, handleAsync, 'alter Einstieg app-server.js bleibt gleichwertig');
});

test('Vorschau: Oberfläche als mcp-app-Resource mit eingebettetem CSS', async () => {
	const list = await rpc(2, 'resources/list', {});
	assert.ok(list.result.resources.some((r) => r.uri === UI_URI && r.mimeType === UI_MIME));
	const read = await rpc(3, 'resources/read', { uri: UI_URI });
	const [content] = read.result.contents;
	assert.equal(content.mimeType, UI_MIME);
	assert.ok(!content.text.includes('/*ZDS_CSS*/'), 'Platzhalter ersetzt');
	assert.ok(content.text.includes('z-button'), 'ZDS-CSS drin');
	assert.ok(content.text.includes('data:font/woff2;base64,'), 'Schriften eingebettet');
	assert.ok(content.text.includes("'ui/initialize'"), 'spricht das App-Protokoll');
	assert.ok(
		content.text.includes('layout.defineAreas()') &&
			!content.text.includes("phase: 3 });\n\t\tov.classList.add('p-struct')"),
		'Flächen nacheinander, danach direkt der Inhalt (keine graue Zwischenansicht)'
	);
	assert.ok(content.text.includes('Schichten'), 'Schichten-Ansicht');
	assert.equal(previewApp(), content.text);
});

test('Vorschau: zds_preview baut, prüft und liefert structuredContent', async () => {
	const plan = api.templatePlan('newsletter-form');
	const { result } = await rpc(4, 'tools/call', {
		name: 'zds_preview',
		arguments: { plan, title: 'Test' }
	});
	assert.ok(!result.isError);
	assert.match(result.structuredContent.html, /class="z-/);
	assert.ok(Array.isArray(result.structuredContent.findings));
	assert.match(result.content[0].text, /zds_check/);
});

test('Vorschau: halber Bauplan wird gebaut, soweit er gültig ist', () => {
	const plan = [
		{ slug: 'section', values: { title: 'Profil' }, children: { Inhalt: [{ slug: 'inpu' }] } },
		{ slug: 'butt' }
	];
	assert.equal(tolerantPlan(plan).length, 1);
});

test('Vorschau: Zustände als Matrix, benutzte Bausteine dabei', async () => {
	const { result } = await rpc(9, 'tools/call', {
		name: 'zds_preview',
		arguments: { slug: 'button', states: true, values: { label: 'Speichern' } }
	});
	const d = result.structuredContent;
	assert.ok(d.matrix.columns.includes('Hover'));
	assert.ok(d.matrix.rows.length >= 2);
	assert.deepEqual(d.findings, [], 'mehrere Primary-Knöpfe in der Matrix sind Absicht');
	assert.equal(d.usage.components[0].slug, 'button');
	assert.match(d.html, /zds-force-hover/);
});

test('Vorschau: ohne Bauplan ein verständlicher Fehler', async () => {
	const { result } = await rpc(6, 'tools/call', { name: 'zds_preview', arguments: {} });
	assert.equal(result.isError, true);
	assert.match(result.content[0].text, /ERR_NO_INPUT/);
});

test('Vorschau: Fassungen zum Durchklicken, jede einzeln geprüft', async () => {
	const draft = (mod) =>
		`<div class="z-ticker z-ticker--${mod}" data-zds-draft="ticker" role="region" aria-label="Kurse"><p>DAX 19.842,30</p></div>`;
	const { result } = await rpc(7, 'tools/call', {
		name: 'zds_preview',
		arguments: {
			title: 'Börsenticker',
			variants: [
				{ name: 'Band', note: 'eine Zeile', html: draft('band') },
				{ name: 'Liste', slug: 'button', values: { label: 'Mehr Kurse' } }
			]
		}
	});
	assert.ok(!result.isError);
	const { variants } = result.structuredContent;
	assert.equal(variants.length, 2);
	assert.equal(variants[0].name, 'Band');
	assert.ok(
		variants[0].findings.some((f) => f.rule === 'zds/draft'),
		'Entwurf wird gemeldet'
	);
	assert.match(variants[1].html, /z-button/);
	assert.match(result.content[0].text, /2 Fassungen/);
	const ui = (await rpc(8, 'resources/read', { uri: UI_URI })).result.contents[0].text;
	assert.ok(ui.includes("'ui/message'"), 'Wahl geht als Nachricht in den Chat');
});

test('Vorschau: Vorlage mit fill statt abgeschriebenem Bauplan, gleiches Ergebnis', async () => {
	const plan = api.templatePlan('podcasts');
	const before = JSON.stringify(plan);
	// Ein Platzhalter, der mehrmals vorkommt (welcher, hängt von der Vorlage ab)
	const counts = {};
	for (const [m] of before.matchAll(/"(\[[^\]"]+\])"/g)) counts[m] = (counts[m] ?? 0) + 1;
	const [many] = Object.entries(counts).find(([k, n]) => n > 2 && k !== '"[Anzahl]"') ?? [];
	assert.ok(many, 'Vorlage mit wiederholtem Platzhalter');
	const key = JSON.parse(many);
	const filled = fillPlan(plan, { [key]: ['eins', 'zwei'], '[Anzahl]': 7, '[Titel]': 'X' });
	assert.equal(JSON.stringify(plan), before, 'Vorlage bleibt unverändert');
	const text = JSON.stringify(filled);
	assert.equal(text.match(/"eins"/g)?.length, 1, 'Liste füllt der Reihe nach');
	assert.equal(text.match(/"zwei"/g)?.length, 1);
	assert.ok(text.includes(many), 'Stellen ohne Text bleiben Platzhalter');
	assert.match(text, /"commentCount":7/, 'Zahlen bleiben Zahlen');
	const fill = { '[Titel]': 'X' };
	assert.equal(
		previewMarkup({ template: 'podcasts', fill }).html,
		previewMarkup({ plan: fillPlan(plan, fill) }).html
	);
	const r = await rpc(30, 'tools/call', {
		name: 'zds_preview',
		arguments: {
			template: 'account-settings',
			fill: { '[Hinweis zum Konto]': 'Alles an einem Ort.' }
		}
	});
	assert.ok(!r.result.isError);
	assert.match(r.result.structuredContent.html, /Alles an einem Ort\./);
	assert.match(r.result.content[0].text, /zds_inspect sind dafür nicht nötig/);
	const file = await rpc(31, 'tools/call', {
		name: 'zds_render',
		arguments: {
			template: 'account-settings',
			fill: { '[Hinweis zum Konto]': 'Alles an einem Ort.' }
		}
	});
	assert.match(
		file.result.content[0].text,
		/Alles an einem Ort\./,
		'zds_render kennt template und fill auch'
	);
});

test('Vorschau: Bearbeiten bekommt Stufen aus dem Theme-Vertrag und die Varianten der Bausteine', async () => {
	const { editData } = await import('../src/mcp/preview.js');
	const d = editData();
	assert.deepEqual(d.steps.radius, ['2', '4']);
	assert.ok(d.steps.space.includes('16'));
	assert.equal(d.colors['text-100'][0], '#252525');
	assert.equal(d.colors['text-100'][1], '#ffffff');
	const button = d.roots['z-button'];
	assert.equal(button.slug, 'button');
	assert.ok(
		button.variants[0].options.some((o) => o.key === 'primary' && o.class === 'z-button--primary')
	);
	const app = previewApp();
	assert.match(app, /const ZDS_EDIT = \{"steps"/, 'Daten sind eingebettet');
	assert.match(app, /id="editBtn"/);
	assert.match(app, /ui\/request-display-mode/);
});

test('Vorschau: Befunde hängen am Element, auf dem sie stehen (auch mehrere in einer Zeile)', () => {
	const html =
		'<section class="z-section">\n<div class="kz" style="padding:13px"><p class="kz__n" style="color:#333">42</p></div>\n</section>';
	const marked = markFindings(html, [
		{ line: 1, message: 'Section ohne Pflichtteil' },
		{ line: 2, message: 'Fester Abstand 13px bei padding.' },
		{ line: 2, message: 'Feste Farbe #333 bei color.' }
	]);
	assert.match(marked, /<section data-zds-f="0" class="z-section">/);
	assert.match(marked, /<div data-zds-f="1" class="kz"/);
	assert.match(marked, /<p data-zds-f="2" class="kz__n"/);
	assert.equal(markFindings(html, []), html);
});

test('Vorschau: zds_preview liefert markierte Befunde und Daten für Maße und Stresstest', async () => {
	const { result } = await rpc(20, 'tools/call', {
		name: 'zds_preview',
		arguments: { template: 'podcasts', title: 'Podcasts' }
	});
	const d = result.structuredContent;
	assert.ok(d.findings.length > 0);
	assert.match(d.html, /data-zds-f="/);
	assert.match(result.content[0].text, /Stresstest/);
	const e = editData();
	assert.ok(e.tokens.space.includes('16') && e.tokens.radius.includes('4'));
	assert.ok(e.tokens.colors.includes('text-100'));
	assert.ok(e.lengths.title >= 70 && e.lengths.kicker >= 40);
	const app = previewApp();
	for (const id of ['pnlTabs', 'seg', 'figBtn']) assert.ok(app.includes(`id="${id}"`), id);
	for (const m of ["openTool('check')", 'Stresstest', 'Figma-Werte', 'elementsFromPoint'])
		assert.ok(app.includes(m), m);
});

test('Vorschau: Figma-Abgleich aus der Momentaufnahme oder mit Werten aus dem Figma-MCP', () => {
	const snap = figmaPreview({ slug: 'button', values: { label: 'OK' }, figma: true });
	assert.equal(snap.source, 'snapshot');
	assert.equal(snap.targets[0].selector, '.z-button');
	assert.ok(snap.targets[0].values.height > 0);
	assert.ok(Array.isArray(snap.structure));
	const own = figmaPreview({
		figma: {
			name: 'Teaser',
			node: '1:2',
			targets: [{ selector: '.x', values: { radius: 4 } }, { nope: 1 }]
		}
	});
	assert.equal(own.source, 'mcp');
	assert.equal(own.targets.length, 1);
	assert.equal(figmaPreview({ slug: 'button' }), null);
	assert.equal(figmaPreview({ figma: true }), null);
});

test('Datengrafik: chart baut Halbkreis, Band und Rangliste aus Daten, nur mit Tokens', async () => {
	const data = [
		{ name: 'Die Linke', value: 64 },
		{ name: 'Grüne', value: 85 },
		{ name: 'SSW', value: 1 },
		{ name: 'SPD', value: 120 },
		{ name: 'CDU/CSU', value: 208 },
		{ name: 'AfD', value: 152 }
	];
	const { result } = await rpc(30, 'tools/call', {
		name: 'zds_preview',
		arguments: {
			title: 'Bundestag',
			variants: ['hemicycle', 'stacked', 'ranked'].map((type) => ({
				name: type,
				chart: { type, title: 'Sitze', unit: 'Sitze', majority: 316, data }
			}))
		}
	});
	assert.ok(!result.isError, result.content?.[0]?.text);
	const v = result.structuredContent.variants;
	assert.equal(v.length, 3);
	assert.match(v[0].html, /<svg[^>]+aria-label="Halbkreis, 630 Sitze, von links/);
	assert.match(v[0].html, /z-data-chart__line/, 'Mehrheitslinie');
	assert.ok(v[0].html.length < 20000, `Halbkreis kompakt: ${v[0].html.length}`);
	assert.match(v[1].html, /Mehrheit 316/);
	assert.match(v[2].html, /CDU\/CSU[\s\S]*AfD[\s\S]*SPD/, 'Rangliste sortiert');
	for (const x of v) {
		assert.ok(!x.findings.some((f) => f.level === 'error'), JSON.stringify(x.findings));
		assert.ok(
			!x.findings.some((f) => /fixed-(font-size|spacing|color|radius)/.test(f.rule)),
			JSON.stringify(x.findings.map((f) => f.rule + ' ' + f.message))
		);
	}
	assert.match(result.content[0].text, /Datengrafik vom Server gebaut/);
	const bad = await rpc(31, 'tools/call', {
		name: 'zds_preview',
		arguments: { chart: { type: 'pie', data } }
	});
	assert.ok(bad.result.isError || /pie/.test(JSON.stringify(bad)));
});

test('Fassungen: gemeinsames CSS nur einmal geschrieben', async () => {
	const { result } = await rpc(32, 'tools/call', {
		name: 'zds_preview',
		arguments: {
			css: '.z-x{color:var(--z-ds-color-text-100)}',
			variants: [
				{ name: 'A', html: '<div class="z-x" data-zds-draft="x">A</div>' },
				{ name: 'B', html: '<div class="z-x" data-zds-draft="x">B</div>' }
			]
		}
	});
	for (const v of result.structuredContent.variants) assert.match(v.html, /<style>\.z-x\{/);
});

test('imagine: kurz ohne ausführlichen Geschmack, bei Datengrafik der Hinweis auf chart', () => {
	const full = api.imagine('Sitzverteilung im Bundestag als Halbkreis');
	const brief = api.imagine('Sitzverteilung im Bundestag als Halbkreis', { brief: true });
	assert.match(full.chart, /zds_preview mit chart/);
	assert.ok(brief.taste.length < full.taste.length / 2);
	assert.ok(brief.taste.some((l) => l.startsWith('Kernsatz')));
	assert.ok(!api.imagine('Kommentar-Zähler mit Icon').chart);
});

test('Datengrafik: Vorlage mit echten Zahlen, Typ und Hervorhebung überschreibbar', async () => {
	const { result } = await rpc(40, 'tools/call', {
		name: 'zds_preview',
		arguments: { chart: { preset: 'bundestag-21', type: 'stacked', highlight: ['SPD'] } }
	});
	assert.ok(!result.isError);
	const { html } = result.structuredContent;
	assert.match(html, /Sitzverteilung im 21\. Bundestag/);
	assert.match(html, /Mehrheit 316/);
	assert.match(html, /Bundeswahlleiterin/);
	assert.match(html, /z-data-chart__part--marker/);
	const bad = await rpc(41, 'tools/call', {
		name: 'zds_preview',
		arguments: { chart: { preset: 'landtag-x' } }
	});
	assert.match(JSON.stringify(bad), /bundestag-21/);
});
