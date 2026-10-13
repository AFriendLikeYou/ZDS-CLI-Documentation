// Bewegung: Dauern und Kurven aus CSS lesen, zählen und den vorgeschlagenen Tokens zuordnen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { durationToken, easingToken } from '../src/foundations/motion.js';
import { motionDeclarations, motionStats } from '../src/core/motion.js';

test('Lesen: Dauer, Kurve, Verzögerung und var() mit Wert aus derselben Datei', () => {
	const css = `.a{--d:.18s;transition:opacity .2s cubic-bezier(.22, 1, .36, 1),color 150ms ease-out 50ms}
.b{animation:spin var(--x, 4s) linear}.c{transition:top var(--d) ease-in-out}.d{transition:none}`;
	assert.deepEqual(
		motionDeclarations(css).map((d) => [d.selector, d.duration, d.easing]),
		[
			['.a', 200, 'cubic-bezier(0.22,1,0.36,1)'],
			['.a', 150, 'ease-out'],
			['.b', 4000, 'linear'],
			['.c', 180, 'ease-in-out'],
			['.d', null, null]
		]
	);
});

test('Zählen: identische Stylesheets zählen einmal, sortiert nach Häufigkeit', () => {
	const base = '.a{transition:color .2s ease-out}.b{transition:opacity 200ms ease-out}';
	const stats = motionStats({
		'base.css': base,
		'kopie.css': base,
		'x.css': '.c{transition:top .3s linear}'
	});
	assert.equal(stats.declarations, 3);
	assert.deepEqual(stats.durations, [
		{ ms: 200, count: 2 },
		{ ms: 300, count: 1 }
	]);
	assert.deepEqual(stats.easings[0], { value: 'ease-out', count: 2 });
});

test('Zuordnung: heutige Werte → vorgeschlagene Tokens; Zeitgeber und 0 ms ohne Token', () => {
	assert.equal(durationToken(180), '--z-ds-duration-200');
	assert.equal(durationToken(350), '--z-ds-duration-300');
	assert.equal(durationToken(650), '--z-ds-duration-500');
	assert.equal(durationToken(4000), null);
	assert.equal(durationToken(0), 'aus');
	assert.equal(easingToken('ease'), '--z-ds-ease-out');
	assert.equal(easingToken('ease-in'), '--z-ds-ease-out');
	assert.equal(easingToken('steps(4)'), '--z-ds-ease-linear');
});
