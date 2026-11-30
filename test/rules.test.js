import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { MARKUP_RULES } from '../src/core/check.js';
import { referenceText } from '../src/core/guide.js';
import { STYLE_RULES } from '../src/core/style-check.js';

/** Befunde einer Regel. @param {string} input @param {string} rule @param {'html' | 'css'} [type] */
const hits = (input, rule, type) =>
	api.check(input, type ? { type } : {}).findings.filter((f) => f.rule === rule);
test('Stolpersteine aus Runde 18: Behälter füllen, erste Brotkrume, Zeile beim offenen Tag, Logo als h1', () => {
	// Behälter mit Inhalt rendern, auch verschachtelt und je Stelle.
	const carousel = api.render(
		'carousel',
		{ label: 'Neue Videos' },
		{ children: [{ slug: 'teaser', values: { layout: 'poster' } }, '<p>Folie</p>'] }
	);
	assert.match(carousel, /z-carousel__scroll-container[^]*z-teaser--poster[^]*<p>Folie<\/p>/);
	assert.deepEqual(api.slotNames(carousel), []);
	const whole = api.render(
		'page',
		{},
		{
			children: {
				Kopf: [{ slug: 'skip-link' }],
				Inhalt: [{ slug: 'section', children: [{ slug: 'teaser' }] }],
				Fuß: [{ slug: 'footer' }]
			}
		}
	);
	assert.match(whole, /z-skip-link[^]*<main[^]*z-section[^]*z-teaser[^]*<\/main>[^]*z-footer/);
	assert.deepEqual(api.slotNames(api.render('page')), ['Kopf', 'Inhalt', 'Fuß']);
	assert.throws(
		() => api.render('button', {}, { children: ['<p>x</p>'] }),
		/kein Behälter|keine Stelle/
	);

	// Erste Stufe der Brotkrumen setzbar, Vorgabe wie zeit.de.
	assert.match(
		api.render('breadcrumbs'),
		/href="https:\/\/www.zeit.de\/index">Aktuelle Nachrichten</
	);
	assert.match(
		api.render('breadcrumbs', { home: 'Archiv', homeHref: '/archiv' }),
		/href="\/archiv">Archiv</
	);

	// Offenes Tag: die Zeile des Tags, das offen bleibt; Kommentare verschieben sie nicht.
	const open = hits(
		'<!-- a\nb -->\n<div>\n<div>\n<p>x</p>\n</div>\n<ul>\n<li>a</li>\n',
		'zds/unclosed'
	);
	assert.deepEqual(
		open.map((f) => f.line),
		[3, 7]
	);

	// Zwei h1, eine davon das Logo: Die Meldung nennt den Ausweg.
	const two = hits(
		api.render('header', { logoHeading: true }) + api.render('page-header'),
		'page-header/one-h1'
	);
	assert.equal(two.length, 1);
	assert.match(two[0].suggestion ?? '', /logoHeading=false/);
	assert.ok(api.template('ressort').notes.some((n) => n.includes('logoHeading=false')));
	assert.deepEqual(api.template('article').notes, []);
});

