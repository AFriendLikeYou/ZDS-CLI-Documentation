// Vorlage für neue Komponenten: Was `zds new` anlegt, muss sofort gültig sein.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { newComponent } from '../src/core/api.js';
import { checkMarkup } from '../src/core/check.js';
import { examples } from '../src/core/instantiate.js';
import { scaffold, titleFromSlug } from '../src/core/scaffold.js';

test('Vorlage: drei Dateien; jedes abgeleitete Beispiel besteht den eigenen Check', async () => {
	const files = scaffold({ slug: 'fact-box', name: 'Fact Box' });
	assert.deepEqual(Object.keys(files), ['fact-box.def.js', 'fact-box.css', 'fact-box.md']);
	// Die Definition importiert nur Typen per JSDoc — sie läuft auch außerhalb des Pakets.
	const dir = mkdtempSync(join(tmpdir(), 'zds-scaffold-'));
	try {
		writeFileSync(join(dir, 'def.js'), files['fact-box.def.js']);
		const def = (await import(pathToFileURL(join(dir, 'def.js')).href)).default;
		assert.equal(def.slug, 'fact-box');
		assert.equal(def.name, 'Fact Box');
		assert.ok(files['fact-box.css'].includes('.z-fact-box--emphasized'));
		for (const ex of examples(def)) {
			const { findings } = checkMarkup(ex.html, [def]);
			assert.equal(findings.length, 0, `${ex.title}: ${JSON.stringify(findings)}`);
		}
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('Name: aus dem Slug abgeleitet; ungültige und vorhandene Namen werden abgelehnt', () => {
	assert.equal(titleFromSlug('fact-box'), 'Fact Box');
	assert.throws(() => newComponent('Fact Box'), { code: 'ERR_INVALID_SLUG' });
	assert.throws(() => newComponent('button'), { code: 'ERR_COMPONENT_EXISTS' });
	assert.equal(newComponent('neu-1').dir, 'src/components/neu-1');
});
