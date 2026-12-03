// @ts-check
// Grundregeln der Barrierefreiheit, Fremdinhalt, Stufen und örtliche Ausnahmen (zds-ignore).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { MARKUP_RULES, validReason } from '../src/core/check.js';
import { STYLE_RULES } from '../src/core/style-check.js';
import { ignoredRules } from '../src/core/inspect.js';

const check = (/** @type {string} */ html) => api.check(html);
const rules = (/** @type {string} */ html) => check(html).findings.map((f) => f.rule);
const hit = (/** @type {string} */ html, /** @type {string} */ rule) =>
	check(html).findings.filter((f) => f.rule === rule);

test('Name: leerer Link und leerer Knopf sind Fehler, mit Text, aria-label oder Bild-alt still', () => {
	assert.equal(hit('<a href="/x"></a>', 'zds/accessible-name')[0]?.level, 'error');
	assert.equal(hit('<button type="button"> </button>', 'zds/accessible-name').length, 1);
	for (const ok of [
		'<a href="/x">Zum Klima</a>',
		'<a href="/x" aria-label="Zum Klima"></a>',
		'<a href="/x"><img src="a.jpg" alt="Logo der ZEIT"></a>',
		'<a id="anker"></a>',
		'<a href="/x" aria-hidden="true" tabindex="-1"></a>',
		'<label for="t">Mehr</label><input type="checkbox" id="t" role="button">'
	])
		assert.deepEqual(hit(ok, 'zds/accessible-name'), [], ok);
	// Knopf nur mit Icon meldet die eigene Regel, nicht beide.
	const icon =
		'<button class="z-button" type="button"><svg><use href="#svg-share"></use></svg></button>';
	assert.deepEqual(hit(icon, 'zds/accessible-name'), []);
	assert.equal(hit(icon, 'zds/icon-button-label').length, 1);
});

test('Überschriften: Sprung ist eine Warnung, h1 → h3 in Bausteinen bleibt still', () => {
	const [jump] = hit('<h2>A</h2><h4>B</h4>', 'zds/heading-order');
	assert.equal(jump.level, 'warn');
	assert.deepEqual(hit('<h4>A</h4><h2>B</h2><h3>C</h3>', 'zds/heading-order'), []);
	assert.deepEqual(hit(`<h1>Seite</h1>${api.render('teaser')}`, 'zds/heading-order'), []);
	assert.equal(hit('<h1>Seite</h1><h3>Lose</h3>', 'zds/heading-order').length, 1);
});

test('Rahmen, Dialog und alt als Dateiname sind Fehler', () => {
	assert.equal(hit('<iframe src="/k"></iframe>', 'zds/iframe-title')[0]?.level, 'error');
	assert.deepEqual(
		hit('<iframe src="/k" title="Karte der Wahlkreise"></iframe>', 'zds/iframe-title'),
		[]
	);
	assert.equal(hit('<dialog open><p>Hallo</p></dialog>', 'zds/dialog-name')[0]?.level, 'error');
	assert.deepEqual(hit(api.render('modal'), 'zds/dialog-name'), []);
	for (const alt of ['IMG_1234.jpg', 'foto.png', 'DSC01234'])
		assert.equal(hit(`<img src="a.jpg" alt="${alt}">`, 'zds/img-alt-filename').length, 1, alt);
	assert.deepEqual(
		hit('<img src="a.jpg" alt="Demo vor dem Reichstag">', 'zds/img-alt-filename'),
		[]
	);
});

test('Fremdinhalt: Blindtext, Musternamen, example.com, TODO, Bilddienste, Tailwind; Code bleibt still', () => {
	const found = hit(
		'<p>Lorem ipsum dolor</p><p>Max Mustermann</p><a href="https://example.com">Seite</a><p>TODO: Text</p><img src="https://picsum.photos/400" alt="Hund"><script src="https://cdn.tailwindcss.com"></script>',
		'zds/foreign-content'
	);
	assert.equal(found.length, 6);
	assert.ok(found.every((f) => f.level === 'warn'));
	assert.deepEqual(
		hit('<pre><code>fetch("https://example.com") // TODO</code></pre>', 'zds/foreign-content'),
		[]
	);
});

test('Platzhalter: nicht in Skripten, nicht bei redaktionellen Klammern, versteckte Kopie einmal', () => {
	assert.deepEqual(
		hit('<p>x</p><script>const [less, more] = pair;</script>', 'zds/placeholder-text'),
		[]
	);
	assert.deepEqual(
		hit(
			'<p>„Wir haben [Anm. d. Red.: die Regierung] entschieden“ [sic] […] [...]</p>',
			'zds/placeholder-text'
		),
		[]
	);
	const teaser = api.render('teaser', { title: '[TITEL]' });
	assert.equal(hit(teaser, 'zds/placeholder-text').length, 1);
});

