// Antwortkarte (zds_preview mit ask) und Figma-Bild für den Vorher-nachher-Vergleich
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerFor, answerMarkup, answerText } from '../src/mcp/answer.js';
import { PREVIEW_TOOLS, figmaPreview } from '../src/mcp/preview.js';

test('Antwortkarte: runder Button gibt es nur als Teil, mit nächstem Baustein und Figma-Link', () => {
	const a = answerFor('Haben wir einen kleinen runden Button?');
	assert.equal(a.verdict, 'teilweise');
	assert.ok(a.items.some((i) => i.kind === 'part' && i.slug === 'carousel'));
	assert.ok(
		a.items.some(
			(i) => i.role === 'nearest' && i.slug === 'button' && i.figma.includes('figma.com')
		)
	);
	const html = answerMarkup(a);
	assert.match(html, /data-zds-hl/);
	assert.match(html, /data-zds-open="https:\/\/www\.figma\.com/);
	assert.match(html, /Lücke melden/);
	// Für Agenten ohne Oberfläche: eine Tabelle, ohne Klassennamen
	const text = answerText(a);
	assert.match(text, /\| Baustein \| Wofür \| Stand \| Figma \|/);
	assert.doesNotMatch(text, /z-carousel__/);
});

test('Antwortkarte: Frageform wird weggelassen, Toast eindeutig, Tabs nein', () => {
	assert.equal(answerFor('Gibt es so etwas wie einen Toast?').verdict, 'ja');
	const tabs = answerFor('Haben wir Tabs?');
	assert.equal(tabs.verdict, 'nein');
	assert.match(answerMarkup(tabs), /Lücke melden/);
});

test('zds_preview ask: Antwortkarte ohne Befunde, mit Kennzeichen für die Oberfläche', () => {
	const r = PREVIEW_TOOLS[0].run({ ask: 'Gibt es so etwas wie einen Toast?' });
	assert.equal(r.data.answer.verdict, 'ja');
	assert.deepEqual(r.data.findings, []);
	assert.match(r.data.html, /class="zds-ans"/);
});

test('Figma-Vergleich: Momentaufnahme liefert ein nachgestelltes Bild mit Maßen', () => {
	const f = figmaPreview({ slug: 'button', figma: true, values: { label: 'Speichern' } });
	const pic = f?.targets[0]?.picture;
	assert.ok(pic && pic.w > 0 && pic.h > 0);
	assert.ok(pic.kind === 'png' || pic.draw.text === 'Speichern');
	// Bild aus dem Figma-MCP: nur data:-Bilder
	const mcp = figmaPreview({
		figma: {
			name: 'X',
			targets: [
				{ selector: '.a', image: 'data:image/png;base64,AAAA' },
				{ selector: '.b', image: 'https://example.org/x.png' }
			]
		}
	});
	assert.equal(mcp?.targets[0].picture.kind, 'mcp');
	assert.equal(mcp?.targets[1].picture, undefined);
});

test('Einzelne Komponente steht mittig, nicht als Streifen', () => {
	const r = PREVIEW_TOOLS[0].run({ slug: 'button', values: { label: 'OK' } });
	assert.equal(r.data.single, true);
	assert.match(r.data.html, /class="zds-solo"/);
});
