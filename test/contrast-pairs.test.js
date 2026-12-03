import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tokens } from '../src/core/tokens.js';
import { CONTRAST_PAIRS, KNOWN_SHORTFALLS, contrastRatio } from '../src/core/contrast-pairs.js';

const byName = new Map(tokens().map((t) => [t.name.replace('--z-ds-color-', ''), t]));
const value = (/** @type {string} */ name, /** @type {'light'|'dark'} */ mode) => {
	const t = byName.get(name);
	assert.ok(t, `Token ${name} gibt es nicht mehr: Paar anpassen`);
	return mode === 'dark' ? (t.dark ?? t.light) : t.light;
};

test('Kontrast: Rollen-Paare erreichen WCAG, hell und dunkel', () => {
	const fails = [];
	const stale = [];
	for (const mode of /** @type {const} */ (['light', 'dark']))
		for (const p of CONTRAST_PAIRS) {
			const ratio = contrastRatio(value(p.fg, mode), value(p.bg, mode));
			const key = `${mode} ${p.fg}/${p.bg}`;
			const known = key in KNOWN_SHORTFALLS;
			if (ratio < p.min && !known) fails.push(`${key}: ${ratio.toFixed(2)} < ${p.min} (${p.use})`);
			if (ratio >= p.min && known)
				stale.push(`${key}: jetzt ${ratio.toFixed(2)}, aus KNOWN_SHORTFALLS löschen`);
		}
	assert.deepEqual(fails, []);
	assert.deepEqual(stale, []);
});

test('Kontrast: jede bekannte Unterschreitung gehört zu einem Paar', () => {
	const keys = new Set(
		['light', 'dark'].flatMap((m) => CONTRAST_PAIRS.map((p) => `${m} ${p.fg}/${p.bg}`))
	);
	assert.deepEqual(
		Object.keys(KNOWN_SHORTFALLS).filter((k) => !keys.has(k)),
		[]
	);
});

test('Kontrast: Rechnung stimmt (Schwarz auf Weiß 21:1)', () => {
	assert.equal(contrastRatio('#000000', '#ffffff').toFixed(0), '21');
});
