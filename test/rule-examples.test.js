import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { RULE_EXAMPLES } from '../src/core/rule-examples.js';

const rulesOf = (/** @type {string} */ code, /** @type {'html'|'css'} */ type) =>
	new Set(api.check(code, { type }).findings.map((f) => f.rule));

// Wie BELLAs BAD/GOOD-Paare, aber geprüft: ein Beispiel, das die Regel nicht mehr trifft, fällt auf.
for (const ex of RULE_EXAMPLES) {
	test(`Beispiel ${ex.rule}: BAD löst die Regel aus, GOOD nicht`, () => {
		assert.ok(rulesOf(ex.bad, ex.type).has(ex.rule), `BAD trifft ${ex.rule} nicht: ${ex.bad}`);
		assert.ok(!rulesOf(ex.good, ex.type).has(ex.rule), `GOOD trifft ${ex.rule}: ${ex.good}`);
	});
}

test('Beispiele: jede Regel höchstens einmal, mit Begründung', () => {
	const ids = RULE_EXAMPLES.map((e) => e.rule);
	assert.equal(new Set(ids).size, ids.length);
	for (const e of RULE_EXAMPLES) assert.ok(e.note.length > 10, e.rule);
});

test('Beispiele stehen im Manifest', () => {
	assert.equal(api.manifest().ruleExamples.length, RULE_EXAMPLES.length);
});
