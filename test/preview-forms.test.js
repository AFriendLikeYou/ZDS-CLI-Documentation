// @ts-check
// Formulare im Prototyp (zds_preview): Die Vorschau prüft beim Absenden wie echt (required,
// type=email, minlength, pattern), zeigt den Fehlerzustand der Bausteine und wechselt erst danach
// die Seite. Der Browser-Fall lädt die Bühne (preview-stage.js) wie die App in ein srcdoc-iframe.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import * as api from '../src/core/api.js';
import { findChrome } from '../src/core/inspect.js';
import { PREVIEW_TOOLS } from '../src/mcp/preview.js';

const stage = readFileSync(new URL('../src/mcp/preview-stage.js', import.meta.url), 'utf8');
const dist = (/** @type {string} */ f) => new URL(`../dist/${f}`, import.meta.url);
const chrome = findChrome();
const skip = !chrome || !existsSync(dist('zds.css'));

test('Formulare: die Bühne prüft beim Absenden mit dem Markup der Bausteine', () => {
	for (const part of [
		'el.validity',
		'data-zds-error',
		'z-checkbox__error',
		'z-newsletter-signup__error',
		"'aria-invalid'",
		'Bitte ausfüllen.',
		'Bitte bestätigen.',
		'Bitte eine vollständige E-Mail-Adresse eingeben.'
	])
		assert.ok(stage.includes(part), `preview-stage.js: ${part} fehlt`);
	// Absenden wird immer abgefangen, der Prototyp sendet nichts
	assert.match(stage, /'submit',[\s\S]{0,120}e\.preventDefault\(\)/);
	const html = PREVIEW_TOOLS[0].inputSchema.properties.html.description;
	assert.match(html, /data-zds-error/);
	assert.match(html, /required/);
});

const form = (/** @type {string} */ id, /** @type {string} */ extra) =>
	[
		`<form id="${id}" action="#senden" method="post">`,
		api.render('input', {
			id: `${id}-mail`,
			label: 'E-Mail-Adresse',
			type: 'email',
			required: true
		}),
		api.render('checkbox', { label: 'Ich akzeptiere die AGB.', required: true }),
		extra,
		'</form>'
	].join('\n');

const markup = [
	form(
		'a',
		'<button type="submit" class="z-button z-button--primary" data-zds-go="Danke">Bestellen</button>'
	),
	form(
		'b',
		[
			api
				.render('input', { id: 'b-plz', label: 'Postleitzahl' })
				.replace(
					' value=""',
					' value="" pattern="[0-9]{5}" data-zds-error="Bitte fünf Ziffern eingeben."'
				),
			'<button type="submit" class="z-button z-button--primary">Senden</button>'
		].join('\n')
	)
].join('\n');

// Läuft in der Elternseite; die Bühne meldet sich per postMessage wie bei der App
const SCENARIO = String.raw`
const wait = (ms = 30) => new Promise((ok) => setTimeout(ok, ms));
const msgs = [];
addEventListener('message', (e) => msgs.push(e.data));
const frame = document.querySelector('iframe');
const ready = new Promise((ok) => addEventListener('message', (e) => e.data?.zdsPreview === 'ready' && ok()));
frame.srcdoc = SRC;
await ready;
frame.contentWindow.postMessage({ html: MARKUP }, '*');
await wait(100);
const doc = frame.contentDocument;
const $ = (s) => doc.querySelector(s);
const type = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
const gotos = () => msgs.filter((m) => m?.zdsPreview === 'goto').map((m) => m.to);
const state = (id) => { const f = $('#' + id); const box = f.closest('.z-input'); const err = box.querySelector('.z-input__error');
	return { invalid: f.getAttribute('aria-invalid'), cls: box.classList.contains('z-input--error'), hidden: err.hidden, text: err.textContent, describedby: f.getAttribute('aria-describedby') }; };
const cb = (form) => { const c = $(form + ' .z-checkbox__input'); const p = c.closest('.z-checkbox').nextElementSibling;
	return { invalid: c.getAttribute('aria-invalid'), cls: c.closest('.z-checkbox').classList.contains('z-checkbox--error'), describedby: c.getAttribute('aria-describedby'), error: p?.classList.contains('z-checkbox__error') ? { id: p.id, text: p.textContent } : null }; };
const out = {};
$('#a button[type=submit]').click();
await wait();
out.empty = { mail: state('a-mail'), check: cb('#a'), focus: doc.activeElement?.id, gotos: gotos() };
type($('#a-mail'), 'abc');
await wait();
out.typo = state('a-mail');
type($('#a-mail'), 'leser@zeit.de');
await wait();
out.fixed = state('a-mail');
$('#a .z-checkbox__input').click();
await wait();
out.checked = cb('#a');
$('#a button[type=submit]').click();
await wait();
out.done = { gotos: gotos() };
type($('#b-mail'), 'leser@zeit.de');
$('#b .z-checkbox__input').click();
type($('#b-plz'), '123');
$('#b button[type=submit]').click();
await wait();
out.pattern = { plz: state('b-plz'), focus: doc.activeElement?.id, gotos: gotos() };
type($('#b-plz'), '12345');
$('#b button[type=submit]').click();
await wait(100);
out.sent = { still: !!doc.getElementById('root'), plz: state('b-plz'), gotos: gotos() };
const pre = document.createElement('pre');
pre.id = 'forms-result';
pre.textContent = encodeURIComponent(JSON.stringify(out));
document.body.append(pre);
`;

