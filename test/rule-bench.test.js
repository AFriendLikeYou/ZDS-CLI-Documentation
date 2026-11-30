import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from 'node-html-parser';
import * as api from '../src/core/api.js';
import { requiredParts } from '../src/core/check.js';
import { COMPONENTS } from '../src/core/registry.js';

// Prüfstand für die Prüfung (nach Brad Frost, ds-ai-rails: Ein gültiger Fall muss bestehen, ein
// kaputter muss durchfallen). Für jede Regel „Pflichtteil fehlt“: das fertige Markup nehmen, einen
// Pflichtteil entfernen, die Regel muss anschlagen. Ohne diesen Test wüsste niemand, ob die 50
// erzeugten Regeln überhaupt etwas finden.
test('Prüfstand: jede Regel „Pflichtteil fehlt“ schlägt an, wenn ein Pflichtteil fehlt', () => {
	let checked = 0;
	const silent = [];
	for (const { def } of COMPONENTS.values()) {
		if (def.status === 'test') continue;
		const parts = requiredParts(def);
		if (!parts.length) continue;
		const html = api.render(def.slug);
		for (const part of parts) {
			const root = parse(html, { comment: true });
			const nodes = root.querySelectorAll(`.${part}`);
			if (!nodes.length) continue;
			for (const n of nodes) n.remove();
			checked++;
			const hit = api
				.check(root.toString())
				.findings.some((f) => f.rule === `${def.slug}/missing-part`);
			if (!hit) silent.push(`${def.slug}: .${part}`);
		}
	}
	assert.ok(checked > 50, `nur ${checked} Fälle`);
	assert.deepEqual(silent, [], 'Regel schweigt, obwohl der Teil fehlt');
});
