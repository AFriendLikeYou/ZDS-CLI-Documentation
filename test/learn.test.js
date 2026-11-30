import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { backlog, learn, parseGaps, parseReport, slugOf, toMarkdown } from '../evals/learn.mjs';

// Zwei erfundene Berichte: gleicher Befund in anderem Wortlaut, einmal im Abschnitt, einmal in der Tabelle.
const REPORT_A = `# Bericht: Leserbrief (page.html)

| Element | Komponente / Lücke | Begründung |
|---|---|---|
| Kopf | header | Vorgabe |
| Nachricht | Lücke | Textarea ist nur ein Entwurf, kein freigegebener Baustein |

## Geprüft
- zds_check: keine Funde.

## Ungeprüft
- Aufklappen des Accordion nicht mit der Tastatur ausprobiert.

## Lücken
- Keine Komponente fehlt.
- Ein Feld für das Jahr gibt es nicht.
`;
const REPORT_B = `# Leserbrief schreiben: Bericht

## Lücken
- Das mehrzeilige Feld (textarea) ist als Entwurf markiert.

**Gehakt:**
- Die Einträge der Topicbox lassen sich nicht über Eigenschaften setzen, ich habe sie von Hand ersetzt.
`;

test('slugOf: zuerst genannter Baustein, längster Name, page.html zählt nicht', () => {
	assert.equal(slugOf('Der Text Button fehlt in page.html'), 'text-button');
	assert.equal(slugOf('In page.html fehlt etwas'), '');
	assert.equal(slugOf('Die Topicbox steht neben dem Teaser'), 'topicbox');
});

test('parseReport: liest Lücken, Ungeprüft, Behelfe und Tabellenzeilen, überspringt „Keine …“', () => {
	const a = parseReport(REPORT_A, 'laeufe/leserbrief-1');
	assert.deepEqual(
		a.map((f) => [f.source, f.slug, f.category]),
		[
			['gap', 'textarea', 'component'],
			['unchecked', 'accordion', 'accessibility'],
			['gap', '', 'component']
		]
	);
	assert.equal(a[0].task, 'leserbrief');
	const b = parseReport(REPORT_B, 'laeufe/leserbrief-2');
	assert.deepEqual(
		b.map((f) => [f.source, f.slug, f.category]),
		[
			['gap', 'textarea', 'component'],
			['workaround', 'topicbox', 'variant']
		]
	);
});

test('backlog: bündelt über Baustein und Art, zählt Läufe je Aufgabe', () => {
	const findings = [
		...parseReport(REPORT_A, 'laeufe/leserbrief-1'),
		...parseReport(REPORT_B, 'laeufe/leserbrief-2')
	];
	const list = backlog(findings, { leserbrief: 2 });
	assert.equal(list[0].slug, 'textarea');
	assert.equal(list[0].runs, 2);
	assert.deepEqual(list[0].tasks, [{ task: 'leserbrief', runs: 2, of: 2 }]);
	assert.equal(list[0].proposal, true, 'textarea ist ein Entwurf');
	assert.equal(list[0].evidence.length, 2);
	const md = toMarkdown(list, { runs: 2 });
	assert.match(md, /## textarea \/ Komponente fehlt \(Entwurf\)/);
	assert.match(md, /Läufe: 2 \(2 von 2 leserbrief\)/);
});

test('parseGaps: übernimmt die Art aus zds gap', () => {
	const gaps = parseGaps(
		'# Lücken\n\n## Balkengrafik\n\n- Datum: 2026-11-30\n- Art: Komponente fehlt\n- Seite: wahl-1\n- Wo und wofür: Wahlergebnis\n\n## Teaser ohne Bild\n\n- Art: Variante fehlt\n'
	);
	assert.deepEqual(
		gaps.map((g) => [g.slug, g.category, g.task]),
		[
			['', 'component', 'wahl'],
			['teaser', 'variant', 'zds gap']
		]
	);
});

test('learn: liest Ordner mit report.md, auch verschachtelt', () => {
	const dir = mkdtempSync(join(tmpdir(), 'zds-learn-'));
	for (const [name, text] of [
		['leserbrief-1', REPORT_A],
		['runde/leserbrief-2', REPORT_B]
	]) {
		mkdirSync(join(dir, name), { recursive: true });
		writeFileSync(join(dir, name, 'report.md'), text);
	}
	const result = learn([dir]);
	assert.equal(result.runs, 2);
	assert.equal(result.backlog[0].slug, 'textarea');
	assert.deepEqual(result.backlog[0].tasks, [{ task: 'leserbrief', runs: 2, of: 2 }]);
});