/** Elternseite mit der Bühne im iframe in Chrome öffnen, DOM nach dem Fall zurückgeben. */
async function runInChrome() {
	const dir = mkdtempSync(join(tmpdir(), 'zds-forms-'));
	const css = ['tokens.css', 'zds.css'].map((f) => readFileSync(dist(f), 'utf8')).join('\n');
	const src = `<!doctype html><html lang="de"><head><meta charset="utf-8"><style>${css}</style></head><body><div id="root"></div><div id="sprite" hidden></div><script>${stage}<\/script></body></html>`;
	const json = (/** @type {string} */ s) => JSON.stringify(s).replace(/</g, '\\u003c');
	const page = `<!doctype html><html lang="de"><head><meta charset="utf-8"></head><body><iframe style="width:800px;height:600px"></iframe><script type="module">const SRC = ${json(src)};const MARKUP = ${json(markup)};${SCENARIO}</script></body></html>`;
	writeFileSync(join(dir, 'index.html'), page);
	try {
		return await new Promise((ok) => {
			let out = '';
			const child = spawn(
				/** @type {string} */ (chrome),
				[
					'--headless=new',
					'--disable-gpu',
					'--no-first-run',
					`--user-data-dir=${join(dir, 'profile')}`,
					'--virtual-time-budget=5000',
					'--window-size=1000,800',
					...(process.getuid?.() === 0 ? ['--no-sandbox'] : []),
					'--dump-dom',
					pathToFileURL(join(dir, 'index.html')).href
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
		rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
	}
}

test(
	'Formulare: Pflichtfeld leer abgeschickt zeigt den Fehler und wechselt nicht (nur mit Chrome)',
	{ skip },
	async () => {
		const dom = await runInChrome();
		const raw = /<pre id="forms-result">([^<]*)<\/pre>/.exec(dom)?.[1];
		assert.ok(raw, 'kein Ergebnis im DOM (Skript abgebrochen?)');
		const r = JSON.parse(decodeURIComponent(raw));

		// Leer: Fehlerzustand von Input und Checkbox, Fokus aufs erste Feld, kein Seitenwechsel
		assert.deepEqual(r.empty.mail, {
			invalid: 'true',
			cls: true,
			hidden: false,
			text: 'Bitte ausfüllen.',
			describedby: 'a-mail-hint a-mail-error'
		});
		assert.equal(r.empty.check.invalid, 'true');
		assert.equal(r.empty.check.cls, true);
		assert.equal(r.empty.check.error?.text, 'Bitte bestätigen.');
		assert.equal(r.empty.check.describedby, r.empty.check.error?.id);
		assert.equal(r.empty.focus, 'a-mail');
		assert.deepEqual(r.empty.gotos, []);

		// Beim Tippen passt der Text sich an, richtig ausgefüllt verschwindet der Fehler
		assert.equal(r.typo.text, 'Bitte eine vollständige E-Mail-Adresse eingeben.');
		assert.deepEqual(r.fixed, {
			invalid: null,
			cls: false,
			hidden: true,
			text: '',
			describedby: 'a-mail-hint a-mail-error'
		});
		assert.deepEqual(r.checked, { invalid: null, cls: false, describedby: null, error: null });

		// Alles richtig: erst jetzt führt der Knopf zur nächsten Seite
		assert.deepEqual(r.done.gotos, ['Danke']);

		// pattern mit eigenem Text; ohne data-zds-go passiert nach der Prüfung nichts (nichts gesendet)
		assert.equal(r.pattern.plz.text, 'Bitte fünf Ziffern eingeben.');
		assert.equal(r.pattern.focus, 'b-plz');
		assert.deepEqual(r.pattern.gotos, ['Danke']);
		assert.equal(r.sent.still, true);
		assert.equal(r.sent.plz.invalid, null);
		assert.deepEqual(r.sent.gotos, ['Danke']);
	}
);