test('Stufen: unzugänglich ist Fehler, Gestalterisches Warnung', () => {
	const level = (/** @type {string} */ html, /** @type {string} */ rule) =>
		hit(html, rule)[0]?.level;
	assert.equal(level('<div onclick="go()">Weiter</div>', 'zds/fake-control'), 'error');
	assert.equal(level('<marquee>Eil</marquee>', 'zds/autoplay'), 'error');
	assert.equal(level('<!doctype html><html><body><p>x</p></body></html>', 'page/lang'), 'error');
	assert.equal(
		level('<!doctype html><html lang="en"><body><p>x</p></body></html>', 'page/lang'),
		'warn'
	);
	assert.equal(
		level('<style>button:focus { outline: none }</style>', 'style/outline-none'),
		'error'
	);
	assert.equal(
		level('<style>.z-button { background: red }</style>', 'style/restyle-component'),
		'warn'
	);
	const image = api
		.render('article-image')
		.replace(/<[^>]*z-article-image__copyright[^>]*>[\s\S]*?<\/span>/, '');
	if (image.includes('z-article-image') && !image.includes('__copyright'))
		assert.equal(level(image, 'article-image/copyright'), 'warn');
	// Die Listen führen dieselben Stufen.
	const listed = Object.fromEntries([...MARKUP_RULES, ...STYLE_RULES].map((r) => [r.id, r.level]));
	assert.equal(listed['zds/fake-control'], 'error');
	assert.equal(listed['style/outline-none'], 'error');
	assert.equal(listed['style/restyle-component'], 'warn');
	// Ein Fehler lässt sich nicht abschalten.
	const r = check(
		'<!-- zds-ignore zds/autoplay – Laufband ist gewollt so -->\n<marquee>Eil</marquee>'
	);
	assert.ok(r.findings.some((f) => f.rule === 'zds/autoplay'));
	assert.ok(r.findings.some((f) => f.rule === 'zds/ignore-not-allowed'));
});

test('Doppelt: teaser/img-alt geht in zds/img-alt auf; alte Tag-ID gilt als Alias', () => {
	const teaser = api.render('teaser').replace(/ alt=""/, '');
	const found = rules(teaser);
	assert.ok(found.includes('zds/img-alt'));
	assert.ok(!found.includes('teaser/img-alt'));
	const tag = '<a href="/x" class="z-tag"><span class="z-tag__text">Podcast</span></a>';
	assert.ok(rules(tag).includes('tag/no-action'));
	assert.ok(!rules(tag).includes('tag/keine-aktion'));
});

test('Ausnahme gilt nur für das nächste Element; alte Form wirkt noch, wird aber gemeldet', () => {
	const local = check(
		'<p>a</p>\n<!-- zds-ignore zds/rebuilt-element – Altformular bleibt so -->\n<button>X</button>\n<button>Y</button>'
	);
	assert.deepEqual(
		local.findings.map((f) => [f.rule, f.line]),
		[['zds/rebuilt-element', 4]]
	);
	assert.deepEqual(local.ignored[0], {
		rule: 'zds/rebuilt-element',
		reason: 'Altformular bleibt so',
		line: 2,
		scope: 'element',
		lines: [2, 3],
		suppressed: 1
	});
	const legacy = check(
		'<!-- zds-ignore zds/rebuilt-element – Altformular bleibt so -->\n<p>a</p>\n<button>X</button>'
	);
	assert.deepEqual(
		legacy.findings.map((f) => f.rule),
		['zds/ignore-scope']
	);
	assert.equal(legacy.ignored[0].scope, 'file');
	const file = check(
		'<!-- zds-ignore-file zds/rebuilt-element – Altformular bleibt so -->\n<p>a</p>\n<button>X</button>'
	);
	assert.deepEqual(file.findings, []);
	// Seitenregeln gelten für die Seite, die Ausnahme darf irgendwo stehen.
	const page = check(
		'<!doctype html><html lang="en"><head><!-- zds-ignore page/lang – englische Seite für Korrespondenten --></head><body><p>x</p></body></html>'
	);
	assert.deepEqual(
		page.findings.filter((f) => f.rule.startsWith('page/lang') || f.rule.startsWith('zds/ignore')),
		[]
	);
});

test('Ausnahme in CSS gilt für die nächste Regel', () => {
	const r = check(
		'<style>\n/* zds-ignore style/shadow – Karte im Popover braucht ihn */\n.a { box-shadow: 0 1px 2px var(--z-ds-color-border-70) }\n.b { box-shadow: 0 1px 2px var(--z-ds-color-border-70) }\n</style>'
	);
	assert.deepEqual(
		r.findings.filter((f) => f.rule === 'style/shadow').map((f) => f.line),
		[4]
	);
	assert.equal(r.ignored[0].scope, 'rule');
});

