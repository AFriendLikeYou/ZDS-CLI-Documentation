// Zahl-Eigenschaften nehmen Zahlen oder genau einen eckigen Platzhalter an, sonst nichts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../src/core/api.js';

const html = (/** @type {Record<string, string>} */ values) => {
	const out = api.render('teaser', { layout: 'list', ...values });
	return typeof out === 'string' ? out : out.html;
};

test('format number: Zahl und eckiger Platzhalter gehen durch, anderes nicht', () => {
	assert.match(html({ commentCount: '12' }), /title="12 Kommentare"/);
	assert.match(html({ commentCount: '[Anzahl]' }), /title="\[Anzahl\] Kommentare"/);
	for (const bad of ['zwölf', '[Anzahl] Kommentare', '[]', '[a][b]', '[<b>]x'])
		assert.throws(() => html({ commentCount: bad }), { code: 'ERR_INVALID_VALUE' }, bad);
});

test('format number: Platzhalter wird escaped', () => {
	assert.match(html({ commentCount: '[<b>]' }), /\[&lt;b&gt;\]/);
});
