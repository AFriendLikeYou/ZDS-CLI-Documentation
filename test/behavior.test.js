// @ts-check
// Bedienung der Bausteine (Feld behavior): Die Daten sind vollständig, und das Skript des Pakets
// (dist/behaviors.js) tut in Chrome, was dort steht. Die Browser-Fälle sind fest aus den Skripten
// abgeleitet, nicht aus behavior gelesen. Ohne Chrome oder ohne dist/ übersprungen.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as api from '../src/core/api.js';
import { findChrome } from '../src/core/inspect.js';
import { COMPONENTS } from '../src/core/registry.js';
import { leanJson } from '../src/mcp/lean.js';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const chrome = findChrome();
const skip = !chrome || !existsSync(join(DIST, 'behaviors.js'));

/** Wurzelklassen der Bausteine mit eigenem Skript. */
const scripted = [...COMPONENTS.values()].filter((e) => e.def.files.js).map((e) => e.def);

/**
 * Hat der Baustein Verhalten aus dem Paket? Eigenes Skript, oder sein Markup enthält einen
 * Baustein mit Skript (search-form enthält filter-menu, podcast-player den Audio Player).
 * @param {import('../src/core/types.js').ComponentDef} def
 */
function hasScript(def) {
	if (def.files.js) return true;
	const html = api.render(def.slug);
	return scripted.some((d) => new RegExp(`class="${d.root}[ "]`).test(html));
}

test('behavior: jeder Eintrag hat Auslöser, Wirkung und eine gültige Quelle', () => {
	let count = 0;
	for (const { def } of COMPONENTS.values()) {
		if (!def.behavior) continue;
		assert.ok(Array.isArray(def.behavior.entries), `${def.slug}: entries fehlt`);
		for (const b of def.behavior.entries) {
			count++;
			assert.ok(
				['paket', 'zeit.de', 'beides'].includes(b.source),
				`${def.slug}: Quelle ${b.source}`
			);
			assert.ok(b.trigger?.trim(), `${def.slug}: Eintrag ohne trigger`);
			assert.ok(b.effect?.trim(), `${def.slug}: „${b.trigger}“ ohne effect`);
			if (b.keys)
				assert.ok(
					b.keys.every((k) => typeof k === 'string' && k.length),
					def.slug
				);
			assert.doesNotMatch(`${b.trigger}${b.effect}`, /\|/, `${def.slug}: | bricht die Tabelle`);
		}
		for (const n of def.behavior.notHandled ?? []) assert.ok(n.trim(), def.slug);
	}
	assert.ok(count > 50, `nur ${count} Einträge`);
});

test('behavior: kein Baustein ohne Skript im Paket behauptet Verhalten des Pakets', () => {
	for (const { def } of COMPONENTS.values()) {
		const own = (def.behavior?.entries ?? []).filter((b) => b.source !== 'zeit.de');
		if (!hasScript(def))
			assert.equal(own.length, 0, `${def.slug}: source paket/beides ohne Skript im Paket`);
	}
	// Die Bausteine mit Skript, um die es geht, haben Einträge aus dem Paket.
	for (const slug of [
		'accordion',
		'popover',
		'audio-player',
		'carousel',
		'header',
		'date-picker',
		'filter-menu',
		'toast-message'
	])
		assert.ok(
			COMPONENTS.get(slug)?.def.behavior?.entries.some((b) => b.source !== 'zeit.de'),
			`${slug}: kein Eintrag aus dem Paket`
		);
});

