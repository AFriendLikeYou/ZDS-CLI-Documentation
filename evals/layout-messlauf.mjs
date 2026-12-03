// @ts-check
// Messlauf über lokal gespeicherte Seiten von zeit.de: Welche Abstände stehen zwischen welchen Teilen?
// Liest nur Dateien vom eigenen Rechner. Die Seiten werden vorher so aufbereitet, dass sie nichts aus
// dem Netz laden (Stylesheets und Schriften lokal eingebettet, Skripte und Bildadressen entfernt), und
// Chrome läuft zusätzlich ohne Namensauflösung. Verlässt doch eine Anfrage die Seite, bricht der Lauf ab.
//
//   node evals/layout-messlauf.mjs [ordner-mit-material] [zielordner]
//
// Ergebnis: <ziel>/messung.json (alle Paare) und <ziel>/bericht.md (Abstand je Beziehung, Kandidaten).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SRC = process.argv[2] ?? join(homedir(), 'Downloads', 'zeit.de material');
const stampOf = () => new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-');
const OUT = process.argv[3] ?? new URL(`./runs/layout-${stampOf()}/`, import.meta.url).pathname;
const WORK = join(tmpdir(), `zds-messlauf-${process.pid}`);
const WIDTHS = [320, 768, 1280];
mkdirSync(OUT, { recursive: true });
mkdirSync(WORK, { recursive: true });

// --- 1. Seiten aufbereiten: nichts darf ins Netz ------------------------------------------------

const cssFiles = new Map(
	readdirSync(SRC)
		.filter((f) => f.endsWith('.css'))
		.map((f) => [f, join(SRC, f)])
);
const DIST = new URL('../dist/', import.meta.url).pathname;
for (const f of ['tokens.css', 'zds.css', 'fonts.css']) cssFiles.set(f, join(DIST, f));
/** Schriftdatei → Pfad, aus dem gespeicherten Material und aus dem Paket. @type {Map<string, string>} */
const fonts = new Map();
for (const dir of [join(SRC, 'fonts'), join(DIST, 'fonts')])
	if (existsSync(dir)) for (const f of readdirSync(dir)) fonts.set(f, join(dir, f));

