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
	const files = scaffold({ slug: 'hinweis-box', name: 'Hinweis-Box' });
	assert.deepEqual(Object.keys(files), ['hinweis-box.def.js', 'hinweis-box.css', 'hinweis-box.md']);
	// Die Definition importiert nur Typen per JSDoc — sie läuft auch außerhalb des Pakets.
	const dir = mkdtempSync(join(tmpdir(), 'zds-scaffold-'));
	try {
		writeFileSync(join(dir, 'def.js'), files['hinweis-box.def.js']);
		const def = (await import(pathToFileURL(join(dir, 'def.js')).href)).default;
		assert.equal(def.slug, 'hinweis-box');
		assert.equal(def.name, 'Hinweis-Box');
		assert.ok(files['hinweis-box.css'].includes('.z-hinweis-box--emphasized'));
		for (const ex of examples(def)) {
			const { findings } = checkMarkup(ex.html, [def]);
			assert.equal(findings.length, 0, `${ex.title}: ${JSON.stringify(findings)}`);
		}
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('Name: aus dem Slug abgeleitet; ungültige und vorhandene Namen werden abgelehnt', () => {
	assert.equal(titleFromSlug('hinweis-box'), 'Hinweis Box');
	assert.throws(() => newComponent('Hinweis Box'), { code: 'ERR_INVALID_SLUG' });
	assert.throws(() => newComponent('button'), { code: 'ERR_COMPONENT_EXISTS' });
	assert.equal(newComponent('neu-1').dir, 'src/components/neu-1');
});
