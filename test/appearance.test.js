import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../src/core/api.js';
import { lookFor, withoutLooks } from '../src/core/appearance.js';

test('Aussehen: „kleiner runder Button“ findet Button-Kandidaten, die runde Form und Figma-Links', () => {
	assert.equal(withoutLooks('kleiner runder Button'), 'Button');
	const s = api.suggest('kleiner runder Button');
	assert.equal(s.candidates[0].slug, 'button', 'nicht Radio, nur weil es „rund“ heißt');
	assert.match(s.candidates[0].figma, /^https:\/\/www\.figma\.com\/.+node-id=/);
	assert.ok(
		s.appearance.hits.some((h) => h.part === 'z-carousel__direction-button' && h.clickable)
	);
	assert.ok(
		s.appearance.hits.some((h) => h.slug === 'tag' && h.values?.type === 'icon' && !h.clickable)
	);
	assert.match(s.appearance.note, /gibt es nicht/);
	assert.ok(s.appearance.nearest.every((n) => n.figma));
});

test('Aussehen: ohne Formwort kein appearance, Zweck bleibt wie er war', () => {
	assert.equal(lookFor('Meldung nach dem Speichern'), null);
	assert.equal(api.suggest('Meldung nach dem Speichern').appearance, undefined);
	assert.ok(api.search('button').find((r) => r.name === 'button').figma);
});
