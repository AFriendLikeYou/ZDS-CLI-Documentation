// Ebenen nach Atomic Design (Entscheidung 29.11.2026): Jede Komponente nennt ihre Ebene, die Doku
// gliedert danach. Die Regel der Atome wird am Markup geprüft, damit die Einordnung nicht veraltet.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COMPONENTS } from '../src/core/registry.js';
import * as api from '../src/core/api.js';

const LEVELS = ['atom', 'molecule', 'organism', 'layout', 'tool'];
const ROOTS = new Map([...COMPONENTS.values()].map(({ def }) => [def.root, def.slug]));

/** Andere Komponenten im Markup. Elemente mit der eigenen Wurzel-Klasse zählen nicht: z-button an
 * follow-button ist dasselbe Element, keine Verschachtelung. */
function nested(def, html) {
	const found = new Set();
	for (const m of html.matchAll(/class="([^"]*)"/g)) {
		const classes = m[1].split(/\s+/);
		if (classes.includes(def.root)) continue;
		for (const c of classes) {
			const slug = ROOTS.get(c);
			if (slug && slug !== def.slug) found.add(slug);
		}
	}
	return found;
}

/** Markup mit Vorgabewerten und mit jeder Auswahl jeder Eigenschaft. */
function variants(def) {
	const html = (/** @type {Record<string, unknown>} */ values) => {
		const r = api.render(def.slug, values);
		return typeof r === 'string' ? r : r.html;
	};
	const out = [html({})];
	for (const [name, p] of Object.entries(def.props))
		if (p.type === 'enum')
			for (const value of Object.keys(p.options)) out.push(html({ [name]: value }));
		else if (p.type === 'boolean') out.push(html({ [name]: true }));
	return out;
}

test('Jede Komponente hat eine gültige Ebene', () => {
	for (const { def } of COMPONENTS.values())
		assert.ok(LEVELS.includes(def.level), `${def.slug}: level „${def.level}“`);
});

test('Atome enthalten keine andere Komponente außer icon', () => {
	for (const { def } of COMPONENTS.values()) {
		if (def.level !== 'atom') continue;
		for (const html of variants(def)) {
			const other = [...nested(def, html)].filter((s) => s !== 'icon');
			assert.deepEqual(
				other,
				[],
				`${def.slug} ist als Atom eingeordnet, enthält aber ${other.join(', ')}`
			);
		}
	}
});

test('Ebene steht in der Liste und in den Komponentendaten', () => {
	const list = api.listComponents();
	assert.ok(list.every((c) => LEVELS.includes(c.level)));
	assert.equal(api.component('button', { detail: 'brief' }).level, 'atom');
});

test('Eingebettete Atome nennen nur Klassen, die es in der Komponente gibt', async () => {
	const { EMBEDDED_ATOMS } = await import('../src/core/levels.js');
	for (const atom of EMBEDDED_ATOMS)
		for (const { slug, class: cls } of atom.classes) {
			const def = COMPONENTS.get(slug)?.def;
			assert.ok(def, `${atom.id}: Komponente ${slug} fehlt`);
			assert.ok(
				def.root === cls || (def.extraClasses ?? []).includes(cls),
				`${atom.id}: ${slug} hat keine Klasse ${cls}`
			);
		}
});
