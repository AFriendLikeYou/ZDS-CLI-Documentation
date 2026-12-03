// @ts-check
import assert from 'node:assert/strict';
import test from 'node:test';
import * as api from '../src/core/api.js';
import { COMPONENTS } from '../src/core/registry.js';

/** @param {any} node @returns {any[]} */
const flat = (node) => [node, ...(node.children ?? []).flatMap(flat)];

test('Nach Figma: Bauplan wird Auto-Layout mit Library-Instanzen und benannten Platzhaltern', () => {
	const plan = api.templatePlan('contact-form');
	const spec = api.figmaSpec(plan, { name: 'Leer', width: 560 });
	const all = flat(spec.root);
	assert.equal(spec.root.name, 'Leer / aus der ZDS-Fläche');
	// Stacks behalten die Stufen aus stack.css: large → xl, medium → m, small → s.
	assert.deepEqual(
		all.filter((n) => n.kind === 'stack').map((n) => n.gap),
		['m', 'xl', 'm', 's']
	);
	const inputs = all.filter((n) => n.name === 'Input');
	assert.equal(inputs.length, 3);
	assert.equal(inputs[1].texts.Placeholder, 'name@beispiel.de');
	assert.deepEqual(inputs[0].label, { text: 'Name', place: 'above', underline: '' });
	// Textarea fehlt in der Library: Input als sichtbar benannter Ersatz, höher.
	const area = all.find((n) => n.name.startsWith('Textarea'));
	assert.equal(area.key, COMPONENTS.get('input')?.def.figma?.key);
	assert.equal(area.height, 120);
	const button = all.find((n) => n.name === 'Button');
	assert.deepEqual(button.props, { Type: 'Primary', 'Button Text': 'Nachricht senden' });
	assert.equal(all.find((n) => n.name === 'Checkbox').label.underline, 'Datenschutzerklärung');
	assert.deepEqual(spec.missing, []);
	// Das Skript für die Figma-Brücke trägt den Aufbau in sich und braucht keine Importe.
	const script = api.figmaScript(spec);
	assert.match(script, /^return \(async function buildInFigma\(spec\)/);
	assert.ok(!/\bimport\b/.test(script));
});

test('Nach Figma: Schalter und Auswahlwerte aus den figma-Angaben der Definition', () => {
	const button = COMPONENTS.get('button')?.def;
	assert.deepEqual(api.figmaProps(button, { variant: 'zplus', disabled: true, label: 'Abo' }), {
		Type: 'Premium',
		State: 'Disabled',
		'Button Text': 'Abo'
	});
	// Ohne Figma-Schlüssel wird ein Baustein ein benannter Platzhalter.
	const spec = api.figmaSpec([{ slug: 'notice-box', values: { title: 'Hinweis' } }]);
	assert.deepEqual(spec.missing, ['notice-box']);
	assert.equal(spec.root.children[0].kind, 'missing');
});
