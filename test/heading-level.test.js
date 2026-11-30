// @ts-check
// Überschriftenebene (Gutachten Bausteine, R2): Jeder Baustein mit Überschrift hat headingLevel mit
// denselben Werten; die Ebene ändert nur das Element, nie das Aussehen (CSS über Klassen).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COMPONENTS } from '../src/core/registry.js';
import { examples, instantiate } from '../src/core/instantiate.js';
import { HEADING_LEVELS } from '../src/components/heading-level.js';

/** Bausteine, deren Überschrift die h1 der Seite ist (Seitenköpfe): Ebene bleibt fest. */
const PAGE_HEADS = new Set(
	[...COMPONENTS.values()]
		.filter(({ def }) => /<h1\b/.test(instantiate(def)))
		.map(({ def }) => def.slug)
);

/** Überschriften gleich machen, damit nur noch der Rest verglichen wird. @param {string} html */
const flatten = (html) => html.replace(/<(\/?)h[1-6]\b/g, '<$1hX');

test('Jeder Baustein mit h2–h6 hat headingLevel (außer Seitenköpfen mit h1)', () => {
	const missing = [...COMPONENTS.values()]
		.filter(({ def }) => !PAGE_HEADS.has(def.slug) && !('headingLevel' in def.props))
		.filter(({ def }) => examples(def).some((ex) => /<h[2-6]\b/.test(ex.html)))
		.map(({ def }) => def.slug);
	assert.deepEqual(missing, []);
});

test('headingLevel: Auswahl mit Werten h2, h3, h4 (Seitenköpfe h1, h2), Etikett H2 …', () => {
	for (const { def } of COMPONENTS.values()) {
		const p = def.props.headingLevel;
		if (!p) continue;
		assert.equal(p.type, 'enum', def.slug);
		if (p.type !== 'enum') continue;
		const values = Object.keys(p.options);
		if (PAGE_HEADS.has(def.slug)) assert.ok(values.includes('h1'), def.slug);
		else
			assert.ok(
				values.every((v) => /** @type {readonly string[]} */ (HEADING_LEVELS).includes(v)) &&
					values.includes('h2') &&
					values.includes('h3'),
				`${def.slug}: ${values.join(', ')}`
			);
		for (const [v, o] of Object.entries(p.options)) assert.equal(o.label, v.toUpperCase());
	}
});

test('headingLevel ändert nur das Element der Überschrift, die Vorgabe nichts', () => {
	for (const { def } of COMPONENTS.values()) {
		const p = def.props.headingLevel;
		if (!p || p.type !== 'enum') continue;
		const base = instantiate(def);
		assert.equal(instantiate(def, { headingLevel: p.default }), base, def.slug);
		for (const v of Object.keys(p.options)) {
			const html = instantiate(def, { headingLevel: v });
			assert.equal(flatten(html), flatten(base), `${def.slug} mit ${v}`);
			assert.ok(new RegExp(`<${v}\\b`).test(html), `${def.slug}: keine <${v}>`);
			assert.doesNotMatch(html, /\{\w+\}/, `${def.slug} mit ${v}: Platzhalter übrig`);
		}
	}
});

test('CSS der Bausteine hängt nicht an h1–h6 (außer am Fließtext des Artikels)', () => {
	const bare = /(^|[\s,>+~(])h[1-6](?=[\s,.:>[{)]|$)/m;
	const hits = [...COMPONENTS.values()]
		.filter(({ def }) => def.slug !== 'article')
		.flatMap(({ def, css }) =>
			css
				.replace(/\/\*[\s\S]*?\*\//g, '')
				.split('}')
				.map((rule) => rule.split('{')[0])
				.filter((selector) => bare.test(selector))
				.map((selector) => `${def.slug}: ${selector.trim()}`)
		);
	assert.deepEqual(hits, []);
});
