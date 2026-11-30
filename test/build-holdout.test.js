// build gegen den zurückgehaltenen Satz evals/build-holdout.json: 30 Ideen aus dem Gutachten vom
// 30.11.2026 (Englisch, Tippfehler, Formulare, Änderungen, Seiten ohne Vorlage), je mit dem
// erwarteten Startpunkt.
//
// An diesen Fällen wird NICHT nachgeschärft: keine Schlüsselwörter, Gewichte oder Sonderfälle
// für einzelne Ideen. Der Satz misst, ob allgemeine Regeln auf fremde Ideen übertragen. Geprüft
// wird nur eine Mindestquote; fällt sie, ist eine Regel schlechter geworden, nicht ein Fall
// nachzutragen. Zum Schärfen dient evals/build-cases.json (test/build.test.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

/** @typedef {{ idea: string, start: string, startAnyOf?: string[], note?: string }} HoldoutCase */
/** @type {HoldoutCase[]} */
const CASES = JSON.parse(
	readFileSync(new URL('../evals/build-holdout.json', import.meta.url), 'utf8')
);

// Stand 30.11.2026: vorher 21 von 30 (70 %), nach V1 „Plan ehrlicher“ 26 von 30 (87 %).
const START_MIN = 0.8;

test('build-holdout: mindestens 30 Ideen, keine doppelt in build-cases', () => {
	assert.ok(CASES.length >= 30);
	const own = new Set(
		JSON.parse(readFileSync(new URL('../evals/build-cases.json', import.meta.url), 'utf8')).map(
			(/** @type {{ idea: string }} */ c) => c.idea
		)
	);
	for (const c of CASES) assert.ok(!own.has(c.idea), `steht auch in build-cases: ${c.idea}`);
});

test('build-holdout: Startpunkt trifft mindestens die Mindestquote', (t) => {
	let hits = 0;
	for (const c of CASES) {
		const kit = /** @type {any} */ (api.build(c.idea));
		if ((c.startAnyOf ?? [c.start]).includes(kit.start.name)) hits++;
		else t.diagnostic(`„${c.idea}“: ${kit.start.name} statt ${c.start}`);
	}
	t.diagnostic(`Start ${hits} von ${CASES.length}`);
	assert.ok(hits / CASES.length >= START_MIN, `Start ${hits}/${CASES.length} unter ${START_MIN}`);
});
