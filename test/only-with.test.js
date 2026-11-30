// @ts-check
// Bedingte Eigenschaften (Feld onlyWith): Wer in der Vorgabe nichts am Markup ändert, braucht eine
// maschinenlesbare Bedingung, und die Bedingung stimmt (erfüllt → wirkt, nicht erfüllt → wirkt nicht).
// Gutachten Bausteine 30.11.2026, Punkt 1: 34 Eigenschaften verschwanden still, onlyWith hatten 3.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { conditionsOf, instantiate, onlyWithMet } from '../src/core/instantiate.js';
import { COMPONENTS } from '../src/core/registry.js';

/** Probewerte, wo ein beliebiger Text nichts bewirken kann (ein Wert muss in der Liste stehen). */
const PROBE = /** @type {Record<string, string>} */ ({
	'filter-chips.selected': 'audio',
	'date-picker.year': '1990',
	'button-group.selected': '2'
});

/**
 * Andere Werte einer Eigenschaft, die sich im Markup zeigen könnten.
 * @param {string} slug @param {string} key @param {any} p
 */
function probes(slug, key, p) {
	if (p.type === 'boolean') return [!p.default];
	if (p.type === 'enum') return Object.keys(p.options).filter((o) => o !== p.default);
	if (PROBE[`${slug}.${key}`]) return [PROBE[`${slug}.${key}`]];
	if (p.format === 'number') return ['7'];
	return [/src|href|url/i.test(key) ? 'https://example.org/qx7.jpg' : 'Qx7Probe'];
}

/** Ändert die Eigenschaft bei diesen Grundwerten das Markup? */
function changes(/** @type {any} */ def, /** @type {string} */ key, base = {}) {
	const before = instantiate(def, base);
	return probes(def.slug, key, def.props[key]).some(
		(v) => instantiate(def, { ...base, [key]: v }) !== before
	);
}

test('onlyWith: jede Eigenschaft, die in der Vorgabe nichts bewirkt, nennt ihre Bedingung', () => {
	const silent = [];
	for (const { def } of COMPONENTS.values())
		for (const key of Object.keys(def.props))
			if (!changes(def, key) && !def.props[key].onlyWith) silent.push(`${def.slug}.${key}`);
	assert.deepEqual(silent, [], `still ohne onlyWith: ${silent.join(', ')}`);
});

test('onlyWith: Bedingung nennt vorhandene Eigenschaften und Werte und stimmt mit dem Markup', () => {
	let count = 0;
	for (const { def } of COMPONENTS.values())
		for (const [key, p] of Object.entries(def.props)) {
			const alternatives = conditionsOf(p);
			if (!alternatives) continue;
			count++;
			for (const alt of alternatives) {
				/** @type {Record<string, string|boolean>} */
				const values = {};
				for (const [name, allowed] of Object.entries(alt)) {
					const q = /** @type {any} */ (def.props[name]);
					assert.ok(q, `${def.slug}.${key}: onlyWith nennt unbekannte Eigenschaft ${name}`);
					assert.notEqual(name, key, `${def.slug}.${key}: Bedingung auf sich selbst`);
					if (q.type === 'enum')
						for (const v of allowed)
							assert.ok(v in q.options, `${def.slug}.${key}: ${name} kennt „${v}“ nicht`);
					if (q.type === 'boolean')
						assert.ok(
							allowed.every((v) => typeof v === 'boolean'),
							`${def.slug}.${key}`
						);
					values[name] =
						q.type === 'text' ? probes(def.slug, name, q)[0] : /** @type {any} */ (allowed[0]);
				}
				assert.ok(onlyWithMet(def, key, values), `${def.slug}.${key}`);
				assert.ok(
					changes(def, key, values),
					`${def.slug}.${key} wirkt auch mit ${JSON.stringify(values)} nicht`
				);
			}
			// Nicht erfüllt in der Vorgabe: Dann darf sie dort auch nichts zeigen (sonst wäre die Warnung falsch).
			if (!onlyWithMet(def, key))
				assert.ok(!changes(def, key), `${def.slug}.${key} wirkt ohne Bedingung`);
		}
	assert.ok(count >= 40, `nur ${count} Eigenschaften mit onlyWith`);
});

test('onlyWith: render warnt, statt einen Wert still zu verschlucken', () => {
	const [w] = api.renderWarnings('teaser', { rank: '3', source: 'dpa', layout: 'news' });
	assert.equal(w.key, 'rank');
	assert.equal(w.condition, 'layout=ranked');
	assert.match(w.message, /teaser\.rank="3" erscheint nicht: wirkt nur mit layout=ranked/);
	assert.equal(api.renderWarnings('teaser', { rank: '3', layout: 'ranked' }).length, 0);
	assert.equal(
		api.renderWarnings('page-header', { introText: 'Ein Satz' })[0].condition,
		'withIntro=true'
	);
	assert.equal(
		api.renderWarnings('teaser', { frequency: 'Jeden Montag' })[0].condition,
		'layout=cell und subject=podcastSeries'
	);
	// Kein Abbruch: render liefert trotzdem Markup.
	assert.match(api.render('teaser', { rank: '3' }), /z-teaser/);
	// Im Bauplan auch in Kindern.
	const plan = [
		{
			slug: 'section',
			values: { href: '/x' },
			children: [{ slug: 'teaser', values: { source: 'dpa' } }]
		}
	];
	assert.deepEqual(
		api.planWarnings(plan).map((x) => `${x.slug}.${x.key}`),
		['section.href', 'teaser.source']
	);
	assert.deepEqual(
		api
			.renderWarnings('section', {}, [{ slug: 'teaser', values: { rank: '1' } }])
			.map((x) => x.key),
		['rank']
	);
});

test('onlyWith: „Noch Vorgabetext“ nennt nur, was im Markup steht', () => {
	const kept = api.keptDefaults('teaser').map((k) => k.key);
	for (const key of ['frequency', 'videoDuration', 'readAloudDuration', 'audioDuration', 'rank'])
		assert.ok(!kept.includes(key), key);
	assert.ok(kept.includes('title'));
	assert.ok(api.keptDefaults('teaser', { layout: 'ranked' }).some((k) => k.key === 'rank'));
});
