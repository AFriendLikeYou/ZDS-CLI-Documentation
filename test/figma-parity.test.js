import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { figmaDiff, normalizeSnapshot } from '../src/core/figma.js';
import { COMPONENTS } from '../src/core/registry.js';

// Figma ↔ Code als harte Prüfung für abgenommene Bausteine (status ready), nach BELLAs
// contract-parity (github.com/emcdanie/bella). zds figma zeigt den Abgleich schon im CI; hier
// wird er verbindlich: Neue Abweichungen brechen den Lauf. Bekannte stehen in BASELINE mit
// Wortlaut aus figmaDiff; ist eine behoben, verlangt der Test, sie zu löschen.

/** Bekannte Abweichungen, Stand 03.12.2026. @type {Record<string, string[]>} */
const BASELINE = {
	accordion: ['kein Figma-Abzug (npm run figma:pull)'],
	icon: ['kein Figma-Abzug (npm run figma:pull)'],
	button: [
		'↪️ Trail Icon: In Figma, im Code nicht umgesetzt.',
		'↪️ Lead Icon: In Figma, im Code nicht umgesetzt.',
		'Trailing Icon: In Figma, im Code nicht umgesetzt.',
		'Leading Icon: In Figma, im Code nicht umgesetzt.',
		'Zustand Loading: weder in Figma noch im CSS'
	],
	'text-button': [
		'Size: abweichend',
		'↪️ Lead Icon: In Figma, im Code nicht umgesetzt.',
		'↪️ Trail Icon: In Figma, im Code nicht umgesetzt.',
		'Leading Icon: In Figma, im Code nicht umgesetzt.',
		'Trailing Icon: In Figma, im Code nicht umgesetzt.'
	],
	topic: ['Device: In Figma, im Code nicht umgesetzt.']
};

/** @param {string} slug */
function issuesOf(slug) {
	const { def } = COMPONENTS.get(slug);
	const file = new URL(`../src/components/${slug}/${slug}.figma.json`, import.meta.url);
	if (!existsSync(file)) return ['kein Figma-Abzug (npm run figma:pull)'];
	return figmaDiff(def, normalizeSnapshot(JSON.parse(readFileSync(file, 'utf8')))).issues.map(
		String
	);
}

const ready = [...COMPONENTS.values()]
	.filter(({ def }) => def.status === 'ready')
	.map(({ def }) => def.slug);

for (const slug of ready)
	test(`Figma-Parität: ${slug} (ready) ohne neue Abweichung`, () => {
		const now = issuesOf(slug);
		const known = BASELINE[slug] ?? [];
		assert.deepEqual(
			now.filter((i) => !known.includes(i)),
			[],
			'neue Abweichung zu Figma: beheben oder bewusst in BASELINE aufnehmen'
		);
		assert.deepEqual(
			known.filter((i) => !now.includes(i)),
			[],
			'behoben: aus BASELINE löschen'
		);
	});

test('Figma-Parität: BASELINE nennt nur abgenommene Bausteine', () => {
	assert.deepEqual(
		Object.keys(BASELINE).filter((s) => !ready.includes(s)),
		[]
	);
});
