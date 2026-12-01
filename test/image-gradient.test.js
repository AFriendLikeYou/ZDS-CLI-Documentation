// Farbverlauf statt Foto (01.12.2026): imageSrc nimmt gradient, gradient:1–6 oder zwei Hex-Farben und
// liefert ein SVG als data:-Adresse. Nichts wird von außen geladen, auch nicht in der Vorschau im Chat.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { gradientSrc, imageSrc } from '../src/components/image-src.js';

const svgOf = (/** @type {string} */ src) =>
	decodeURIComponent(src.replace('data:image/svg+xml,', ''));

test('gradientSrc: fertige Verläufe, eigene Farben, sonst leer', () => {
	assert.match(gradientSrc('gradient'), /^data:image\/svg\+xml,/);
	assert.notEqual(gradientSrc('gradient:1'), gradientSrc('gradient:2'));
	assert.equal(gradientSrc('gradient:99'), gradientSrc('gradient:6'));
	const own = svgOf(gradientSrc('gradient:#7a2a22,#2a0d0a'));
	assert.match(own, /stop-color="#7a2a22"/);
	assert.match(own, /stop-color="#2a0d0a"/);
	// Keine fremden Angaben im SVG: was keine zwei Hex-Farben sind, wird der erste fertige Verlauf.
	assert.equal(gradientSrc('gradient:red"/><script>,x'), gradientSrc('gradient'));
	assert.notEqual(gradientSrc('gradient'), gradientSrc('gradient:1'));
	assert.equal(gradientSrc('https://example.org/bild.jpg'), '');
	assert.equal(gradientSrc('gradient.jpg'), '');
});

test('imageSrc: Verlauf gilt in jedem Baustein mit Bild, die Adresse bleibt sonst wie sie ist', () => {
	assert.match(imageSrc('gradient:3', 'PLATZ'), /^data:image\/svg\+xml,/);
	assert.equal(imageSrc('', 'PLATZ'), 'PLATZ');
	for (const slug of ['teaser', 'image-header', 'podcast-header', 'podcast-player']) {
		const html = String(api.render(slug, { imageSrc: 'gradient:2' }));
		assert.match(decodeURIComponent(html), /linearGradient/, slug);
		assert.ok(
			api.check(html).findings.every((f) => f.level !== 'error'),
			slug
		);
	}
});
