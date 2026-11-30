import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../src/core/api.js';
import { handleAsync } from '../src/mcp/server.js';
import { handleWithPreview } from '../src/mcp/app-server.js';
import { tolerantPlan, previewApp, UI_URI, UI_MIME } from '../src/mcp/preview.js';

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
		content.text.includes('typography.placeHierarchy()'),
		'Struktur als eigene Phase wie in der Factory'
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
