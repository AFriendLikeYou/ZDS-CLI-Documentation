// @ts-check
/**
 * Läuft als eigener Prozess (aus inspect.js): stellt die Seite über einen kleinen Server bereit,
 * damit Modul-Skripte laufen wie im echten Einsatz, öffnet sie in Chrome ohne Fenster, misst und
 * fotografiert. Eingabe als JSON auf stdin, Ergebnis als JSON auf stdout.
 *
 * Chrome rendert ohne Fenster nie schmaler als 500 px. Schmalere Breiten laufen deshalb in einem
 * Iframe genau dieser Breite.
 */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const input = JSON.parse(readFileSync(0, 'utf8'));
/** @type {{ html: string, baseDir: string, dist: string, widths: number[], outDir: string, chrome: string }} */
const { html, baseDir, dist, widths, outDir, chrome } = input;

const TYPES = {
	'.html': 'text/html; charset=utf-8',
	'.css': 'text/css',
	'.js': 'text/javascript',
	'.mjs': 'text/javascript',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.webp': 'image/webp',
	'.woff2': 'font/woff2',
	'.json': 'application/json'
};

// Messung nach dem Laden: Breite, Überlauf und die Elemente, die ihn verursachen (die innersten).
const PROBE = `<script>addEventListener('load',()=>setTimeout(()=>{
const d=document.documentElement,W=d.clientWidth;
const wide=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>W+1});
const leaves=wide.filter(e=>![...e.children].some(c=>wide.includes(c)));
const name=e=>e.tagName.toLowerCase()+(e.classList.length?'.'+[...e.classList].join('.'):'')+(e.id?'#'+e.id:'');
const res={width:W,scrollWidth:d.scrollWidth,height:Math.min(d.scrollHeight,8000),
overflow:leaves.slice(0,6).map(e=>({element:name(e),width:Math.round(e.getBoundingClientRect().width)})),
start:wide.filter(e=>!wide.includes(e.parentElement)).slice(0,3).map(e=>({element:name(e),width:Math.round(e.getBoundingClientRect().width),parent:name(e.parentElement),display:getComputedStyle(e.parentElement).display})),
fontsLoaded:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family).filter((v,i,a)=>a.indexOf(v)===i)};
const host=window.parent!==window?window.parent.document.body:document.body;host.setAttribute('data-probe',JSON.stringify(res));
},400))</script>`;

// Paketpfade (node_modules/@zeitonline/zds/dist/…, @zeitonline/zds/dist/…) zeigen auf dieses dist/.
const page = html
	.replace(/(?:\.{1,2}\/)*(?:node_modules\/)?@zeitonline\/zds\/dist\//g, '/dist/')
	.replace(/<\/body>/i, `${PROBE}</body>`);
const withProbe = /<\/body>/i.test(html) ? page : `${page}${PROBE}`;

const server = createServer((req, res) => {
	const path = decodeURIComponent((req.url ?? '/').split('?')[0]);
	if (path === '/') return res.writeHead(200, { 'content-type': TYPES['.html'] }).end(withProbe);
	if (path.startsWith('/frame/')) {
		const w = Number(path.slice(7));
		return res
			.writeHead(200, { 'content-type': TYPES['.html'] })
			.end(
				`<!doctype html><body style="margin:0;background:#d4d4d4"><iframe src="/" style="width:${w}px;height:8000px;border:0;display:block"></iframe></body>`
			);
	}
	const file = path.startsWith('/dist/')
		? join(dist, normalize(path.slice(6)))
		: join(baseDir, normalize(path));
	if (!existsSync(file)) return res.writeHead(404).end();
	res
		.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
		.end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(undefined)));
const address = server.address();
const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;

/** @param {string[]} flags @returns {Promise<string>} */
const runChrome = (flags) =>
	new Promise((ok) => {
		let out = '';
		const child = spawn(
			chrome,
			[
				'--headless=new',
				'--disable-gpu',
				'--hide-scrollbars',
				'--no-first-run',
				`--user-data-dir=${join(outDir, '.chrome')}`,
				'--blink-settings=preferredColorScheme=1',
				'--virtual-time-budget=3000',
				...flags
			],
			{ stdio: ['ignore', 'pipe', 'ignore'] }
		);
		const timer = setTimeout(() => child.kill(), 30000);
		child.stdout.on('data', (d) => (out += d));
		child.on('exit', () => {
			clearTimeout(timer);
			ok(out);
		});
	});

mkdirSync(outDir, { recursive: true });
const views = [];
for (const width of widths) {
	const narrow = width < 500;
	const url = narrow ? `${base}/frame/${width}` : `${base}/`;
	const windowWidth = narrow ? 500 : width;
	const dom = await runChrome([`--window-size=${windowWidth},1200`, '--dump-dom', url]);
	const raw = /data-probe="([^"]*)"/.exec(dom)?.[1];
	const probe = raw
		? JSON.parse(
				raw
					.replace(/&quot;/g, '"')
					.replace(/&lt;/g, '<')
					.replace(/&gt;/g, '>')
					.replace(/&amp;/g, '&')
			)
		: null;
	const height = probe?.height ?? 2000;
	const png = join(outDir, `ansicht-${width}.png`);
	await runChrome([`--window-size=${windowWidth},${height}`, `--screenshot=${png}`, url]);
	views.push({ width, probe, png: existsSync(png) ? png : null, narrow });
}
server.close();
writeFileSync(join(outDir, 'ergebnis.json'), JSON.stringify(views, null, 2));
process.stdout.write(JSON.stringify(views));
