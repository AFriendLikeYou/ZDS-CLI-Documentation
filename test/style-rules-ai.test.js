import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { COMPONENTS } from '../src/core/registry.js';

// Typische Griffe von KI-Assistenten im eigenen CSS und Markup (30.11.2026).
const NEW =
	/^(?:style\/(?:accent-surface|side-edge|pill|gradient|hyphens)|zds\/autoplay|page\/lang|notice-box\/no-prefix)$/;
const rules = (/** @type {string} */ html) =>
	api
		.check(html)
		.findings.filter((f) => NEW.test(f.rule))
		.map((f) => f.rule);

test('KI-Regeln: keine Vorlage und keine Komponente bekommt einen Befund', () => {
	for (const t of api.listTemplates({})) {
		const html = api.template(t.name, {}).html;
		assert.deepEqual(rules(html), [], t.name);
		assert.deepEqual(rules(api.pageDocument(html)), [], `${t.name} als Dokument`);
	}
	for (const { def } of COMPONENTS.values())
		assert.deepEqual(rules(api.render(def.slug)), [], def.slug);
});

test('style/accent-surface: Akzent- und dunkle Flächen mit Inhalt, kleine Marken still', () => {
	const [hit] = api
		.check(
			'<style>\n.hero { background: var(--z-ds-color-accent-100) }\n</style><section class="hero"><h2>Titel</h2></section>'
		)
		.findings.filter((f) => f.rule === 'style/accent-surface');
	assert.equal(hit.line, 2);
	assert.match(hit.message, /Akzentfarbe/);
	assert.ok((hit.suggestion ?? '').length > 20);
	assert.deepEqual(
		rules('<style>.band { background-color: #111 }</style><div class="band"><p>Text</p></div>'),
		['style/accent-surface']
	);
	assert.deepEqual(rules('<div style="background: #b91109"><h2>Hallo</h2></div>'), [
		'style/accent-surface'
	]);
	for (const quiet of [
		'<style>.badge { background: var(--z-ds-color-accent-100) }</style><span class="badge">Live</span>',
		'<style>.bar { background: var(--z-ds-color-text-100) }</style><div class="bar"></div>',
		'<style>.k { background: var(--z-ds-color-background-10) }</style><div class="k"><p>x</p></div>',
		'<style>.k { background: color-mix(in srgb, var(--z-ds-color-accent-100) 30%, transparent) }</style><div class="k"><p>x</p></div>',
		'<style>.k::before { background: var(--z-ds-color-accent-100) }</style><div class="k"><p>x</p></div>',
		'<style>.hero { background: var(--z-ds-color-accent-100) }</style>'
	])
		assert.deepEqual(rules(quiet), [], quiet);
});

test('style/side-edge: dicke Kante nur an einer Seite', () => {
	assert.deepEqual(
		rules('<style>.c { border-left: 4px solid var(--z-ds-color-accent-100) }</style>'),
		['style/side-edge']
	);
	assert.deepEqual(rules('<style>blockquote { border-inline-start: 0.25rem solid red }</style>'), [
		'style/side-edge'
	]);
	for (const quiet of [
		'<style>.c { border-left: 1px solid var(--z-ds-color-border-70) }</style>',
		'<style>.c { border: 4px solid red; border-left: 4px solid blue }</style>',
		'<style>.c { border-left: none }</style>'
	])
		assert.deepEqual(rules(quiet), [], quiet);
});

test('style/pill: eigene Pillen mit Text, Kreise, Bilder und Paket-Klassen still', () => {
	assert.deepEqual(
		rules('<style>.chip { border-radius: 999px }</style><span class="chip">Politik</span>'),
		['style/pill']
	);
	for (const quiet of [
		'<style>.dot { border-radius: 50% }</style><span class="dot">3</span>',
		'<style>.av { border-radius: 50% }</style><img class="av" src="a.jpg" alt="">',
		'<style>.chip { border-radius: 999px }</style>',
		'<style>.x { border-radius: var(--z-ds-border-radius-4) }</style><span class="x">Politik</span>'
	])
		assert.deepEqual(rules(quiet), [], quiet);
});

