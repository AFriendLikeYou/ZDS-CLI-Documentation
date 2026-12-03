// Schalter aus experiments.js: aus, bis eingeschaltet; die Regeln dahinter schlagen an, wo sie sollen,
// und bleiben auf den Vorlagen still (feed ist der eine bekannte, offene Fall von grid/sibling-structure).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { activeExperiments, EXPERIMENTS } from '../src/core/experiments.js';

const withExp = (/** @type {string} */ names, /** @type {() => void} */ fn) => {
	const old = process.env.ZDS_EXP;
	process.env.ZDS_EXP = names;
	try {
		fn();
	} finally {
		if (old === undefined) delete process.env.ZDS_EXP;
		else process.env.ZDS_EXP = old;
	}
};
const rules = (/** @type {string} */ html, type = undefined) =>
	api.check(html, type ? { type } : {}).findings.map((f) => f.rule);
const teaser = (/** @type {Record<string, unknown>} */ v = {}) => api.render('teaser', v);
const grid = (/** @type {string} */ inner) => `<div class="z-grid z-grid--halves">${inner}</div>`;

test('Schalter: ohne ZDS_EXP ist alles aus, all schaltet alles ein, Unbekanntes zählt nicht', () => {
	assert.deepEqual(activeExperiments(''), []);
	assert.deepEqual(activeExperiments('all'), Object.keys(EXPERIMENTS));
	assert.deepEqual(activeExperiments('examples, gibtsnicht'), ['examples']);
});

test('grid/sibling-structure: Teaser mit und ohne Bild nebeneinander, nur mit Schalter', () => {
	const mixed = grid(teaser() + teaser({ image: false }));
	assert.ok(!rules(mixed).includes('grid/sibling-structure'));
	withExp('sibling', () => {
		assert.ok(rules(mixed).includes('grid/sibling-structure'));
		assert.ok(!rules(grid(teaser() + teaser())).includes('grid/sibling-structure'));
		// Der Aufmacher im featured-Grid darf anders sein.
		const featured = `<div class="z-grid z-grid--featured">${teaser({ layout: 'wide' }) + teaser()}</div>`;
		assert.ok(!rules(featured).includes('grid/sibling-structure'));
	});
});

test('grid/sibling-structure: auf den Vorlagen nur der bekannte Fall feed', () => {
	withExp('sibling', () => {
		const hits = api
			.listTemplates()
			.filter((t) => rules(api.template(t.name).html).includes('grid/sibling-structure'))
			.map((t) => t.name);
		assert.deepEqual(hits, ['feed']);
	});
});

test('style/component-margin: margin an z-Klassen nur mit Schalter, margin: auto bleibt erlaubt', () => {
	const css = '.z-button { margin-top: var(--z-ds-space-m); }';
	assert.ok(!rules(css, 'css').includes('style/component-margin'));
	withExp('no-margin', () => {
		assert.ok(rules(css, 'css').includes('style/component-margin'));
		assert.ok(!rules('.z-button { margin: 0 auto; }', 'css').includes('style/component-margin'));
		assert.ok(
			!rules('.eigene-huelle { margin-top: var(--z-ds-space-m); }', 'css').includes(
				'style/component-margin'
			)
		);
	});
});

test('examples: Gegenbeispiel steht im Vorschlag, nur mit Schalter', () => {
	const s = () =>
		api.check('<button>Speichern</button>').findings.find((f) => f.rule === 'zds/rebuilt-element')
			?.suggestion ?? '';
	assert.ok(!s().includes('Falsch:'));
	withExp('examples', () => assert.match(s(), /Falsch: .*Richtig: /));
});
