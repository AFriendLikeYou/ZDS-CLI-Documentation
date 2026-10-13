// zeit.de als Quelle: Zuordnung, Auszug und Bestand — ohne Netz, mit kleinem Beispiel-CSS.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareCss, elsewhere, extractBlocks, inventory, ownerOf } from '../src/core/zeitde.js';
import { forcedStatesCss } from '../src/core/forced-states.js';

const BASE = `.z-button{padding:8px}.z-button:hover{color:red}
.zon-teaser .z-button{margin:0}
.js .z-accordion.is-active{grid-template-rows:1fr}
html.color-scheme-dark .z-topic{color:#fff}
@media (hover: hover)and (pointer: fine){.z-text-button:hover{color:blue}}
@media screen and (min-width: 48em){.z-button--wide{width:100%}}
.z-spin{animation:spin 1s}@keyframes spin{from{transform:rotate(0)}to{transform:rotate(1turn)}}
.zon-teaser{color:green}`;

test('Eigentümer: erster z-Baustein; Seitenzustand ist kein Kontext, fremde Bausteine schon', () => {
	assert.deepEqual(ownerOf('.z-text-button--bold:hover'), { block: 'z-text-button', context: [] });
	assert.deepEqual(ownerOf('.js .z-accordion .z-accordion__content'), {
		block: 'z-accordion',
		context: []
	});
	assert.deepEqual(ownerOf('html:not(.color-scheme-light) .z-topic'), {
		block: 'z-topic',
		context: []
	});
	assert.deepEqual(ownerOf('.zon-teaser .z-button'), {
		block: 'z-button',
		context: ['zon-teaser']
	});
	assert.equal(ownerOf('.zon-teaser'), null);
});

test('Auszug: eigene Regeln mit @media, ohne Anpassungen von außen, mit benutzten @keyframes', () => {
	const { css, rules } = extractBlocks(BASE, ['z-button']);
	assert.equal(rules, 3);
	assert.match(css, /\.z-button \{\n\tpadding: 8px;\n\}/);
	assert.match(css, /@media screen and \(min-width: 48em\) \{\n\t\.z-button--wide \{/);
	assert.doesNotMatch(css, /zon-teaser/);
	assert.match(extractBlocks(BASE, ['z-spin']).css, /@keyframes spin \{/);
	assert.match(extractBlocks(BASE, ['z-accordion']).css, /^\.js \.z-accordion\.is-active \{/);
});

test('Anderswo: Kopien und Anpassungen von außen werden gezählt, die Heimatdatei nicht doppelt', () => {
	const files = {
		'base.css': BASE,
		'teaser.css': '.zon-box .z-button{color:red}',
		'copy.css': '.z-button{padding:8px}'
	};
	const found = elsewhere(files, ['z-button'], 'base.css');
	assert.deepEqual(
		found.map((e) => [e.file, e.own, e.fromOutside, e.by.join(' ')]),
		[
			['base.css', 0, 1, 'zon-teaser'],
			['copy.css', 1, 0, ''],
			['teaser.css', 0, 1, 'zon-box']
		]
	);
});

test('Bestand: jeder z-Baustein mit Dateien', () => {
	const list = inventory({ 'base.css': BASE });
	assert.deepEqual(
		list.map((b) => b.block),
		['z-accordion', 'z-button', 'z-spin', 'z-text-button', 'z-topic']
	);
});

test('Erzwungene Zustände greifen auch in @media; reine Maus-Bedingungen fallen weg', () => {
	const css = extractBlocks(BASE, ['z-text-button']).css;
	const forced = forcedStatesCss(
		css,
		/** @type {any} */ ({ states: { hover: { force: [':hover'] } } })
	);
	assert.match(forced, /^\.z-text-button\.zds-force-hover \{/);
	assert.doesNotMatch(forced, /@media/);
});

test('Vergleich Paket ↔ zeit.de: gleich, nur live, nur im Paket, geänderte Werte', () => {
	const pkg = `.z-button {\n\tpadding: 8px;\n}\n.z-button--new {\n\tcolor: red;\n}\n@media (min-width: 48em) {\n\t.z-button--wide {\n\t\twidth: 100%;\n\t}\n}`;
	assert.equal(compareCss(pkg, pkg).same, true);
	const live =
		'.z-button{padding:12px}.z-button:hover{color:red}@media (min-width: 48em){.z-button--wide{width:100%}}';
	const result = compareCss(pkg, live);
	assert.equal(result.same, false);
	assert.deepEqual(result.onlyLive, ['.z-button:hover']);
	assert.deepEqual(result.onlyPackage, ['.z-button--new']);
	assert.deepEqual(result.changed, [
		{ rule: '.z-button', package: 'padding: 8px;', live: 'padding: 12px;' }
	]);
});