test('style/gradient: Verläufe als Schmuck; Masken, Abdunklungen und harte Stopps still', () => {
	assert.deepEqual(
		rules('<style>.h { background: linear-gradient(135deg, #b91109, #f60) }</style>'),
		['style/gradient']
	);
	assert.deepEqual(
		rules('<style>.h { background-image: radial-gradient(circle, #f5f5f5, #ffffff) }</style>'),
		['style/gradient']
	);
	for (const quiet of [
		'<style>.s { background: linear-gradient(to right, transparent, var(--z-ds-color-background-0)) }</style>',
		'<style>.s { background: linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.6)) }</style>',
		'<style>.b { background: linear-gradient(to right, red 40%, #eee 40%) }</style>',
		'<style>.m { mask-image: linear-gradient(90deg, #000 80%, #0000) }</style>'
	])
		assert.deepEqual(rules(quiet), [], quiet);
});

test('style/hyphens: break-all an Überschriften, hyphens: auto an h1 und h2', () => {
	assert.deepEqual(rules('<style>h1 { hyphens: auto }</style>'), ['style/hyphens']);
	assert.deepEqual(rules('<style>.card-title { word-break: break-all }</style>'), [
		'style/hyphens'
	]);
	assert.deepEqual(rules('<style>.t { hyphens: auto }</style><h2 class="t">Überschrift</h2>'), [
		'style/hyphens'
	]);
	for (const quiet of [
		'<style>h3 { hyphens: auto }</style>',
		'<style>p { hyphens: auto }</style>',
		'<style>h1 { overflow-wrap: break-word }</style>'
	])
		assert.deepEqual(rules(quiet), [], quiet);
});

test('zds/autoplay: Ton, Video ohne Bedienung und Laufband', () => {
	assert.deepEqual(
		rules(
			'<audio autoplay src="a.mp3"></audio><video autoplay muted src="v.mp4"></video><marquee>Eil</marquee>'
		),
		['zds/autoplay', 'zds/autoplay', 'zds/autoplay']
	);
	assert.deepEqual(rules('<video autoplay controls muted src="v.mp4"></video>'), []);
	assert.deepEqual(rules('<audio controls src="a.mp3"></audio>'), []);
});

test('page/lang: ganze Seite ohne lang oder mit anderer Sprache', () => {
	assert.deepEqual(rules('<!doctype html><html><body><p>x</p></body></html>'), ['page/lang']);
	assert.deepEqual(rules('<!doctype html><html lang="en"><body></body></html>'), ['page/lang']);
	assert.deepEqual(rules('<!doctype html><html lang="de-DE"><body></body></html>'), []);
	assert.deepEqual(rules('<p>Ausschnitt</p>'), []);
});

test('notice-box/no-prefix: kein „Hinweis:“ vorn', () => {
	assert.deepEqual(rules(api.render('notice-box', { text: 'Hinweis: Ihr Abo endet.' })), [
		'notice-box/no-prefix'
	]);
	assert.deepEqual(rules(api.render('notice-box', { text: 'Ihr Abo endet am 1. März.' })), []);
});

test('KI-Regeln: Ausnahmen mit zds-ignore greifen', () => {
	const cases = [
		[
			'style/accent-surface',
			'<style>.h { background: var(--z-ds-color-accent-100) }</style><section class="h"><h2>T</h2></section>'
		],
		['style/side-edge', '<style>.c { border-left: 4px solid red }</style>'],
		['style/pill', '<style>.c { border-radius: 999px }</style><span class="c">Politik</span>'],
		['style/gradient', '<style>.h { background: linear-gradient(#b91109, #f60) }</style>'],
		['style/hyphens', '<style>h1 { hyphens: auto }</style>'],
		['zds/autoplay', '<marquee>Eil</marquee>'],
		['page/lang', '<html lang="en"><body></body></html>'],
		['notice-box/no-prefix', api.render('notice-box', { text: 'Achtung: neu' })]
	];
	for (const [rule, html] of cases) {
		assert.deepEqual(rules(html), [rule], rule);
		const result = api.check(
			`<!-- zds-ignore ${rule} – bewusst so, Abstimmung mit Redaktion -->\n${html}`
		);
		assert.deepEqual(
			result.findings.filter((f) => NEW.test(f.rule)),
			[],
			rule
		);
		assert.ok(
			result.ignored.some((i) => i.rule === rule),
			rule
		);
	}
});

test('KI-Regeln stehen in den Regellisten mit Text', () => {
	const style = api.rules?.()?.styleRules?.map((/** @type {{ id: string }} */ r) => r.id);
	if (style)
		for (const id of [
			'style/accent-surface',
			'style/side-edge',
			'style/pill',
			'style/gradient',
			'style/hyphens'
		])
			assert.ok(style.includes(id), id);
});