test('behavior: zds component zeigt die Bedienung in Text, JSON und knapper MCP-Antwort', () => {
	const doc = api.componentDoc('header');
	assert.match(doc, /^## Bedienung$/m);
	assert.ok(doc.indexOf('## Bedienung') < doc.indexOf('## Barrierefreiheit'));
	assert.match(doc, /\| Taste Escape, ein Menü offen \| .* \| Escape \| Paket und zeit.de \|/);
	assert.match(doc, /\| Leertaste auf dem Knopf \| wie Klick \| Leertaste \| Paket und zeit.de \|/);
	assert.doesNotMatch(api.componentDoc('header', { detail: 'brief' }), /## Bedienung/);
	assert.match(api.componentDoc('stepper'), /Nicht abgedeckt:\n\n- Kein Skript im Paket/);
	assert.doesNotMatch(api.componentDoc('button'), /## Bedienung/);
	assert.match(api.componentDoc('box'), /Schließknopf \(dismissible\) tut nichts/);

	const data = /** @type {any} */ (api.component('accordion'));
	assert.equal(data.behavior, COMPONENTS.get('accordion')?.def.behavior);
	assert.equal(
		/** @type {any} */ (api.component('accordion', { detail: 'brief' })).behavior,
		undefined
	);

	const lean = JSON.parse(leanJson('zds_component', data, { slug: 'accordion' }) ?? '{}');
	assert.ok(lean.behavior.entries.every((/** @type {unknown} */ l) => typeof l === 'string'));
	assert.ok(
		lean.behavior.entries.includes(
			'Erster Klick, Markup ohne aria-controls → Inhalt bekommt eine id, der Knopf aria-controls darauf'
		)
	);
	assert.ok(
		lean.behavior.entries.some((/** @type {string} */ l) => l.startsWith('(nur zeit.de) '))
	);
	const full = JSON.parse(
		leanJson('zds_component', api.component('accordion', { detail: 'full' }), {
			slug: 'accordion',
			detail: 'full'
		}) ?? '{}'
	);
	assert.equal(full.behavior.entries[0].source, 'beides');
});

// ---------------------------------------------------------------------------------------------
// In Chrome: Seite mit den Bausteinen und dist/behaviors.js, die Fälle lösen Klick und Tasten aus
// und schreiben, was danach an Klassen und Attributen steht, als JSON ins DOM (--dump-dom).

const slides = Array.from(
	{ length: 6 },
	(_, i) => `<div style="flex:none;width:400px;height:80px">Folie ${i + 1}</div>`
).join('');

const body = [
	api.render('header'),
	'<main id="main">',
	api.render('accordion'),
	api.render('filter-menu', { id: 'fm-a' }),
	api.render('filter-menu', { id: 'fm-b', label: 'Typ eingrenzen' }),
	api.render('popover'),
	api.render('date-picker'),
	api.render('carousel').replace(/<!-- Inhalt:[^>]*-->/, slides),
	api.render('audio-player'),
	api.render('audio-player'),
	api
		.render('carousel')
		.replace(/<!-- Inhalt:[^>]*-->/, slides.slice(0, slides.indexOf('</div>') + 6)),
	api.render('follow-button'),
	'<p id="outside">Daneben</p>',
	'<button type="button" id="outside-button">Daneben</button>',
	// Höhe zum Scrollen für den klebenden Kopf.
	'<div style="height:4000px"></div>',
	'</main>'
].join('\n');

// Läuft im Browser. Jeder Fall gibt ein Objekt mit dem Beobachteten zurück; Fehler landen als error.
const SCENARIOS = String.raw`
const wait = (ms = 30) => new Promise((ok) => setTimeout(ok, ms));
const $ = (s) => document.querySelector(s);
const key = (k, target = document.activeElement || document.body) =>
	target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
const focused = () => document.activeElement?.className || document.activeElement?.tagName;
// Die Breite für das Popover vorgeben: Der Fall öffnet als Sprechblase (wie bei 1280 px), dann als
// Blatt, und löst den Wechsel über 48em aus, den headless Chrome ohne Frames nicht meldet.
const realMatchMedia = window.matchMedia.bind(window);
const fakeWide = { matches: true, listeners: [], addEventListener(type, fn) { this.listeners.push(fn); } };
window.matchMedia = (q) => (q === '(min-width: 48em)' ? fakeWide : realMatchMedia(q));
// scroll feuert headless ohne Frames nicht von selbst: scrollen, Ereignis auslösen, Entprellung abwarten.
const scrollTo = async (y) => { window.scrollTo({ top: y, behavior: 'instant' }); document.dispatchEvent(new Event('scroll')); await wait(80); };
const cases = {
	async accordion() {
		const root = $('.z-accordion'), btn = $('.z-accordion__button');
		btn.removeAttribute('aria-controls');
		btn.click();
		const open = { active: root.classList.contains('is-active'), expanded: btn.getAttribute('aria-expanded'), controls: btn.getAttribute('aria-controls'), contentId: $('.z-accordion__content').id };
		btn.click();
		return { open, closed: { active: root.classList.contains('is-active'), expanded: btn.getAttribute('aria-expanded') }, htmlJs: document.documentElement.classList.contains('js') };
	},
	async header() {
		const main = $('.z-header__button--main'), account = $('.z-header__button--account');
		const menu = document.getElementById(main.getAttribute('aria-controls'));
		const acc = document.getElementById(account.getAttribute('aria-controls'));
		const header = $('.z-header');
		main.click();
		const opened = { expanded: main.getAttribute('aria-expanded'), hidden: menu.getAttribute('aria-hidden'), dataOpen: header.getAttribute('data-open'), navHeight: header.style.getPropertyValue('--nav-height'), hash: location.hash };
		account.click();
		const switched = { main: main.getAttribute('aria-expanded'), menuHidden: menu.getAttribute('aria-hidden'), account: account.getAttribute('aria-expanded'), accHidden: acc.getAttribute('aria-hidden') };
		document.body.focus();
		key('Escape', document.body);
		const escaped = { account: account.getAttribute('aria-expanded'), accHidden: acc.getAttribute('aria-hidden'), dataOpen: header.getAttribute('data-open'), focusOnAccount: document.activeElement === account };
		main.click();
		$('#outside').click();
		return { opened, switched, escaped, outside: { main: main.getAttribute('aria-expanded'), hidden: menu.getAttribute('aria-hidden') } };
	},
	async headerKeys() {
		const main = $('.z-header__button--main'), account = $('.z-header__button--account');
		const menu = document.getElementById(main.getAttribute('aria-controls'));
		const html = document.documentElement;
		const before = html.classList.contains('no-scroll');
		main.focus();
		key(' ', main);
		const space = { expanded: main.getAttribute('aria-expanded'), noScroll: html.classList.contains('no-scroll') };
		menu.querySelector('a').focus();
		$('#outside-button').focus();
		const blurred = { expanded: main.getAttribute('aria-expanded'), hidden: menu.getAttribute('aria-hidden'), noScroll: html.classList.contains('no-scroll') };
		account.focus();
		key('Enter', account);
		const enter = account.getAttribute('aria-expanded');
		key('Escape', account);
		return { before, space, blurred, enter, afterEscape: { account: account.getAttribute('aria-expanded'), noScroll: html.classList.contains('no-scroll') } };
	},
	async sticky() {
		const header = $('.z-header');
		const start = header.dataset.sticky;
		const padding = document.documentElement.style.scrollPaddingTop;
		await scrollTo(1500);
		const below = { sticky: header.dataset.sticky, go: header.dataset.go ?? null };
		await scrollTo(1600);
		const down = header.dataset.go;
		await scrollTo(1550);
		const up = header.dataset.go;
		await scrollTo(1700);
		const downAgain = header.dataset.go;
		$('.z-header__button--main').focus();
		const focusShows = header.dataset.go;
		$('#outside-button').focus();
		await scrollTo(0);
		return { start, padding, below, down, up, downAgain, focusShows, top: { sticky: header.dataset.sticky, go: header.dataset.go ?? null } };
	},
	async colorScheme() {
		const toggle = $('[data-color-scheme-toggle]');
		const html = document.documentElement;
		const dark = toggle.querySelector('button[value="dark"]');
		dark.click();
		const clicked = { dark: html.classList.contains('color-scheme-dark'), light: html.classList.contains('color-scheme-light'), stored: localStorage.getItem('color-scheme'), pressed: [...toggle.querySelectorAll('button')].map((b) => b.getAttribute('aria-pressed')), active: dark.parentElement.classList.contains('z-button-group__item--active') };
		// Neu laden (im iframe, gleicher Speicher) mit #<Menü-id> in der Adresse.
		const menuId = $('.z-header__button--main').getAttribute('aria-controls');
		const frame = document.createElement('iframe');
		frame.style.cssText = 'width:1280px;height:600px';
		const loaded = new Promise((ok) => frame.addEventListener('load', ok));
		frame.src = '/#' + menuId;
		document.body.append(frame);
		await loaded;
		await wait(200);
		const doc = frame.contentDocument, fmain = doc.querySelector('.z-header__button--main');
		const reloaded = { dark: doc.documentElement.classList.contains('color-scheme-dark'), pressed: doc.querySelector('[data-color-scheme-toggle] button[value="dark"]').getAttribute('aria-pressed'), menu: fmain.getAttribute('aria-expanded'), focus: doc.activeElement === fmain, hash: frame.contentWindow.location.hash };
		frame.remove();
		toggle.querySelector('button[value=""]').click();
		return { clicked, reloaded, auto: { classes: [...html.classList].filter((c) => c.startsWith('color-scheme')), stored: localStorage.getItem('color-scheme'), pressed: toggle.querySelector('button[value=""]').getAttribute('aria-pressed') } };
	},
	async follow() {
		const button = $('.z-follow-button');
		const events = [];
		button.addEventListener('z-follow-change', (e) => events.push(e.detail.following));
		button.click();
		const on = { pressed: button.getAttribute('aria-pressed'), followed: button.classList.contains('z-follow-button--followed'), text: button.textContent };
		button.click();
		return { on, off: { pressed: button.getAttribute('aria-pressed'), followed: button.classList.contains('z-follow-button--followed'), text: button.textContent }, events };
	},
	async filterMenu() {
		const [a, b] = document.querySelectorAll('.z-filter-menu');
		const ba = a.querySelector('.z-filter-menu__button'), bb = b.querySelector('.z-filter-menu__button');
		ba.click();
		const opened = { open: a.classList.contains('z-filter-menu--open'), expanded: ba.getAttribute('aria-expanded') };
		bb.click();
		const switched = { a: a.classList.contains('z-filter-menu--open'), aExpanded: ba.getAttribute('aria-expanded'), b: b.classList.contains('z-filter-menu--open') };
		b.querySelector('input').click();
		const insideStillOpen = b.classList.contains('z-filter-menu--open');
		document.body.focus();
		key('Escape', document.body);
		const escaped = { b: b.classList.contains('z-filter-menu--open'), expanded: bb.getAttribute('aria-expanded'), focusOnButton: document.activeElement === bb };
		ba.click();
		$('#outside').click();
		return { opened, switched, insideStillOpen, escaped, outside: a.classList.contains('z-filter-menu--open') };
	},
	async popover() {
		const trigger = $('.z-popover__trigger'), dialog = $('.z-popover__modal');
		trigger.click();
		const opened = { open: dialog.open, modal: dialog.matches(':modal'), expanded: trigger.getAttribute('aria-expanded'), focusInside: dialog.contains(document.activeElement) && !document.activeElement.matches('.z-popover__close-button') };
		key('Escape', document.body);
		const escaped = { open: dialog.open };
		trigger.click();
		const reopened = dialog.open;
		trigger.click();
		return { opened, escaped, reopened, toggledClosed: !dialog.open };
	},
	async popoverSheet() {
		const trigger = $('.z-popover__trigger'), dialog = $('.z-popover__modal');
		fakeWide.matches = false;
		trigger.click();
		const opened = { modal: dialog.matches(':modal'), noScroll: document.documentElement.classList.contains('no-scroll') };
		fakeWide.matches = true;
		fakeWide.listeners.forEach((fn) => fn(new Event('change')));
		return { opened, listeners: fakeWide.listeners.length, afterChange: { open: dialog.open, noScroll: document.documentElement.classList.contains('no-scroll') } };
	},
	async datePicker() {
		const root = $('.z-date-picker'), trigger = root.querySelector(':scope > .z-date-picker__selector'), dialog = root.querySelector('dialog');
		trigger.click();
		const opened = { open: dialog.open, modal: dialog.matches(':modal'), expanded: trigger.getAttribute('aria-expanded') };
		const year = [...root.querySelectorAll('.z-date-picker__year[value]')].find((y) => !y.disabled && y.value !== trigger.value);
		year.click();
		const others = [...root.querySelectorAll('.z-date-picker__year[aria-pressed="true"]')].map((y) => y.value);
		const marked = { value: year.value, pressed: year.getAttribute('aria-pressed'), active: year.classList.contains('z-text-button--active'), bold: year.classList.contains('z-date-picker__year--active'), pressedYears: others };
		root.querySelector('.z-date-picker__header .z-date-picker__selector').click();
		const closedByHeader = !dialog.open;
		trigger.click();
		const reopened = dialog.open;
		dialog.click();
		return { opened, marked, closedByHeader, reopened, closedByBackdrop: !dialog.open };
	},
	async carousel() {
		const root = $('.z-carousel'), row = root.querySelector('.z-carousel__scroll-container');
		row.style.scrollBehavior = 'auto';
		const prev = root.querySelector('.z-carousel__direction-button--previous'), next = root.querySelector('.z-carousel__direction-button--next');
		// Sichtbarkeit vor dem Blättern: Der IntersectionObserver meldet headless ohne Frames nicht
		// verlässlich jeden Scrollschritt, beim Laden aber den Ausgangszustand.
		const slidesNow = [...row.children];
		const inert = { first: [slidesNow[0].hasAttribute('inert'), slidesNow[0].getAttribute('aria-hidden')], last: [slidesNow.at(-1).hasAttribute('inert'), slidesNow.at(-1).getAttribute('aria-hidden')], controlsHidden: root.querySelector('.z-carousel__slide-control-wrapper').hidden, singleControlsHidden: document.querySelectorAll('.z-carousel')[1].querySelector('.z-carousel__slide-control-wrapper').hidden };
		const start = { atStart: root.classList.contains('z-carousel--at-start'), atEnd: root.classList.contains('z-carousel--at-end'), prevDisabled: prev.disabled, nextDisabled: next.disabled, overflow: row.scrollWidth > row.clientWidth };
		next.click();
		await wait(200);
		// Headless mit virtueller Zeit malt keine Frames, das scroll-Ereignis bleibt aus: selbst auslösen.
		row.dispatchEvent(new Event('scroll'));
		const moved = { scrollLeft: Math.round(row.scrollLeft), slide: row.firstElementChild.offsetWidth + (parseFloat(getComputedStyle(row).columnGap) || 0), atStart: root.classList.contains('z-carousel--at-start'), prevDisabled: prev.disabled };
		row.scrollLeft = row.scrollWidth;
		await wait(200);
		// Headless mit virtueller Zeit malt keine Frames, das scroll-Ereignis bleibt aus: selbst auslösen.
		row.dispatchEvent(new Event('scroll'));
		return { start, moved, end: { atEnd: root.classList.contains('z-carousel--at-end'), nextDisabled: next.disabled }, inert };
	},
	async audio() {
		const player = $('.z-audio-player');
		player.querySelector('.z-audio-player__trigger').click();
		const after = { trigger: !!player.querySelector('.z-audio-player__trigger'), controls: !!player.querySelector('.z-audio-player__controls'), slider: player.querySelector('.z-audio-player__progress')?.getAttribute('role'), state: player.dataset.state, src: player.querySelector('audio').getAttribute('src'), focusOnButton: document.activeElement === player.querySelector('.z-audio-player__button') };
		const rate = player.querySelector('.z-audio-player__playbackrate');
		rate.click();
		// Nur einer spielt: Player 1 „spielt“ (headless ohne Ton vorgetäuscht), Player 2 startet.
		const [a, b] = [...document.querySelectorAll('.z-audio-player audio')];
		let pausedA = false, pausedB = false;
		Object.defineProperty(a, 'paused', { configurable: true, get: () => pausedA });
		a.pause = () => (pausedA = true);
		b.pause = () => (pausedB = true);
		b.dispatchEvent(new Event('play'));
		return { after, rate: { text: rate.textContent, label: rate.getAttribute('aria-label'), value: player.querySelector('audio').playbackRate }, onlyOne: { pausedA, pausedB } };
	},
	async toast() {
		const { showToastMessage } = await import('/dist/components/toast-message/toast-message.js');
		const before = document.createElement('button');
		before.textContent = 'Auslöser';
		document.body.append(before);
		before.focus();
		const holder = document.createElement('div');
		holder.innerHTML = ${JSON.stringify(api.render('toast-message'))};
		const el = holder.firstElementChild;
		showToastMessage(el);
		await wait(50);
		const shown = { open: el.matches(':popover-open'), live: document.querySelector('.z-notification-live-region')?.getAttribute('aria-live'), said: document.querySelector('.z-notification-live-region')?.textContent };
		el.querySelector('.z-notification__close-btn').focus();
		el.querySelector('.z-notification__close-btn').click();
		const closed = { connected: el.isConnected, focusBack: document.activeElement === before };
		const make = (html) => { holder.innerHTML = html; return holder.firstElementChild; };
		const four = [0, 1, 2, 3].map(() => make(${JSON.stringify(api.render('toast-message'))}));
		four.forEach((t) => showToastMessage(t));
		const stack = { open: four.map((t) => t.isConnected && t.matches(':popover-open')), offset: four[1].style.translate };
		four.forEach((t) => t.querySelector('.z-notification__close-btn').click());
		showToastMessage(make(${JSON.stringify(api.render('toast-message', { type: 'error' }))}));
		const alert = document.querySelector('.z-notification-live-region--assertive');
		return { shown, closed, stack, assertive: { live: alert?.getAttribute('aria-live'), role: alert?.getAttribute('role'), polite: document.querySelector('.z-notification-live-region')?.getAttribute('aria-live') } };
	}
};
const out = {};
for (const [name, run] of Object.entries(cases)) {
	try { out[name] = await run(); } catch (e) { out[name] = { error: String(e && e.stack || e) }; }
}
const pre = document.createElement('pre');
pre.id = 'behavior-result';
pre.textContent = encodeURIComponent(JSON.stringify(out));
document.body.append(pre);
`;

const page = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/dist/tokens.css"><link rel="stylesheet" href="/dist/zds.css"></head><body>${body}<script type="module">await import('/dist/behaviors.js');if (window === top) {${SCENARIOS}}</script></body></html>`;

const TYPES = {
	'.js': 'text/javascript',
	'.css': 'text/css',
	'.json': 'application/json',
	'.svg': 'image/svg+xml'
};

/** Seite in Chrome öffnen, DOM nach den Fällen zurückgeben. */
async function runInChrome() {
	const server = createServer((req, res) => {
		const path = decodeURIComponent((req.url ?? '/').split('?')[0]);
		if (path === '/') {
			res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
			return res.end(page);
		}
		const file = normalize(join(DIST, path.replace(/^\/dist\//, '')));
		if (!path.startsWith('/dist/') || !file.startsWith(DIST) || !existsSync(file)) {
			res.writeHead(404);
			return res.end();
		}
		res.writeHead(200, {
			'content-type':
				TYPES[/** @type {keyof typeof TYPES} */ (extname(file))] ?? 'application/octet-stream'
		});
		res.end(readFileSync(file));
	});
	await new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(undefined)));
	const address = server.address();
	const port = typeof address === 'object' && address ? address.port : 0;
	const profile = mkdtempSync(join(tmpdir(), 'zds-behavior-'));
	try {
		return await new Promise((ok) => {
			let out = '';
			const child = spawn(
				/** @type {string} */ (chrome),
				[
					'--headless=new',
					'--disable-gpu',
					'--no-first-run',
					`--user-data-dir=${profile}`,
					'--virtual-time-budget=5000',
					'--window-size=1280,900',
					...(process.getuid?.() === 0 ? ['--no-sandbox'] : []),
					'--dump-dom',
					`http://127.0.0.1:${port}/`
				],
				{ stdio: ['ignore', 'pipe', 'ignore'] }
			);
			const timer = setTimeout(() => child.kill(), 60000);
			child.stdout.on('data', (d) => (out += d));
			child.on('exit', () => {
				clearTimeout(timer);
				ok(out);
			});
		});
	} finally {
		server.close();
		rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
	}
}

test(
	'behavior: das Skript des Pakets tut in Chrome, was behavior sagt (nur mit Chrome)',
	{ skip },
	async () => {
		const dom = await runInChrome();
		const raw = /<pre id="behavior-result">([^<]*)<\/pre>/.exec(dom)?.[1];
		assert.ok(raw, 'kein Ergebnis im DOM (Skript abgebrochen?)');
		const r = JSON.parse(decodeURIComponent(raw));
		for (const [name, value] of Object.entries(r))
			assert.equal(value?.error, undefined, `${name}: ${value?.error}`);

		// Accordion: Klick schaltet Klasse und aria-expanded gemeinsam, aria-controls wird nachgetragen.
		assert.deepEqual(r.accordion.open, {
			active: true,
			expanded: 'true',
			controls: r.accordion.open.contentId,
			contentId: r.accordion.open.contentId
		});
		assert.ok(r.accordion.open.contentId);
		assert.deepEqual(r.accordion.closed, { active: false, expanded: 'false' });
		assert.equal(r.accordion.htmlJs, true);

		// Header: Menü auf, das andere zu, Escape mit Fokus zurück, Klick daneben schließt.
		assert.equal(r.header.opened.expanded, 'true');
		assert.equal(r.header.opened.hidden, 'false');
		assert.equal(r.header.opened.dataOpen, 'true');
		assert.match(r.header.opened.navHeight, /^\d+px$/);
		assert.equal(r.header.opened.hash, '', 'Sprung zum Anker nicht unterdrückt');
		assert.deepEqual(r.header.switched, {
			main: 'false',
			menuHidden: 'true',
			account: 'true',
			accHidden: 'false'
		});
		assert.deepEqual(r.header.escaped, {
			account: 'false',
			accHidden: 'true',
			dataOpen: 'false',
			focusOnAccount: true
		});
		assert.deepEqual(r.header.outside, { main: 'false', hidden: 'true' });

		// Header wie zeit.de: Leertaste und Enter auf dem Knopf (<a role="button">) öffnen, no-scroll am
		// <html> solange offen; Fokus verlässt das Menü → zu.
		assert.equal(r.headerKeys.before, false);
		assert.deepEqual(r.headerKeys.space, { expanded: 'true', noScroll: true });
		assert.deepEqual(r.headerKeys.blurred, { expanded: 'false', hidden: 'true', noScroll: false });
		assert.equal(r.headerKeys.enter, 'true');
		assert.deepEqual(r.headerKeys.afterEscape, { account: 'false', noScroll: false });

		// Klebender Kopf (Schwellen aus 3948.js): unterhalb data-sticky, runter out, hoch in, oben weg.
		// Fokus im ausgeblendeten Kopf blendet ihn ein (Paket, über zeit.de hinaus).
		assert.equal(r.sticky.start, 'false');
		assert.match(r.sticky.padding, /^\d+(\.\d+)?px$/);
		assert.deepEqual(r.sticky.below, { sticky: 'true', go: null });
		assert.equal(r.sticky.down, 'out');
		assert.equal(r.sticky.up, 'in');
		assert.equal(r.sticky.downAgain, 'out');
		assert.equal(r.sticky.focusShows, 'in');
		assert.deepEqual(r.sticky.top, { sticky: 'false', go: null });

		// Erscheinungsbild: Klasse am <html>, localStorage, aria-pressed; nach dem Laden wiederhergestellt;
		// #<Menü-id> in der Adresse öffnet das Menü, fokussiert den Knopf und verschwindet.
		assert.deepEqual(r.colorScheme.clicked, {
			dark: true,
			light: false,
			stored: 'dark',
			pressed: ['false', 'false', 'true'],
			active: true
		});
		assert.deepEqual(r.colorScheme.reloaded, {
			dark: true,
			pressed: 'true',
			menu: 'true',
			focus: true,
			hash: ''
		});
		assert.deepEqual(r.colorScheme.auto, { classes: [], stored: null, pressed: 'true' });

		// Folgen: aria-pressed, Klasse, Text und Ereignis hin und zurück.
		assert.deepEqual(r.follow.on, { pressed: 'true', followed: true, text: 'Gefolgt' });
		assert.deepEqual(r.follow.off, { pressed: 'false', followed: false, text: 'Podcast folgen' });
		assert.deepEqual(r.follow.events, [true, false]);

		// Filter Menu: eine Liste offen, Klick darin hält sie offen, Escape schließt mit Fokus zurück.
		assert.deepEqual(r.filterMenu.opened, { open: true, expanded: 'true' });
		assert.deepEqual(r.filterMenu.switched, { a: false, aExpanded: 'false', b: true });
		assert.equal(r.filterMenu.insideStillOpen, true);
		assert.deepEqual(r.filterMenu.escaped, { b: false, expanded: 'false', focusOnButton: true });
		assert.equal(r.filterMenu.outside, false);

		// Popover bei 1280 px: Sprechblase (nicht modal), Fokus darin; Escape und zweiter Klick schließen.
		// Nicht geprüft: aria-expanded="false" und Fokus zurück nach dem Schließen hängen am close-Ereignis
		// des <dialog>, das headless Chrome mit virtueller Zeit nicht feuert.
		assert.deepEqual(r.popover.opened, {
			open: true,
			modal: false,
			expanded: 'true',
			focusInside: true
		});
		assert.deepEqual(r.popover.escaped, { open: false });
		assert.equal(r.popover.reopened, true);
		assert.equal(r.popover.toggledClosed, true);
		// Blatt: no-scroll am <html>; Wechsel über 48em schließt (matchMedia vorgetäuscht, s. o.).
		assert.deepEqual(r.popoverSheet.opened, { modal: true, noScroll: true });
		assert.equal(r.popoverSheet.listeners, 1);
		assert.deepEqual(r.popoverSheet.afterChange, { open: false, noScroll: false });

		// Jahrgangswahl: modal offen, aria-expanded, Jahr vormerken; Kopf schließt. (Übernehmen und Fokus
		// zurück laufen über close: nicht geprüft, siehe oben.)
		assert.deepEqual(r.datePicker.opened, { open: true, modal: true, expanded: 'true' });
		assert.equal(r.datePicker.marked.pressed, 'true');
		assert.equal(r.datePicker.marked.active, true);
		assert.equal(r.datePicker.marked.bold, true);
		assert.deepEqual(r.datePicker.marked.pressedYears, [r.datePicker.marked.value]);
		assert.equal(r.datePicker.closedByHeader, true);
		assert.equal(r.datePicker.reopened, true);
		assert.equal(r.datePicker.closedByBackdrop, true, 'Klick auf den Hintergrund schließt nicht');

		// Karussell: am Anfang gesperrt, „Weiter“ scrollt eine Folie samt Abstand, am Ende gesperrt.
		assert.equal(r.carousel.start.overflow, true, 'Reihe läuft nicht über, Fall sagt nichts');
		assert.deepEqual(
			{ ...r.carousel.start, overflow: undefined },
			{ atStart: true, atEnd: false, prevDisabled: true, nextDisabled: false, overflow: undefined }
		);
		assert.ok(
			Math.abs(r.carousel.moved.scrollLeft - r.carousel.moved.slide) <= 1,
			JSON.stringify(r.carousel.moved)
		);
		assert.equal(r.carousel.moved.atStart, false);
		assert.equal(r.carousel.moved.prevDisabled, false);
		assert.deepEqual(r.carousel.end, { atEnd: true, nextDisabled: true });
		// Unsichtbare Folien inert und aria-hidden; Knöpfe weg, wenn alle Folien sichtbar sind.
		assert.deepEqual(r.carousel.inert, {
			first: [false, 'false'],
			last: [true, 'true'],
			controlsHidden: false,
			singleControlsHidden: true
		});

		// Audio Player: Abspielknopf weg, Bedienung mit Slider da, Quelle aus data-src, Fokus auf dem Knopf.
		assert.equal(r.audio.after.trigger, false);
		assert.equal(r.audio.after.controls, true);
		assert.equal(r.audio.after.slider, 'slider');
		assert.ok(r.audio.after.src, 'Quelle nicht aus data-src gesetzt');
		assert.ok(['loading', 'paused'].includes(r.audio.after.state), r.audio.after.state);
		assert.equal(r.audio.after.focusOnButton, true);
		assert.deepEqual(r.audio.rate, { text: '1,25×', label: 'Geschwindigkeit 1,25×', value: 1.25 });
		// Startet ein Player, pausiert der andere (nicht er selbst).
		assert.deepEqual(r.audio.onlyOne, { pausedA: true, pausedB: false });

		// Toast: gezeigt und angesagt; Kreuz schließt, entfernt und gibt den Fokus zurück.
		assert.equal(r.toast.shown.open, true);
		assert.equal(r.toast.shown.live, 'polite');
		// Den Text setzt das Skript im nächsten Frame (requestAnimationFrame); headless ohne Frames bleibt er leer.
		assert.ok(['', 'Zur Merkliste hinzugefügt'].includes(r.toast.shown.said), r.toast.shown.said);
		assert.deepEqual(r.toast.closed, { connected: false, focusBack: true });
		// Höchstens drei: die vierte verdrängt die älteste; ältere rücken vom Rand weg.
		assert.deepEqual(r.toast.stack.open, [false, true, true, true]);
		assert.match(r.toast.stack.offset, /^0px -\d+(\.\d+)?px$/);
		// Fehler über eine eigene Region mit role="alert", assertive; die höfliche bleibt.
		assert.deepEqual(r.toast.assertive, { live: 'assertive', role: 'alert', polite: 'polite' });
	}
);

test('Bedienung kurz: zds component --behavior nennt Paket, nur zeit.de und Lücken; Bausteine ohne Skript bekommen einen Satz', async () => {
	const api = await import('../src/core/api.js');
	const text = api.behaviorDoc('accordion');
	assert.match(text, /^accordion: Bedienung/);
	assert.match(text, /Tasten: Enter, Leertaste/);
	assert.match(text, /Nur auf zeit\.de, im Paket nicht:/);
	assert.match(api.behaviorDoc('pager'), /keine Bedienung beschrieben/);
});

test('Bauplan: --repeat ändert die Anzahl gleicher Bausteine und zählt die Platzhalter weiter', async () => {
	const api = await import('../src/core/api.js');
	const count = (/** @type {any} */ plan) =>
		(JSON.stringify(plan).match(/"slug":"teaser"/g) ?? []).length;
	const more = api.templatePlan('series');
	assert.equal(count(more), 5);
	assert.equal(api.repeatInPlan(more, 'teaser', 7), true);
	assert.equal(count(more), 7);
	assert.match(JSON.stringify(more), /\[Titel 7[:\]]/);
	const fewer = api.templatePlan('series');
	api.repeatInPlan(fewer, 'teaser', 3);
	assert.equal(count(fewer), 3);
	assert.equal(api.repeatInPlan(api.templatePlan('series'), 'pager', 2), false);
	assert.deepEqual(
		api.check(api.renderPlan(more)).findings.filter((f) => f.level === 'error'),
		[]
	);
});