test('Ausnahme: Grund aus Wörtern, unbekannte Regel und wirkungslose Ausnahme warnen', () => {
	assert.equal(validReason('xxxxxxxxxxxx'), false);
	assert.equal(validReason('– – – – – – –'), false);
	assert.equal(validReason('Altformular bleibt so'), true);
	assert.ok(
		rules('<!-- zds-ignore zds/rebuilt-element – xxxxxxxxxxxx -->\n<button>X</button>').includes(
			'zds/ignore-without-reason'
		)
	);
	assert.deepEqual(rules('<!-- zds-ignore zds/gibtsnicht – weil es so sein soll -->\n<p>x</p>'), [
		'zds/ignore-unknown-rule'
	]);
	assert.deepEqual(rules('<!-- zds-ignore zds/legend-hint – weil es so sein soll -->\n<p>x</p>'), [
		'zds/ignore-unused'
	]);
	// Regeln von inspect sieht check nicht: keine Warnung.
	assert.deepEqual(
		rules('<!-- zds-ignore layout/long-line – Lesetext bewusst breit -->\n<p>x</p>'),
		[]
	);
	// Alte Tag-ID wird als Alias angenommen.
	assert.ok(
		!rules('<!-- zds-ignore tag/keine-aktion – alter Name der Regel -->\n<p>x</p>').includes(
			'zds/ignore-unknown-rule'
		)
	);
	// inspect: dieselbe Grundprüfung.
	assert.deepEqual([...ignoredRules('<!-- zds-ignore layout/long-line – xxxxxxxxxxxx -->')], []);
});

test('zds/asset-missing: Ausnahme nur mit Grund und sichtbar in ignored', () => {
	const file = new URL('./fixtures-unbekannt/seite.html', import.meta.url).pathname;
	const page = '<link rel="stylesheet" href="fehlt/zds.css">';
	assert.ok(api.check(page, { file }).findings.some((f) => f.rule === 'zds/asset-missing'));
	const bare = api.check(`<!-- zds-ignore zds/asset-missing -->${page}`, { file });
	assert.ok(bare.findings.some((f) => f.rule === 'zds/asset-missing'));
	assert.ok(bare.findings.some((f) => f.rule === 'zds/ignore-without-reason'));
	const reasoned = api.check(
		`<!-- zds-ignore zds/asset-missing – liegt auf dem Server -->${page}`,
		{
			file
		}
	);
	assert.ok(!reasoned.findings.some((f) => f.rule === 'zds/asset-missing'));
	assert.equal(reasoned.ignored[0].rule, 'zds/asset-missing');
});

test('style: own-layout schweigt im CSS von Entwürfen, tabular-nums nur bei Prozent, 62.5em erlaubt', () => {
	const draft =
		'<div data-zds-draft="poll" class="z-poll"><p class="z-poll__row">x</p></div><style>.z-poll__row { display: grid; grid-template-columns: 1fr 2fr }</style>';
	assert.deepEqual(hit(draft, 'style/own-layout'), []);
	assert.equal(
		hit('<style>.x { display: grid; grid-template-columns: 1fr 2fr }</style>', 'style/own-layout')
			.length,
		1
	);
	assert.deepEqual(
		hit(
			'<style>.kurs { font-variant-numeric: tabular-nums }</style><span class="kurs">12:34</span>',
			'style/tabular-nums'
		),
		[]
	);
	assert.equal(
		hit(
			'<style>.p { font-variant-numeric: tabular-nums }</style><span class="p">12 %</span>',
			'style/tabular-nums'
		).length,
		1
	);
	assert.deepEqual(
		hit('<style>@media (min-width: 62.5em) { .a { color: inherit } }</style>', 'style/breakpoint'),
		[]
	);
});

test('Alle Vorlagen ohne Befund außer Platzhaltern', () => {
	for (const t of api.listTemplates())
		for (const document of [false, true]) {
			const tp = api.template(t.name, { document });
			const html = /** @type {any} */ (tp).html ?? tp;
			const found = api
				.check(html)
				// zds/proposal: Ein Entwurf ohne Figma-Vorlage (textarea in contact-form) wird immer gemeldet.
				.findings.filter((f) => !['zds/placeholder-text', 'zds/proposal'].includes(f.rule))
				.map((f) => `${f.rule} Z. ${f.line}: ${f.message}`);
			assert.deepEqual(found, [], `${t.name}${document ? ' (Dokument)' : ''}`);
		}
});