/** Adressen im CSS: Schriften auf die lokale Datei, alles andere weg. @param {string} css */
function localCss(css) {
	return css
		.replace(/@import[^;]+;/g, '')
		.replace(/url\(\s*(["']?)([^)"']+)\1\s*\)/g, (_, _q, ref) => {
			if (ref.startsWith('data:') || ref.startsWith('#') || ref.startsWith('%23')) return _;
			const name = basename(ref.split(/[?#]/)[0]);
			const font = fonts.get(name);
			return font ? `url("${pathToFileURL(font).href}")` : 'none';
		});
}

/** Leeres Bild in den Maßen des Originals, damit das Layout seine Höhe behält. */
const blank = (/** @type {string} */ w, /** @type {string} */ h) =>
	`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"/>`)}`;

/** @param {string} html */
function localPage(html) {
	const missing = new Set();
	let out = html
		.replace(/<script\b[\s\S]*?<\/script>/gi, '')
		.replace(/<(iframe|object|embed|video|audio)\b[\s\S]*?<\/\1>/gi, '')
		.replace(/<(iframe|embed|source|base)\b[^>]*>/gi, '')
		.replace(/<link\b[^>]*>/gi, (tag) => {
			if (!/rel=["']?stylesheet/i.test(tag) || /media=["']?print/i.test(tag)) return '';
			const name = basename((tag.match(/href=["']([^"']+)/i)?.[1] ?? '').split(/[?#]/)[0]);
			const file = cssFiles.get(name);
			if (!file) {
				if (name) missing.add(name);
				return '';
			}
			return `<style data-from="${name}">${localCss(readFileSync(file, 'utf8')).replace(/<\/style/gi, '<\\/style')}</style>`;
		})
		.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi, (m, attrs, css) =>
			/data-from=/.test(attrs) ? m : `<style${attrs}>${localCss(css)}</style>`
		)
		.replace(/<img\b[^>]*>/gi, (tag) => {
			const w = tag.match(/\bwidth=["']?(\d+)/i)?.[1];
			const h = tag.match(/\bheight=["']?(\d+)/i)?.[1];
			const bare = tag.replace(
				/\s(src|srcset|data-src|data-srcset|sizes)=("[^"]*"|'[^']*'|\S+)/gi,
				''
			);
			return w && h ? bare.replace(/<img/i, `<img src="${blank(w, h)}"`) : bare;
		})
		.replace(/\s(poster|background|data-src|data-srcset)=("[^"]*"|'[^']*')/gi, '')
		.replace(/style=("[^"]*"|'[^']*')/gi, (m) => m.replace(/url\([^)]*\)/gi, 'none'));
	// Keine Verweise mehr, die der Browser von selbst lädt (Links zum Anklicken bleiben, sie laden nichts).
	out = out.replace(/<meta[^>]+http-equiv=["']?refresh[^>]*>/gi, '');
	return { html: out, missing: [...missing] };
}

const sources = [SRC, join(SRC, 'html')]
	.filter((d) => existsSync(d))
	.flatMap((d) =>
		readdirSync(d)
			.filter((f) => f.endsWith('.html') && statSync(join(d, f)).isFile())
			.map((f) => join(d, f))
	);
const pages = sources.map((file, i) => {
	const name = basename(file, '.html');
	const { html, missing } = localPage(readFileSync(file, 'utf8'));
	const local = join(WORK, `seite-${String(i + 1).padStart(2, '0')}.html`);
	writeFileSync(local, html);
	// Fehlt ein Stylesheet (außer dem für den Druck), wäre die Seite halb ungestylt gemessen: auslassen.
	const lost = missing.filter((n) => !/print/.test(n));
	return { set: 'zeit', name, local, missing: lost, skip: lost.length > 0 };
});
// Dieselbe Messung auf den Vorlagen des Pakets, um beide Tabellen nebeneinanderzulegen.
const api = await import('../src/core/api.js');
for (const t of api.listTemplates()) {
	const name = /** @type {any} */ (t).name ?? /** @type {any} */ (t).slug ?? String(t);
	try {
		const r = /** @type {any} */ (api.template(name));
		const full = typeof r === 'string' ? r : (r.document ?? r.html ?? '');
		const body = full.replace(/^[\s\S]*<body[^>]*>|<\/body>[\s\S]*$/g, '');
		const { html, missing } = localPage(api.pageDocument(body, { title: name }));
		const local = join(WORK, `paket-${name}.html`);
		writeFileSync(local, html);
		pages.push({ set: 'paket', name, local, missing, skip: false });
	} catch (e) {
		console.log(`  Vorlage ${name} übersprungen: ${/** @type {Error} */ (e).message}`);
	}
}
const count = (/** @type {string} */ set) => pages.filter((p) => p.set === set && !p.skip).length;
console.log(
	`${count('zeit')} Seiten von zeit.de (${pages.filter((p) => p.skip).length} ausgelassen), ${count('paket')} Vorlagen des Pakets, aufbereitet in ${WORK}`
);

// --- 2. Messen in Chrome ------------------------------------------------------------------------

/** Läuft in der Seite. Gibt je Elternteil die Abstände zwischen sichtbaren Nachbarn zurück. */
function probe() {
	const SKIP =
		/(^|[\s_-])(ad|ads|adplace|iqd|iqdcontainer|werbung|sp_message|cmp|paywall|consent|skiplinks?|visually-hidden|print)([\s_-]|$)/i;
	const box = (/** @type {Element} */ el) => el.getBoundingClientRect();
	const shown = (/** @type {Element} */ el) => {
		if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|LINK|META|BR|WBR)$/.test(el.tagName)) return false;
		const s = getComputedStyle(el);
		if (s.display === 'none' || s.visibility !== 'visible') return false;
		if (/^(fixed|absolute|sticky)$/.test(s.position) || s.float !== 'none') return false;
		const r = box(el);
		return r.width > 1 && r.height > 1 && !SKIP.test(String(el.getAttribute('class') ?? ''));
	};
	/** Hülle mit genau einem sichtbaren Kind zählt als dieses Kind. */
	const core = (/** @type {Element} */ el) => {
		for (let depth = 0; depth < 6; depth++) {
			const kids = [...el.children].filter(shown);
			const ownText = [...el.childNodes].some(
				(n) => n.nodeType === 3 && /\S/.test(n.nodeValue ?? '')
			);
			if (kids.length !== 1 || ownText) return el;
			const a = box(el);
			const b = box(kids[0]);
			// Nur auspacken, wenn die Hülle nichts dazutut (keine eigene Fläche, kein Innenabstand).
			if (Math.abs(a.height - b.height) > 1 || Math.abs(a.width - b.width) > 1) return el;
			el = kids[0];
		}
		return el;
	};
	const role = (/** @type {Element} */ raw) => {
		const el = core(raw);
		const t = el.tagName.toLowerCase();
		const c = ` ${String(el.getAttribute('class') ?? '')} `;
		const has = (/** @type {RegExp} */ re) => re.test(c);
		if (/^h[1-6]$/.test(t)) return 'heading';
		if (has(/kicker|byline|metadata|__meta\b|__date|datetime|__author|__info\b/) || t === 'time')
			return 'meta';
		if (has(/headed-meta|__head(er|ing)?\s|section-heading|area-header|__headline/))
			return 'section-head';
		if (has(/__(title|heading)\s|headline/)) return 'heading';
		if (has(/zon-teaser(\s|--)|\bteaser(\s|--)/) || (t === 'article' && has(/teaser/)))
			return 'teaser';
		if (has(/carousel|slider/)) return 'carousel';
		if (has(/headed-grid|z-grid|__grid\s|-grid\s/)) return 'grid';
		if (has(/cp-region/)) return 'region';
		if (has(/cp-area/) || t === 'section') return 'area';
		if (has(/readmore|z-text-button|z-button|\bbutton\b|__more\b|load-more/) || t === 'button')
			return 'action';
		if (
			t === 'figure' ||
			t === 'img' ||
			t === 'picture' ||
			has(/__media|__image|\bfigure\b|__cover/)
		)
			return 'media';
		if (t === 'p' || has(/summary|paragraph|__text\s|__intro|description/)) return 'text';
		if (t === 'ul' || t === 'ol' || has(/__list\s|-list\s/)) return 'list';
		if (t === 'li') return 'item';
		if (t === 'nav') return 'nav';
		if (t === 'form' || t === 'input' || t === 'select' || t === 'label' || t === 'fieldset')
			return 'form';
		if (t === 'header') return 'header';
		if (t === 'footer') return 'footer';
		if (t === 'hr') return 'divider';
		return 'group';
	};
	const sig = (/** @type {Element} */ el) =>
		`${el.tagName.toLowerCase()}${el.classList[0] ? `.${el.classList[0]}` : ''}`;
	/** @type {any[]} */
	const rows = [];
	for (const parent of document.body.querySelectorAll('*')) {
		if (!shown(parent) || parent.closest('svg')) continue;
		const kids = [...parent.children].filter(shown);
		if (kids.length < 2) continue;
		const pr = role(parent);
		for (let i = 0; i < kids.length - 1; i++) {
			const a = box(kids[i]);
			const b = box(kids[i + 1]);
			const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
			const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
			let axis = '';
			let gap = 0;
			if (overlapX > 0.5 * Math.min(a.width, b.width) && b.top >= a.bottom - 1) {
				axis = 'y';
				gap = b.top - a.bottom;
			} else if (overlapY > 0.5 * Math.min(a.height, b.height) && b.left >= a.right - 1) {
				axis = 'x';
				gap = b.left - a.right;
			} else continue;
			if (gap > 320) continue;
			rows.push({
				axis,
				gap: Math.round(gap * 2) / 2,
				a: role(kids[i]),
				b: role(kids[i + 1]),
				p: pr,
				pc: sig(parent),
				ac: sig(core(kids[i])),
				bc: sig(core(kids[i + 1]))
			});
		}
	}
	// Abstands-Tokens der Seite selbst, in Pixeln bei dieser Breite.
	const probeEl = document.createElement('div');
	probeEl.style.cssText = 'position:absolute;visibility:hidden;height:0';
	document.body.append(probeEl);
	/** @type {Record<string, number>} */
	const tokens = {};
	for (const sheet of document.styleSheets) {
		let rules;
		try {
			rules = sheet.cssRules;
		} catch {
			continue;
		}
		for (const rule of rules)
			for (const m of String(rule.cssText).matchAll(/(--z-ds-space-[a-z0-9]+)\s*:/g))
				if (!(m[1] in tokens)) {
					probeEl.style.width = `var(${m[1]})`;
					tokens[m[1]] = parseFloat(getComputedStyle(probeEl).width) || 0;
				}
	}
	probeEl.remove();
	return { rows, tokens, height: document.documentElement.scrollHeight };
}

const chromePath =
	process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + (process.pid % 300);
const chrome = spawn(
	chromePath,
	[
		'--headless=new',
		'--disable-gpu',
		'--hide-scrollbars',
		// Zweite Sicherung: keine Namensauflösung, also keine Verbindung nach außen.
		'--host-resolver-rules=MAP * ~NOTFOUND',
		'--disable-background-networking',
		'--disable-component-update',
		'--no-first-run',
		`--remote-debugging-port=${PORT}`,
		`--user-data-dir=${join(WORK, 'profil')}`,
		'about:blank'
	],
	{ stdio: 'ignore' }
);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 80 && !target; i++) {
	await sleep(200);
	try {
		target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(
			(/** @type {any} */ t) => t.type === 'page'
		);
	} catch {}
}
if (!target) throw new Error('Chrome ist nicht gestartet.');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
/** @type {Map<number, (v: any) => void>} */
const waiting = new Map();
/** @type {string[]} */
const outside = [];
let loaded = () => {};
ws.addEventListener('message', (e) => {
	const m = JSON.parse(String(e.data));
	if (m.id && waiting.has(m.id)) {
		waiting.get(m.id)?.(m.result ?? m.error);
		waiting.delete(m.id);
	}
	if (
		m.method === 'Network.requestWillBeSent' &&
		!/^(file|data|about|blob):/.test(m.params.request.url)
	)
		outside.push(m.params.request.url);
	if (m.method === 'Page.loadEventFired') loaded();
});
const call = (/** @type {string} */ method, /** @type {any} */ params = {}) =>
	new Promise((res) => {
		const my = ++id;
		waiting.set(my, res);
		ws.send(JSON.stringify({ id: my, method, params }));
	});
await call('Network.enable');
await call('Page.enable');

/** @type {any[]} */
const measured = [];
try {
	for (const page of pages.filter((p) => !p.skip)) {
		for (const width of WIDTHS) {
			await call('Emulation.setDeviceMetricsOverride', {
				width,
				height: 900,
				deviceScaleFactor: 1,
				mobile: width < 700
			});
			const done = new Promise((r) => (loaded = () => r(null)));
			await call('Page.navigate', { url: pathToFileURL(page.local).href });
			await Promise.race([done, sleep(15000)]);
			await sleep(400);
			const r = /** @type {any} */ (
				await call('Runtime.evaluate', {
					expression: `(${probe.toString()})()`,
					returnByValue: true
				})
			);
			const value = r?.result?.value;
			if (!value) {
				console.log(`  ${page.name} ${width}: nicht messbar`);
				continue;
			}
			measured.push({ set: page.set, page: page.name, width, ...value });
		}
		process.stdout.write('.');
	}
} finally {
	ws.close();
	chrome.kill();
}
console.log('');
if (outside.length) {
	console.error(`ABBRUCH: ${outside.length} Anfragen wollten ins Netz, z. B. ${outside[0]}`);
	process.exit(1);
}

// --- 3. Verdichten ------------------------------------------------------------------------------

const median = (/** @type {number[]} */ v) => {
	const s = [...v].sort((a, b) => a - b);
	return s[Math.floor(s.length / 2)];
};
const pct = (/** @type {number[]} */ v, /** @type {number} */ p) =>
	[...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * p))];

/** @type {Record<number, Record<string, number>>} */
const tokensAt = {};
for (const m of measured.filter((x) => x.set === 'zeit'))
	tokensAt[m.width] = { ...(tokensAt[m.width] ?? {}), ...m.tokens };
/** Nächste Stufe der Seite zu einem Pixelwert, höchstens 1 px daneben. */
const stepOf = (/** @type {number} */ px, /** @type {number} */ width) => {
	if (px === 0) return '0';
	const hit = Object.entries(tokensAt[width] ?? {})
		.filter(([, v]) => Math.abs(v - px) <= 1)
		.map(([k]) => k.replace('--z-ds-space-', ''))
		// Benannte Stufen (xs, m, xl) vor Zahlen (8, 16), kürzere zuerst.
		.sort((a, b) => Number(/^\d/.test(a)) - Number(/^\d/.test(b)) || a.length - b.length);
	return hit[0] ?? '';
};

/** Abstände je Breite und Beziehung für eine Menge gemessener Seiten. @param {any[]} list */
function tableOf(list) {
	/** @type {Map<string, { width: number, axis: string, rel: string, gaps: number[], pages: Set<string>, classes: Map<string, number> }>} */
	const groups = new Map();
	for (const m of list)
		for (const row of m.rows) {
			const rel = `${row.a} → ${row.b}`;
			const key = `${m.width}|${row.axis}|${rel}`;
			const g =
				groups.get(key) ??
				groups
					.set(key, {
						width: m.width,
						axis: row.axis,
						rel,
						gaps: [],
						pages: new Set(),
						classes: new Map()
					})
					.get(key);
			if (!g) continue;
			g.gaps.push(row.gap);
			g.pages.add(m.page);
			const cls = `${row.ac} → ${row.bc}`;
			g.classes.set(cls, (g.classes.get(cls) ?? 0) + 1);
		}

	return [...groups.values()].map((g) => {
		/** @type {Map<number, number>} */
		const counts = new Map();
		for (const v of g.gaps) counts.set(v, (counts.get(v) ?? 0) + 1);
		const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
		const onScale = g.gaps.filter((v) => stepOf(v, g.width) !== '').length / g.gaps.length;
		return {
			width: g.width,
			axis: g.axis,
			rel: g.rel,
			n: g.gaps.length,
			pages: g.pages.size,
			median: median(g.gaps),
			p10: pct(g.gaps, 0.1),
			p90: pct(g.gaps, 0.9),
			top: top.map(([v, c]) => ({ px: v, step: stepOf(v, g.width), share: c / g.gaps.length })),
			onScale,
			examples: [...g.classes.entries()]
				.sort((a, b) => b[1] - a[1])
				.slice(0, 3)
				.map(([k]) => k)
		};
	});
}
const zeit = measured.filter((m) => m.set === 'zeit');
const paket = measured.filter((m) => m.set === 'paket');
const table = tableOf(zeit);
const ours = tableOf(paket);
const zeitPages = pages.filter((p) => p.set === 'zeit' && !p.skip);

writeFileSync(
	join(OUT, 'messung.json'),
	JSON.stringify(
		{
			pages: pages.map((p) => ({ set: p.set, name: p.name, missing: p.missing, skip: p.skip })),
			tokens: tokensAt,
			table,
			ours
		},
		null,
		'\t'
	)
);

// --- 4. Bericht ---------------------------------------------------------------------------------

const all = zeit.flatMap((m) => m.rows.map((/** @type {any} */ r) => ({ ...r, width: m.width })));
const share = (/** @type {number} */ x) => `${Math.round(x * 100)} %`;
const lines = [
	`# Messlauf Layout, ${new Date().toISOString().slice(0, 10)}`,
	'',
	`${zeitPages.length} lokal gespeicherte Seiten, je bei ${WIDTHS.join(', ')} px. ${all.length} gemessene Nachbarpaare. Keine Anfrage ins Netz.`,
	'',
	'Gemessen ist der sichtbare Abstand zwischen zwei Nachbarn im selben Elternteil (Kante zu Kante). Innenabstände in Flächen zählen nicht mit: Zwei Kästen mit je 16 px Polster und 0 px Abstand stehen hier mit 0.',
	'',
	'## Liegen die Abstände auf der Skala?',
	'',
	'| Breite | Paare | 0 px | auf einer Stufe | daneben |',
	'|---|---|---|---|---|'
];
for (const w of WIDTHS) {
	const rows = all.filter((r) => r.width === w && r.axis === 'y');
	const zero = rows.filter((r) => r.gap === 0).length;
	const on = rows.filter((r) => r.gap !== 0 && stepOf(r.gap, w) !== '').length;
	lines.push(
		`| ${w} | ${rows.length} | ${share(zero / rows.length)} | ${share(on / rows.length)} | ${share((rows.length - zero - on) / rows.length)} |`
	);
}
lines.push(
	'',
	'## Stufen der Seite (px je Breite)',
	'',
	`| Stufe | ${WIDTHS.join(' | ')} |`,
	`|---|${WIDTHS.map(() => '---').join('|')}|`
);
const names = [...new Set(WIDTHS.flatMap((w) => Object.keys(tokensAt[w] ?? {})))].sort(
	(a, b) => (tokensAt[1280]?.[a] ?? 0) - (tokensAt[1280]?.[b] ?? 0)
);
for (const n of names)
	lines.push(
		`| ${n.replace('--z-ds-space-', '')} | ${WIDTHS.map((w) => tokensAt[w]?.[n] ?? '').join(' | ')} |`
	);

for (const w of WIDTHS) {
	const rows = table
		.filter(
			(t) =>
				t.width === w &&
				t.axis === 'y' &&
				t.pages >= Math.max(4, Math.round(zeitPages.length / 4)) &&
				t.n >= 15
		)
		.sort((a, b) => b.pages - a.pages || b.n - a.n);
	lines.push(
		'',
		`## Abstand je Beziehung, untereinander, ${w} px`,
		'',
		'Nur Beziehungen, die auf mindestens einem Viertel der Seiten vorkommen.',
		'',
		'| Beziehung | Seiten | Paare | häufigster Wert | Anteil | Median | 10–90 % | Beispiel |',
		'|---|---|---|---|---|---|---|---|'
	);
	for (const t of rows)
		lines.push(
			`| ${t.rel} | ${t.pages} | ${t.n} | ${t.top[0].px} px${t.top[0].step && t.top[0].step !== '0' ? ` (${t.top[0].step})` : ''} | ${share(t.top[0].share)} | ${t.median} | ${t.p10}–${t.p90} | \`${t.examples[0]}\` |`
		);
}

// Kandidaten: häufig, auf vielen Seiten, ein Wert trägt deutlich.
const candidates = table
	.filter(
		(t) =>
			t.axis === 'y' &&
			t.pages >= Math.round(zeitPages.length / 3) &&
			t.n >= 20 &&
			t.top[0].share >= 0.6 &&
			!/group|header|footer|nav|form|item/.test(t.rel)
	)
	.sort((a, b) => a.rel.localeCompare(b.rel) || a.width - b.width);
lines.push(
	'',
	'## Kandidaten für Regeln',
	'',
	'Beziehung auf mindestens einem Drittel der Seiten, mindestens 20 Paare, ein Wert in mindestens 60 % der Fälle. Das sind Vorschläge mit Beleg, keine Regeln: entscheiden muss ein Mensch.',
	'',
	'| Beziehung | Breite | Wert | Anteil | Seiten | Paare |',
	'|---|---|---|---|---|---|'
);
for (const t of candidates)
	lines.push(
		`| ${t.rel} | ${t.width} | ${t.top[0].px} px${t.top[0].step && t.top[0].step !== '0' ? ` (${t.top[0].step})` : ''} | ${share(t.top[0].share)} | ${t.pages} | ${t.n} |`
	);
// Vergleich: Wo eine Beziehung auf zeit.de stabil ist, was rendert das Paket an derselben Stelle?
lines.push(
	'',
	'## Paket gegen zeit.de',
	'',
	`${paket.length / WIDTHS.length} Vorlagen des Pakets mit derselben Messung. Je stabiler Beziehung der häufigste Wert auf beiden Seiten. „–“ heißt: Die Beziehung kommt im Paket zu selten vor (unter 5 Paare).`,
	'',
	'| Beziehung | Breite | zeit.de | Paket | Anteil im Paket | Paare im Paket | Urteil |',
	'|---|---|---|---|---|---|---|'
);
let same = 0;
let differ = 0;
for (const t of candidates) {
	const o = ours.find((x) => x.width === t.width && x.axis === t.axis && x.rel === t.rel);
	const has = o && o.n >= 5;
	const equal = has && Math.abs(o.top[0].px - t.top[0].px) <= 1;
	if (has) equal ? same++ : differ++;
	lines.push(
		`| ${t.rel} | ${t.width} | ${t.top[0].px} px | ${has ? `${o.top[0].px} px` : '–'} | ${has ? share(o.top[0].share) : ''} | ${o?.n ?? 0} | ${!has ? 'nicht vergleichbar' : equal ? 'gleich' : 'weicht ab'} |`
	);
}
lines.push('', `Gleich: ${same}. Abweichend: ${differ}.`);
const lost = pages.filter((p) => p.missing.length);
if (lost.length)
	lines.push(
		'',
		'## Ausgelassen, weil Stylesheets lokal fehlen',
		'',
		...lost.map((p) => `- ${p.name}: ${p.missing.join(', ')}`)
	);
writeFileSync(join(OUT, 'bericht.md'), `${lines.join('\n')}\n`);
console.log(`${all.length} Paare, ${candidates.length} Kandidaten → ${join(OUT, 'bericht.md')}`);
