import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { COMPONENTS } from '../src/core/registry.js';

// Doku-Prüfung nach der Design System Doc Spec (designsystemdocspec.org, Prüfregeln für Leser):
// Verweise zeigen auf etwas, das es gibt. Sonst landen Agenten und Menschen im Leeren.
test('Doku: related und Links zeigen auf vorhandene Komponenten', () => {
	const slugs = new Set(COMPONENTS.keys());
	const dead = [];
	for (const [slug, { def, md }] of COMPONENTS) {
		for (const r of def.related ?? []) if (!slugs.has(r)) dead.push(`${slug}: related ${r}`);
		for (const [, target] of (md ?? '').matchAll(/\]\((?:\.\.\/components\/)?([a-z][a-z0-9-]*)\)/g))
			if (!slugs.has(target)) dead.push(`${slug}.md: Link ${target}`);
	}
	const docs = new URL('../src/docs/', import.meta.url);
	for (const file of readdirSync(docs)) {
		const text = readFileSync(new URL(file, docs), 'utf8');
		for (const [, target] of text.matchAll(/\]\(\.\.\/components\/([a-z0-9-]+)\)/g))
			if (!slugs.has(target)) dead.push(`${file}: Link ${target}`);
	}
	assert.deepEqual(dead, []);
});

test('Doku: keine Komponente verweist auf sich selbst', () => {
	const self = [...COMPONENTS].filter(([slug, { def }]) => (def.related ?? []).includes(slug));
	assert.deepEqual(
		self.map(([slug]) => slug),
		[]
	);
});