test('Lücken als Gap Marker, Geschmack im Bauauftrag von imagine', () => {
	// Ein Satz „Lücke: …“ wird gemeldet, der Gap Marker selbst nicht.
	assert.equal(
		hits('<p>Lücke: Für ein Kursband gibt es keine Komponente.</p>', 'gap-marker/plain-text')
			.length,
		1
	);
	for (const layout of ['block', 'band', 'inline']) {
		const html = api.render('gap-marker', { layout, name: 'Börsenticker' });
		assert.match(html, /data-zds-gap="Börsenticker"/);
		assert.match(html, /#designsystem/);
		assert.deepEqual(hits(html, 'gap-marker/plain-text'), []);
	}
	// imagine gibt den Geschmack mit; die genannten Prüfungen gibt es.
	const brief = api.imagine('Börsenticker: Kurse mit Veränderung als Band');
	assert.ok(brief.taste.length > 10);
	const known = new Set([...MARKUP_RULES, ...STYLE_RULES].map((r) => r.id));
	for (const [, id] of brief.taste.join('\n').matchAll(/\(((?:style|zds)\/[\w-]+)\)/g))
		assert.ok(known.has(id), `${id} gibt es nicht`);
});

test('usage: benutzt und erfunden, aus dem Code gezählt', () => {
	const html = [
		'<main>',
		api.render('teaser', { title: 'Eins' }),
		api.render('teaser', { title: 'Zwei' }),
		api.render('gap-marker', { name: 'Börsenticker' }),
		'<div data-zds-draft="poll" class="z-poll"><p class="z-poll__question">Frage?</p></div>',
		'<div class="meine-box"><p>Text</p></div>',
		'<span class="z-erfunden">x</span>',
		'</main>'
	].join('\n');
	const u = api.usage(html);
	const teaser = u.components.find((c) => c.slug === 'teaser');
	// Zwei Teaser untereinander sind eine Stelle mit zwei Einträgen.
	assert.equal(teaser?.count, 1);
	assert.equal(teaser?.total, 2);
	assert.ok(teaser?.parts.includes('title'));
	assert.deepEqual(
		u.drafts.map((d) => [d.name, d.classes.length]),
		[['poll', 2]]
	);
	assert.deepEqual(u.gaps, ['Börsenticker']);
	assert.deepEqual(u.ownClasses, ['meine-box']);
	assert.deepEqual(u.unknown, ['z-erfunden']);
	// Das span mit erfundener z-Klasse steht unter „unbekannte z-Klassen“, nicht noch einmal als einfaches HTML.
	assert.deepEqual(u.plain.map((p) => p.tag).sort(), ['div', 'p']);
	assert.match(u.text, /\| teaser \| 1 \(2 Einträge\) \|/);
});

test('Schriften und Icons nur aus dem Paket', () => {
	// Fremde Schriften: als erste Wahl und als @font-face; Hausschriften, inherit und Code still.
	const fonts = hits(
		'body { font-family: Inter, sans-serif } h1 { font: 700 2rem/1.2 "Roboto" } @font-face { font-family: "Lato"; src: url(x.woff2) } p { font-family: inherit } .a { font-family: TabletGothic, Arial } code { font-family: monospace }',
		'style/foreign-font',
		'css'
	);
	assert.deepEqual(
		fonts.map((f) => /„(.+)“/.exec(f.message)?.[1]),
		['Inter', 'Roboto', 'Lato']
	);
	// Fremde Icon-Sätze und Pakete von fremden Diensten.
	assert.equal(hits('<i class="fa fa-search"></i>', 'zds/foreign-icon')[0]?.level, 'error');
	assert.equal(
		hits('<span class="material-symbols-outlined">search</span>', 'zds/foreign-icon').length,
		1
	);
	assert.equal(
		hits(
			'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter">',
			'zds/foreign-asset'
		).length,
		1
	);
	// Selbst gezeichnet: Warnung; ein Icon des Pakets als ganzes SVG oder per Sprite bleibt still.
	assert.equal(
		hits('<svg width="16" height="16"><path d="M1 1L15 15"/></svg>', 'zds/foreign-icon')[0]?.level,
		'warn'
	);
	assert.deepEqual(hits(api.icon('search').svg, 'zds/foreign-icon'), []);
	assert.deepEqual(hits(api.icon('search').markup, 'zds/foreign-icon'), []);
	// Ganze Seite: Mit pageDocument sind die Hausschriften dabei, ohne gibt es eine Warnung.
	assert.deepEqual(hits(api.pageDocument('<main></main>'), 'page/house-fonts'), []);
	assert.equal(
		hits('<html><head></head><body><main></main></body></html>', 'page/house-fonts').length,
		1
	);
});

/** Ganze Seite: Nur dort lässt sich sagen, dass prefers-reduced-motion fehlt. */
const page = (/** @type {string} */ css, body = '') =>
	`<html><head><style>${css}</style></head><body>${body}</body></html>`;

test('style/transition-all: all und Transition ohne Eigenschaft, Vorschlag aus den Zuständen', () => {
	const [all] = hits(
		'.karte { transition: all .2s ease-out } .karte:hover { background-color: var(--z-ds-color-background-10) }',
		'style/transition-all',
		'css'
	);
	assert.match(all.message, /transition: all \.2s ease-out/);
	assert.match(all.suggestion ?? '', /transition: background-color \.2s ease-out/);
	assert.equal(hits('.a { transition: .3s }', 'style/transition-all', 'css').length, 1);
	assert.equal(hits('.a { transition-property: all }', 'style/transition-all', 'css').length, 1);
	assert.match(
		hits('.a { will-change: all }', 'style/transition-all', 'css')[0].message,
		/kein erlaubter Wert/
	);
	// Keine Fehlalarme: benannte Eigenschaften, none, Werte aus var(), Kurve aus var().
	for (const css of [
		'.a { transition: background-color 200ms ease-out, transform 200ms ease-out }',
		'.a { transition: none }',
		'.a { transition: var(--meine-transition) }',
		'.a { transition: opacity 160ms var(--kurve) }',
		'.a { will-change: transform }'
	])
		assert.deepEqual(hits(css, 'style/transition-all', 'css'), [], css);
});

test('style/outline-none: ohne Ersatz gemeldet, mit :focus-visible oder eigenem Fokus still', () => {
	const [hit] = hits('button:focus { outline: none }', 'style/outline-none', 'css');
	assert.match(hit.message, /button:focus/);
	assert.match(hit.suggestion ?? '', /button:focus:not\(:focus-visible\)/);
	assert.match(hit.suggestion ?? '', /button:focus-visible \{ outline: 2px solid/);
	assert.equal(hits('a { outline: 0 }', 'style/outline-none', 'css').length, 1);
	for (const css of [
		// Das richtige Muster
		'.knopf:focus:not(:focus-visible) { outline: none }',
		// Ersatz in derselben Regel
		'input:focus { outline: none; box-shadow: 0 0 0 2px var(--z-ds-color-focus-100) }',
		// Ersatz für denselben Selektor anderswo
		'a { outline: none } a:focus-visible { outline: 2px solid var(--z-ds-color-focus-100) }',
		// Rahmen am Pseudo-Element (wie .z-card__link)
		'.link:focus-visible { outline: none } .link:focus-visible::after { outline: 2px solid red }',
		// Behälter zeigt den Fokus (wie .z-shop-teaser)
		'.teaser:focus-within { outline: 2px solid red } .teaser__link:focus-visible { outline: none }',
		// Nur Klassen: ob das Element fokussierbar ist, lässt sich nicht sagen
		'.bild { outline: 0 }'
	])
		assert.deepEqual(hits(css, 'style/outline-none', 'css'), [], css);
});

test('style/hover-media: Hover nur in @media (hover: hover), auch Farbe und Unterstrich', () => {
	const [hit] = hits('.karte:hover { transform: translateY(-2px) }', 'style/hover-media', 'css');
	assert.match(
		hit.suggestion ?? '',
		/@media \(hover: hover\) \{ \.karte:hover \{ transform: translateY\(-2px\) \} \}/
	);
	for (const css of [
		'@media (hover: hover) { .karte:hover { transform: translateY(-2px) } }',
		'@media (hover: hover) { a:hover { text-decoration: underline } }',
		'.karte:hover { transform: none }'
	])
		assert.deepEqual(hits(css, 'style/hover-media', 'css'), [], css);
	// Seit das Paket alle Hover-Regeln so hält, zählt auch ein Farb- oder Unterstrich-Wechsel.
	assert.equal(
		hits(
			'a:hover { text-decoration: underline; color: var(--z-ds-color-text-70) }',
			'style/hover-media',
			'css'
		).length,
		1
	);
});

test('style/reduced-motion: Bewegung auf einer ganzen Seite braucht einen Ausweg', () => {
	const [hit] = hits(
		page(
			'@keyframes rein { from { transform: translateY(1rem) } to { transform: none } } .toast { animation: rein 200ms ease-out } .chip { transition: transform 150ms ease-out }'
		),
		'style/reduced-motion'
	);
	assert.match(hit.message, /animation rein an \.toast; transition transform an \.chip/);
	assert.match(
		hit.suggestion ?? '',
		/@media \(prefers-reduced-motion: reduce\) \{ \.toast, \.chip \{ animation: none; transition: none; \} \}/
	);
	// transition: all bewegt, wenn ein Zustand transform ändert.
	assert.equal(
		hits(
			page('.a { transition: all .2s } .a:hover { transform: scale(1.02) }'),
			'style/reduced-motion'
		).length,
		1
	);
	for (const html of [
		// Farbe und Deckkraft bewegen nichts
		page('.a { transition: color 200ms ease-out, opacity 200ms }'),
		page('@keyframes blink { 50% { opacity: 0 } } .a { animation: blink 1s infinite }'),
		// Ausweg in CSS oder im Skript
		page(
			'.a { transition: transform 150ms } @media (prefers-reduced-motion: reduce) { .a { transition: none } }'
		),
		`${page('.a { transition: transform 150ms }')}<script>matchMedia('(prefers-reduced-motion: reduce)')</script>`,
		// Keyframes nicht im Dokument: nicht zu bewerten
		page('.a { animation: aus-dem-paket 200ms }'),
		// Ausschnitt oder eigene Stylesheet-Datei: Der Ausweg kann woanders stehen.
		'<style>.a { transition: transform 150ms }</style>',
		'<html><head><link rel="stylesheet" href="eigen.css"><style>.a { transition: transform 150ms }</style></head></html>'
	])
		assert.deepEqual(hits(html, 'style/reduced-motion'), [], html);
});

test('style/animation-on-state: Zustände mit transition, nicht mit Keyframes', () => {
	const css =
		'@keyframes auf { from { transform: rotate(0) } to { transform: rotate(180deg) } } .pfeil[aria-expanded="true"] { animation: auf 200ms ease-out forwards }';
	const [hit] = hits(css, 'style/animation-on-state', 'css');
	assert.match(hit.message, /animation auf an \.pfeil\[aria-expanded="true"\]/);
	assert.match(hit.suggestion ?? '', /\.pfeil \{ transition: transform 200ms ease-out \}/);
	assert.equal(
		hits('.menu--open { animation: rein .2s }', 'style/animation-on-state', 'css').length,
		1
	);
	for (const quiet of [
		'.knopf:hover .pfeil { animation: wippen 1s infinite }',
		'.knopf:hover { animation: wippen 1s var(--wiederholung) }',
		'.toast.is-visible { animation: rein 200ms ease-out }',
		'@media (prefers-reduced-motion: reduce) { .a:hover { animation: none } }',
		'.lader { animation: drehen 1s linear }'
	])
		assert.deepEqual(hits(quiet, 'style/animation-on-state', 'css'), [], quiet);
});

test('style/motion-duration: Rückmeldung auf Bedienung höchstens 300 ms', () => {
	const [direct] = hits(
		'.knopf:hover { transition: background-color 500ms ease }',
		'style/motion-duration',
		'css'
	);
	assert.match(direct.message, /500 ms/);
	assert.match(direct.suggestion ?? '', /transition: background-color 200ms ease-out/);
	// Am Grundzustand, wenn ein Bedien-Zustand genau diese Eigenschaft ändert.
	const [base] = hits(
		'.karte { transition: box-shadow .6s ease } .karte:hover { box-shadow: var(--z-ds-boxshadow-base) }',
		'style/motion-duration',
		'css'
	);
	assert.match(base.message, /\.karte:hover/);
	for (const quiet of [
		'.knopf:hover { transition: background-color 300ms ease-out }',
		// Lange Einblendung, die mit Hover nichts zu tun hat
		'.karte { transition: opacity 600ms } .karte.is-visible { opacity: 1 } .karte:hover { box-shadow: none }',
		'.knopf:hover { transition: background-color var(--dauer) ease-out }',
		'.panel { transition: max-height 400ms } .knopf[aria-expanded="true"] + .panel { max-height: 20rem }'
	])
		assert.deepEqual(hits(quiet, 'style/motion-duration', 'css'), [], quiet);
});

test('zds/tabindex-positive: über 0 ist ein Fehler, 0 und -1 nicht', () => {
	const [hit] = hits('<div tabindex="3">Text</div>', 'zds/tabindex-positive');
	assert.equal(hit.level, 'error');
	assert.match(hit.suggestion ?? '', /tabindex="0"/);
	assert.deepEqual(
		hits('<div tabindex="0">a</div><div tabindex="-1">b</div>', 'zds/tabindex-positive'),
		[]
	);
});

test('zds/aria-hidden-focusable: am Element ein Fehler, um einen Bereich eine Warnung', () => {
	const [self] = hits(
		'<a href="/artikel" aria-hidden="true">Bild</a>',
		'zds/aria-hidden-focusable'
	);
	assert.equal(self.level, 'error');
	assert.match(self.suggestion ?? '', /tabindex="-1"/);
	const [around] = hits(
		'<div aria-hidden="true"><button type="button">Weiter</button></div>',
		'zds/aria-hidden-focusable'
	);
	assert.equal(around.level, 'warn');
	assert.match(around.suggestion ?? '', /inert/);
	for (const html of [
		'<a href="/artikel" aria-hidden="true" tabindex="-1">Bild</a>',
		'<div aria-hidden="true"><button type="button" disabled>Weiter</button></div>',
		'<div aria-hidden="true" hidden><a href="/x">x</a></div>',
		'<div aria-hidden="true" inert><a href="/x">x</a></div>',
		'<svg aria-hidden="true"><use href="#svg-close"></use></svg>',
		// Aufklapper: Der Bereich wird über sein CSS verborgen.
		'<button aria-controls="mehr" aria-expanded="false">Mehr</button><div id="mehr" aria-hidden="true"><a href="/x">x</a></div>',
		'<style>[aria-hidden="true"] { display: none }</style><div aria-hidden="true"><a href="/x">x</a></div>'
	])
		assert.deepEqual(hits(html, 'zds/aria-hidden-focusable'), [], html);
});

test('zds/input-label: Feld ohne Namen ist ein Fehler, nur Platzhalter eine Warnung', () => {
	const [none] = hits('<input type="email" id="mail">', 'zds/input-label');
	assert.equal(none.level, 'error');
	assert.match(none.suggestion ?? '', /<label for="mail">/);
	const [placeholder] = hits('<input type="search" placeholder="Suche">', 'zds/input-label');
	assert.equal(placeholder.level, 'warn');
	assert.match(placeholder.suggestion ?? '', /aria-label="Suche"/);
	assert.equal(hits('<select><option>A</option></select>', 'zds/input-label').length, 1);
	for (const html of [
		'<label for="a">Name</label><input id="a">',
		'<label>Name <input></label>',
		'<input aria-label="Suche">',
		'<span id="l">Menge</span><input aria-labelledby="l">',
		'<input type="hidden" name="t"><input type="submit" value="Los">',
		'<div aria-hidden="true"><input tabindex="-1" name="honig"></div>',
		// Das Feld der Input-Komponente meldet input/label, keine zweite Meldung.
		'<input class="z-input__field" id="x">',
		api.render('checkbox'),
		api.render('toggle')
	])
		assert.deepEqual(hits(html, 'zds/input-label'), [], html);
	assert.equal(hits('<input class="z-input__field" id="x">', 'input/label').length, 1);
});

test('zds/icon-color: Inline-Icon mit fester Farbe, Logos und Illustrationen still', () => {
	const [hit] = hits(
		'<svg width="24" height="24" viewBox="0 0 24 24"><path fill="#252525" d="M0 0h24v24H0z"/></svg>',
		'zds/icon-color'
	);
	assert.equal(hit.level, 'warn');
	assert.match(hit.suggestion ?? '', /currentColor/);
	assert.match(hit.suggestion ?? '', /#252525 ist var\(--z-ds-color-text-100\)/);
	assert.equal(
		hits('<svg viewBox="0 0 18 18"><path style="stroke: red" d=""/></svg>', 'zds/icon-color')
			.length,
		1
	);
	for (const html of [
		'<svg width="24" height="24"><path fill="currentColor" stroke="none" d=""/></svg>',
		'<svg width="224" height="34"><path fill="#b91109" d=""/></svg>',
		'<svg viewBox="0 0 200 34"><rect fill="#dfdfe1"/></svg>',
		'<svg class="header__logo" width="40" height="40"><path fill="#000" d=""/></svg>',
		'<svg width="24" height="24"><path fill="#f00"/><path fill="#0f0"/><path fill="#00f"/></svg>',
		'<svg><symbol id="svg-x"><path fill="#252525"/></symbol></svg>',
		'<svg width="24" height="24"><path fill="url(#verlauf)"/></svg>',
		// Ohne Maße ist nicht zu sagen, ob es ein Icon ist.
		'<svg><path fill="#252525"/></svg>'
	])
		assert.deepEqual(hits(html, 'zds/icon-color'), [], html);
});

test('Feste Werte: Vorschlag nennt den Token in den Worten des Codes, sonst die Nachbarn', () => {
	const suggestion = (/** @type {string} */ css, /** @type {string} */ rule) =>
		hits(css, rule, 'css')[0]?.suggestion ?? '';
	assert.equal(
		suggestion('.a { padding: 16px }', 'style/fixed-spacing'),
		'Gleicher Wert als Token: 16px ist var(--z-ds-space-16) (gleich viel: var(--z-ds-space-m)).'
	);
	assert.match(
		suggestion('.a { color: #252525 }', 'style/fixed-color'),
		/#252525 ist var\(--z-ds-color-text-100\)/
	);
	// Fast gleich: ein Hauch daneben, gleiche Rolle.
	assert.match(
		suggestion('.a { color: #262626 }', 'style/fixed-color'),
		/fast gleich: #262626 ≈ var\(--z-ds-color-text-100\) \(#252525\)/
	);
	// Weit weg: kein geratener Token.
	assert.equal(
		suggestion('.a { color: #3a7bd5 }', 'style/fixed-color'),
		'Den passenden Farb-Token wählen: zds tokens zeigt sie mit Zweck.'
	);
	assert.match(
		suggestion('.a { border-radius: 7px }', 'style/fixed-radius'),
		/Nächste Stufe: var\(--z-ds-border-radius-8\) \(8px, 1px mehr als 7px\)/
	);
	assert.match(
		suggestion('.a { margin: 40px }', 'style/fixed-spacing'),
		/40px liegt zwischen var\(--z-ds-space-32\) \(32px\) und var\(--z-ds-space-56\) \(56px\)/
	);
	assert.match(
		suggestion('.a { font-size: 15px }', 'style/fixed-font-size'),
		/zwischen var\(--z-ds-fontsize-14\).*var\(--z-ds-fontsize-16\)/
	);
	assert.match(
		suggestion('.a { padding: 2px }', 'style/fixed-spacing'),
		/kleiner als die kleinste Stufe var\(--z-ds-space-4\)/
	);
});

test('Neue Regeln stehen im Nachschlagen (reference.md), Meldungen mit Lösung', () => {
	const reference = referenceText({
		run: 'npx zds',
		name: '@zeitonline/zds',
		version: '0',
		components: [],
		templates: [],
		docs: [],
		rules: MARKUP_RULES,
		styleRules: STYLE_RULES,
		tokenCount: 0
	});
	for (const id of [
		'style/transition-all',
		'style/outline-none',
		'style/hover-media',
		'style/reduced-motion',
		'style/animation-on-state',
		'style/motion-duration',
		'zds/tabindex-positive',
		'zds/aria-hidden-focusable',
		'zds/input-label',
		'zds/icon-color'
	])
		assert.ok(reference.includes(`\`${id}\``), `${id} fehlt im Nachschlagen`);
	// Jede Meldung der neuen Regeln nennt, was stattdessen gilt.
	const html = page(
		'.a { transition: all 1s } .a:hover { transform: scale(2); animation: x 1s } button:focus { outline: none } @keyframes x { to { transform: none } }',
		'<div tabindex="1"></div><a href="/" aria-hidden="true">x</a><input><svg width="16" height="16"><path fill="#000"/></svg>'
	);
	const fresh = api
		.check(html)
		.findings.filter((f) =>
			/transition-all|outline-none|hover-media|reduced-motion|animation-on-state|motion-duration|tabindex-positive|aria-hidden-focusable|input-label|icon-color/.test(
				f.rule
			)
		);
	assert.equal(
		new Set(fresh.map((f) => f.rule)).size,
		10,
		JSON.stringify(fresh.map((f) => f.rule))
	);
	for (const f of fresh) assert.ok((f.suggestion ?? '').length > 20, `${f.rule} ohne Lösung`);
});
