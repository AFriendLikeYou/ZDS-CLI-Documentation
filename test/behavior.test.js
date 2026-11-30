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
	assert.match(doc, /\| Leertaste auf dem Knopf \| wie Klick \| Leertaste \| nur zeit.de \|/);
	assert.doesNotMatch(api.componentDoc('header', { detail: 'brief' }), /## Bedienung/);
	assert.match(api.componentDoc('stepper'), /Nicht abgedeckt:\n\n- Kein Skript im Paket/);
	assert.doesNotMatch(api.componentDoc('box'), /## Bedienung/);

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
	'<p id="outside">Daneben</p>',
	'</main>'
].join('\n');

// Läuft im Browser. Jeder Fall gibt ein Objekt mit dem Beobachteten zurück; Fehler landen als error.
const SCENARIOS = String.raw`
const wait = (ms = 30) => new Promise((ok) => setTimeout(ok, ms));
const $ = (s) => document.querySelector(s);
const key = (k, target = document.activeElement || document.body) =>
	target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
const focused = () => document.activeElement?.className || document.activeElement?.tagName;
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
	async datePicker() {
		const root = $('.z-date-picker'), trigger = root.querySelector(':scope > .z-date-picker__selector'), dialog = root.querySelector('dialog');
		trigger.click();
		const opened = { open: dialog.open, modal: dialog.matches(':modal'), expanded: trigger.getAttribute('aria-expanded') };
		const year = [...root.querySelectorAll('.z-date-picker__year[value]')].find((y) => !y.disabled && y.value !== trigger.value);
		year.click();
		const others = [...root.querySelectorAll('.z-date-picker__year[aria-pressed="true"]')].map((y) => y.value);
		const marked = { value: year.value, pressed: year.getAttribute('aria-pressed'), active: year.classList.contains('z-text-button--active'), bold: year.classList.contains('z-date-picker__year--active'), pressedYears: others };
		root.querySelector('.z-date-picker__header .z-date-picker__selector').click();
		return { opened, marked, closedByHeader: !dialog.open };
	},
	async carousel() {
		const root = $('.z-carousel'), row = root.querySelector('.z-carousel__scroll-container');
		row.style.scrollBehavior = 'auto';
		const prev = root.querySelector('.z-carousel__direction-button--previous'), next = root.querySelector('.z-carousel__direction-button--next');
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
		return { start, moved, end: { atEnd: root.classList.contains('z-carousel--at-end'), nextDisabled: next.disabled } };
	},
	async audio() {
		const player = $('.z-audio-player');
		player.querySelector('.z-audio-player__trigger').click();
		const after = { trigger: !!player.querySelector('.z-audio-player__trigger'), controls: !!player.querySelector('.z-audio-player__controls'), slider: player.querySelector('.z-audio-player__progress')?.getAttribute('role'), state: player.dataset.state, src: player.querySelector('audio').getAttribute('src'), focusOnButton: document.activeElement === player.querySelector('.z-audio-player__button') };
		const rate = player.querySelector('.z-audio-player__playbackrate');
		rate.click();
		return { after, rate: { text: rate.textContent, label: rate.getAttribute('aria-label'), value: player.querySelector('audio').playbackRate } };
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
		return { shown, closed: { connected: el.isConnected, focusBack: document.activeElement === before } };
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

const page = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/dist/tokens.css"><link rel="stylesheet" href="/dist/zds.css"></head><body>${body}<script type="module">await import('/dist/behaviors.js');${SCENARIOS}</script></body></html>`;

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

		// Jahrgangswahl: modal offen, aria-expanded, Jahr vormerken; Kopf schließt. (Übernehmen und Fokus
		// zurück laufen über close: nicht geprüft, siehe oben.)
		assert.deepEqual(r.datePicker.opened, { open: true, modal: true, expanded: 'true' });
		assert.equal(r.datePicker.marked.pressed, 'true');
		assert.equal(r.datePicker.marked.active, true);
		assert.equal(r.datePicker.marked.bold, true);
		assert.deepEqual(r.datePicker.marked.pressedYears, [r.datePicker.marked.value]);
		assert.equal(r.datePicker.closedByHeader, true);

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

		// Audio Player: Abspielknopf weg, Bedienung mit Slider da, Quelle aus data-src, Fokus auf dem Knopf.
		assert.equal(r.audio.after.trigger, false);
		assert.equal(r.audio.after.controls, true);
		assert.equal(r.audio.after.slider, 'slider');
		assert.ok(r.audio.after.src, 'Quelle nicht aus data-src gesetzt');
		assert.ok(['loading', 'paused'].includes(r.audio.after.state), r.audio.after.state);
		assert.equal(r.audio.after.focusOnButton, true);
		assert.deepEqual(r.audio.rate, { text: '1,25×', label: 'Geschwindigkeit 1,25×', value: 1.25 });

		// Toast: gezeigt und angesagt; Kreuz schließt, entfernt und gibt den Fokus zurück.
		assert.equal(r.toast.shown.open, true);
		assert.equal(r.toast.shown.live, 'polite');
		// Den Text setzt das Skript im nächsten Frame (requestAnimationFrame); headless ohne Frames bleibt er leer.
		assert.ok(['', 'Zur Merkliste hinzugefügt'].includes(r.toast.shown.said), r.toast.shown.said);
		assert.deepEqual(r.toast.closed, { connected: false, focusBack: true });
	}
);
