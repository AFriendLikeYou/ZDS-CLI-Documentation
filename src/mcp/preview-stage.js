// Läuft in der Seite der Vorschau (eigenes Dokument im iframe), nicht in Node.
// Baut die Seite auf wie die Aufbau-Animation der Component Factory, mit derselben Bildsprache:
// 1 Raster (8-px-Linien, Seitenrand als rosa Band), 2 Flächen (jeder Baustein als Fläche nach
// Rolle: Text, Bild, Bedienelement, Meta), 3 Struktur (graue Strichzeichnung, Texte als Rolle in
// der echten Schrift), 4 Inhalte (die Seite wird aus der Unschärfe scharf).
// Alles wird an der fertigen Seite gemessen, nichts ist von Hand gezeichnet.
//
// Nachrichten von der App (postMessage):
//   { html, sprite }   Markup setzen
//   { play: true }     Aufbau abspielen; meldet { zdsPreview: 'step', ... } und 'phase'
//   { morph: true }    kurzer Aufbau beim Wechsel zwischen Fassungen
//   { phase: 1..4 }    eine Phase ruhig zeigen (4 = fertige Seite)
// An die App: { zdsPreview: 'ready' | 'size' | 'step' | 'phase' | 'played' }
(() => {
	const UNIT = 8;
	const DONE = 4;
	const LAYERS = [
		['z-header', 0],
		['z-footer', 0],
		['z-skip-link', 0],
		['z-section', 1],
		['z-page-header', 1],
		['z-article', 1],
		['z-grid', 2],
		['z-stack', 2],
		['z-carousel', 2]
	];
	const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const sleep = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
	const toApp = (m) => parent.postMessage({ zdsPreview: m.type, ...m }, '*');
	const root = document.getElementById('root');
	const html = document.documentElement.classList;
	let run = 0;
	let mode = 'done';
	let still = DONE;
	let viewScale = 1; // wie stark die App die Seite verkleinert; das Raster bleibt im Bild 8 px fein

	// Farben und Bewegungen wie factory.css (Component Factory)
	const style = document.createElement('style');
	style.textContent = `
#zds-ov{position:absolute;left:0;top:0;width:100%;pointer-events:none;z-index:2147483000;--paper:#fff;--g-blue:#b7c0f0;--g-pink:#f2bade;--band:rgba(251,220,238,.6);--edge:#eeaad3;--w-line:#d9d9d9;--w-ink:#a3a3a3;--s-fill:#f1f1f1;--s-media:#ececec;--s-icon:#e4e4e4;--s-bar:#e4e4e4;--s-title:#d2d2d2}
#zds-ov.zo-dark{--paper:#121212;--g-blue:rgba(150,165,240,.3);--g-pink:rgba(242,150,200,.26);--band:rgba(229,0,125,.1);--edge:rgba(238,170,211,.4);--w-line:#333;--w-ink:#6e6e72;--s-fill:#1e1e1e;--s-media:#262626;--s-icon:#2e2e2e;--s-bar:#2a2a2a;--s-title:#3a3a3a}
#zds-ov>div{position:absolute;inset:0}
#zds-ov.zo-fast{--gd:5ms;--gd0:80ms;}
#zds-ov svg{position:absolute;left:0;top:0;overflow:visible}
.zo-paper{background:var(--paper);transition:opacity .9s ease}
.zo-grid .gi line{stroke:var(--g-blue)}
.zo-grid .gb line{stroke:var(--g-pink)}
.zo-grid .band{fill:var(--band)}
.zo-grid .edge{fill:none;stroke:var(--edge);stroke-width:1;shape-rendering:crispEdges}
.zo-grid line{stroke-width:1;shape-rendering:crispEdges;stroke-dasharray:1 1;stroke-dashoffset:1}
.zo-grid .band,.zo-grid .edge,.zo-grid .gb{opacity:0;transition:opacity .6s ease}
.zo-grid .gi{transition:opacity .6s ease}
.zo-draw .gv{animation:zo-draw .7s cubic-bezier(.4,.1,.2,1) forwards;animation-delay:calc(var(--i)*var(--gd,18ms))}
.zo-draw .gh{animation:zo-draw .6s cubic-bezier(.4,.1,.2,1) forwards;animation-delay:calc(var(--gd0,260ms) + var(--i)*var(--gd,18ms))}
@keyframes zo-draw{to{stroke-dashoffset:0}}
.zo-still line{stroke-dashoffset:0;animation:none}
.p-areas .zo-grid .band,.p-areas .zo-grid .edge,.p-areas .zo-grid .gb{opacity:1}
.p-areas .zo-grid .gi,.p-areas .zo-grid .gb{opacity:.5}
.zo-a{position:absolute;border:1px solid;opacity:0;transform:scale(.96);transition:opacity .45s ease calc(var(--k)*var(--step,110ms) + 250ms),transform .6s cubic-bezier(.2,.8,.2,1) calc(var(--k)*var(--step,110ms) + 250ms)}
.zo-a.role-media{background:rgba(170,140,235,.26);border-color:rgba(140,110,220,.55)}
.zo-a.role-text{background:rgba(140,175,240,.24);border-color:rgba(100,140,225,.5)}
.zo-a.role-control{background:rgba(225,140,210,.22);border-color:rgba(205,100,185,.5)}
.zo-a.role-meta{background:rgba(160,175,200,.22);border-color:rgba(130,145,175,.5)}
.p-areas .zo-a{opacity:1;transform:none}
.zo-s{position:absolute}
.zo-s.sf{background:var(--s-fill)}.zo-s.si{background:var(--s-icon);border-radius:50%}.zo-s.sm,.zo-s.sc{background:var(--s-media)}.zo-s.so{border:1px solid var(--w-line)}
.zo-wt{position:absolute;display:flex;align-items:center;clip-path:inset(-14px 100% 0 0);transition:clip-path .5s cubic-bezier(.3,.7,.2,1) calc(var(--k)*var(--step,40ms) + 200ms)}
.zo-wt i{display:block;width:100%;height:var(--bar);border-radius:2px;background:var(--s-bar)}
.zo-wt.is-title i{background:var(--s-title)}
.zo-wt b{position:absolute;left:0;bottom:calc(100% - 1px);font:500 8px/10px ui-monospace,Menlo,monospace;letter-spacing:.04em;color:var(--w-ink);white-space:nowrap}
.zo-struct{opacity:0;transition:opacity .5s ease}
.p-struct .zo-struct{opacity:1}
.p-struct .zo-wt{clip-path:inset(-14px -200px 0 0)}
.p-struct .zo-grid,.p-struct .zo-areas{opacity:0;transition:opacity .5s ease}
.p-orig .zo-struct,.p-orig .zo-paper{opacity:0;transition:opacity .9s ease}
.zo-still *{transition-delay:0ms!important}
html.zds-hide #root{opacity:0;filter:blur(6px)}
#root{transition:opacity .7s ease,filter .9s ease}
html.zds-still #root{transition:none}
@media (prefers-reduced-motion:reduce){#zds-ov,#zds-ov *,#root{transition:none!important;animation:none!important}}`;
	document.head.append(style);

	const ov = document.createElement('div');
	ov.id = 'zds-ov';
	document.body.append(ov);

	// ---- Messen
	const docRect = (el) => {
		const r = el.getBoundingClientRect();
		return {
			x: r.left + scrollX,
			y: r.top + scrollY,
			w: r.width,
			h: r.height,
			r: r.right + scrollX
		};
	};
	const visible = (el) => {
		const r = el.getBoundingClientRect();
		return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== 'hidden';
	};
	const blockName = (el) =>
		[...el.classList]
			.find((c) => /^z-[a-z-]+$/.test(c) && !c.includes('__') && !c.includes('--'))
			?.slice(2) ?? el.tagName.toLowerCase();
	function tag() {
		for (const el of root.querySelectorAll('[class*="z-"]')) {
			const blocks = [...el.classList].filter(
				(c) => /^z-[a-z-]+$/.test(c) && !c.includes('__') && !c.includes('--')
			);
			if (!blocks.length || blocks.includes('z-page')) continue;
			const hit = LAYERS.find(([c]) => blocks.includes(c));
			if (el.closest('.z-header,.z-footer') && !hit) continue;
			if (hit) el.dataset.zdsLayer = hit[1];
			else if (!el.parentElement.closest('[data-zds-layer="3"]')) el.dataset.zdsLayer = 3;
		}
	}
	const radius = (el) => parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
	const box = (r) => `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;

	// ---- Bausteine: Bilder, Bedienelemente, Texte, Flächen mit eigenem Grund
	const MEDIA =
		'img,video,picture,iframe,[class*="__image"],[class*="__media"],[class*="placeholder"]';
	const CONTROL =
		'button,[role="button"],.z-button,.z-text-button,input:not([type="hidden"]),textarea,select';
	/** Rolle eines Textes, wie die Factory sie beschriftet (Titel, Text, Meta …). */
	function textRole(el, size) {
		if (/^H[1-6]$/.test(el.tagName) || /__(title|headline)\b/.test(el.className)) return 'Titel';
		if (/kicker/.test(el.className)) return 'Kicker';
		if (el.tagName === 'LABEL' || el.tagName === 'LEGEND' || /__label\b/.test(el.className))
			return 'Label';
		if (el.closest('a') && size <= 15) return 'Link';
		if (size <= 13) return 'Meta';
		return 'Text';
	}

	function measure() {
		const media = [...root.querySelectorAll(MEDIA)].filter(
			(el) => visible(el) && !el.parentElement.closest(MEDIA) && docRect(el).w >= 24
		);
		const controls = [...root.querySelectorAll(CONTROL)].filter(
			(el) => visible(el) && !el.parentElement.closest(CONTROL) && !el.closest(MEDIA)
		);
		// Flächen mit eigenem Grund (Box, Hinweis), ohne Seite und Kopf
		const fills = [...root.querySelectorAll('*')].filter((el) => {
			if (el.matches('.z-page,svg,svg *,' + MEDIA) || docRect(el).w < 24) return false;
			if (!visible(el) || el.closest('.z-header,.z-footer') || el.matches(CONTROL)) return false;
			const bg = getComputedStyle(el).backgroundColor;
			return (
				bg && bg !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(bg) && !/255, 255, 255/.test(bg)
			);
		});
		// Symbole (Pfeile, Lupe …) als kleine runde Flächen, wie in der Factory
		const icons = [...root.querySelectorAll('svg.z-icon, svg.svg-symbol')].filter(
			(el) => visible(el) && !el.closest('.z-header__logo') && docRect(el).w <= 40
		);
		// Text: Zeilen je Block, so wie der Browser umbricht
		const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
			acceptNode: (n) => (n.data.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT)
		});
		const range = document.createRange();
		const byEl = new Map();
		for (let n; (n = walk.nextNode());) {
			let el = n.parentElement;
			if (!el || el.closest('svg,script,style,select,[aria-hidden="true"]')) continue;
			if (el.closest(CONTROL) || el.closest(MEDIA)) continue;
			while (el.parentElement && el !== root && getComputedStyle(el).display === 'inline')
				el = el.parentElement;
			if (!visible(el)) continue;
			range.selectNodeContents(n);
			const lines = byEl.get(el) ?? [];
			for (const r of range.getClientRects()) {
				if (r.width < 3 || r.height < 6) continue;
				const y = r.top + scrollY;
				const same = lines.find((l) => Math.abs(l.y - y) < 3);
				if (same) {
					same.x = Math.min(same.x, r.left + scrollX);
					same.r = Math.max(same.r, r.right + scrollX);
				} else lines.push({ x: r.left + scrollX, r: r.right + scrollX, y, h: r.height });
			}
			if (lines.length) byEl.set(el, lines);
		}
		const texts = [];
		for (const [el, lines] of byEl) {
			if ([...byEl.keys()].some((o) => o !== el && o.contains(el))) continue;
			const cs = getComputedStyle(el);
			const size = Math.round(parseFloat(cs.fontSize));
			lines.sort((a, b) => a.y - b.y);
			const x = Math.min(...lines.map((l) => l.x));
			const r = Math.max(...lines.map((l) => l.r));
			const y = lines[0].y;
			const b = lines.at(-1).y + lines.at(-1).h;
			const role = textRole(el, size);
			texts.push({
				role,
				size,
				meta: role === 'Meta' || role === 'Link',
				font: `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize}/__LH__ ${cs.fontFamily.replace(/"/g, "'")}`,
				lines: lines.map((l, i) => ({
					x: l.x,
					y: l.y,
					w: Math.max(l.r - l.x, 16),
					h: l.h,
					label: i ? '' : role
				})),
				area: { x, y, w: r - x, h: b - y }
			});
		}
		const areas = [
			...media.map((el) => ({ role: 'media', ...docRect(el), rad: radius(el) })),
			...controls.map((el) => ({ role: 'control', ...docRect(el), rad: radius(el) })),
			...texts.map((t) => ({ role: t.meta ? 'meta' : 'text', ...t.area, rad: 0 }))
		].sort((a, b) => a.y - b.y || a.x - b.x);
		return {
			media: media.map((el) => ({ ...docRect(el), rad: radius(el) })),
			controls: controls.map((el) => ({ ...docRect(el), rad: radius(el) })),
			icons: icons.map((el) => docRect(el)),
			fills: fills.map((el) => ({ ...docRect(el), rad: radius(el) })),
			texts: texts.sort((a, b) => a.area.y - b.area.y),
			areas
		};
	}

	// ---- Schichten
	/** Raster wie gridSVG in der Factory: Linien im Inhalt blau, im Seitenrand rosa auf einem Band. */
	function gridLayer() {
		const W = document.documentElement.clientWidth;
		const H = Math.max(
			document.documentElement.scrollHeight,
			root.getBoundingClientRect().bottom + scrollY
		);
		const page = root.querySelector('.z-page') ?? root;
		const pr = docRect(page);
		const sec = root.querySelector('.z-section, .z-page-header');
		let inner = { x: pr.x, r: pr.r };
		if (sec) {
			const s = docRect(sec);
			const cs = getComputedStyle(sec);
			inner = { x: s.x + parseFloat(cs.paddingLeft), r: s.r - parseFloat(cs.paddingRight) };
		}
		// Gegen den Seitenrand: das Band liegt zwischen Seite und Inhalt (wie inset in der Factory)
		const I = {
			x: Math.round(inner.x),
			r: Math.round(inner.r),
			y: UNIT * 2,
			b: Math.round(H - UNIT * 2)
		};
		// Gezeichnet wird jede 8-px-Linie, die im verkleinerten Bild mindestens 6 px Abstand hat
		const G = UNIT * (viewScale < 0.45 ? 4 : viewScale < 0.8 ? 2 : 1);
		const nv = Math.max(1, Math.ceil((pr.r - pr.x) / G));
		const nh = Math.max(1, Math.ceil(H / G));
		let lines = '';
		let i = 0;
		for (let x = Math.ceil(pr.x / G) * G; x < pr.r; x += G)
			lines += `<line class="gv" x1="${x + 0.5}" y1="0" x2="${x + 0.5}" y2="${H}" pathLength="1" style="--i:${Math.round((i++ / nv) * 50)}"/>`;
		let j = 0;
		for (let y = G; y < H; y += G)
			lines += `<line class="gh" x1="${pr.x}" y1="${y + 0.5}" x2="${pr.r}" y2="${y + 0.5}" pathLength="1" style="--i:${Math.round((j++ / nh) * 40)}"/>`;
		const band = `M${pr.x} 0H${pr.r}V${H}H${pr.x}Z M${I.x} ${I.y}V${I.b}H${I.r}V${I.y}Z`;
		const cells = Math.round((pr.r - pr.x) / UNIT) * Math.round(H / UNIT);
		return {
			html: `<svg class="zo-grid" width="${W}" height="${H}" aria-hidden="true"><defs><clipPath id="zo-ci"><rect x="${I.x}" y="${I.y}" width="${I.r - I.x}" height="${I.b - I.y}"/></clipPath><clipPath id="zo-cb"><path d="${band}" clip-rule="evenodd"/></clipPath></defs><path class="band" d="${band}" fill-rule="evenodd"/><g class="gi" clip-path="url(#zo-ci)">${lines}</g><g class="gb" clip-path="url(#zo-cb)">${lines}</g><rect class="edge" x="${I.x + 0.5}" y="${I.y + 0.5}" width="${I.r - I.x - 1}" height="${I.b - I.y - 1}"/></svg>`,
			call: `grid.build({ unit: ${UNIT}, cols: ${Math.round((pr.r - pr.x) / UNIT)}, rows: ${Math.round(H / UNIT)} })`,
			detail: `${cells.toLocaleString('de-DE')} Zellen`
		};
	}

	function areasLayer(m) {
		const step = Math.max(14, Math.min(110, 1600 / Math.max(m.areas.length, 1)));
		const count = (role) => m.areas.filter((a) => a.role === role).length;
		return {
			html: m.areas
				.map(
					(a, k) =>
						`<div class="zo-a role-${a.role}" style="${box(a)};border-radius:${a.rad}px;--k:${k}"></div>`
				)
				.join(''),
			step,
			time: 700 + m.areas.length * step + 500,
			detail: `${count('text') + count('meta')} Texte · ${count('control')} Bedienelemente · ${count('media')} Bilder`
		};
	}

	function structLayer(m) {
		const o = [];
		m.fills.forEach((f) =>
			o.push(`<div class="zo-s sf" style="${box(f)};border-radius:${f.rad}px"></div>`)
		);
		m.media.forEach((f) =>
			o.push(`<div class="zo-s sm" style="${box(f)};border-radius:${f.rad}px"></div>`)
		);
		m.controls.forEach((f) =>
			o.push(`<div class="zo-s sc" style="${box(f)};border-radius:${f.rad}px"></div>`)
		);
		m.icons.forEach((f) => o.push(`<div class="zo-s si" style="${box(f)}"></div>`));
		// Jede Schriftrolle nur einmal beschriften, wie eine Legende: sonst stehen Etiketten über jeder Zeile
		const named = new Set();
		const lines = m.texts.flatMap((t) =>
			t.lines.map((l) => ({
				...l,
				title: t.role === 'Titel',
				// Balken so hoch wie die Mittellänge der Schrift: die Größe sieht man an der Stärke
				bar: Math.max(3, Math.round(t.size * 0.42)),
				label:
					l.label && !named.has(`${t.role} ${t.size}`)
						? (named.add(`${t.role} ${t.size}`), `${l.label.toUpperCase()} ${t.size}`)
						: ''
			}))
		);
		const step = Math.max(8, Math.min(40, 1200 / Math.max(lines.length, 1)));
		lines.forEach((l, k) =>
			o.push(
				`<div class="zo-wt${l.title ? ' is-title' : ''}" style="${box(l)};--bar:${l.bar}px;--k:${k}">${l.label ? `<b>${l.label}</b>` : ''}<i></i></div>`
			)
		);
		const sizes = new Set(m.texts.map((t) => t.font.split(' ')[2]));
		return {
			html: o.join(''),
			step,
			time: 700 + Math.min(lines.length, 60) * step + 700,
			detail: `${m.texts.length} Texte in ${sizes.size} Größen`
		};
	}

	/** Hell oder dunkel: am Grund der Seite gemessen (Systemeinstellung oder Bühnen-Thema). */
	function pageIsDark() {
		const probe = document.createElement('div');
		probe.style.cssText =
			'position:absolute;visibility:hidden;background:var(--z-ds-color-background-0)';
		root.append(probe);
		const m = getComputedStyle(probe).backgroundColor.match(/\d+(\.\d+)?/g) ?? [
			'255',
			'255',
			'255'
		];
		probe.remove();
		const [r, g, b] = m.map(Number);
		return 0.2126 * r + 0.7152 * g + 0.0722 * b < 110;
	}
	function clear() {
		ov.innerHTML = '';
		ov.className = '';
		ov.style.height = `${document.documentElement.scrollHeight}px`;
	}
	function build(m, still = false, fast = false) {
		clear();
		if (still) ov.classList.add('zo-still');
		if (pageIsDark()) ov.classList.add('zo-dark');
		const g = gridLayer();
		const a = areasLayer(m);
		const s = structLayer(m);
		ov.innerHTML = `<div class="zo-paper"></div><div class="zo-g">${g.html}</div><div class="zo-areas" style="--step:${fast ? 10 : a.step}ms">${a.html}</div><div class="zo-struct" style="--step:${fast ? 6 : s.step}ms">${s.html}</div>`;
		return { g, a, s };
	}
	const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

	// ---- Abläufe
	async function play({ fast = false } = {}) {
		const me = ++run;
		mode = 'play';
		const alive = () => me === run;
		html.remove('zds-still');
		html.add('zds-hide');
		const m = measure();
		const { g, a, s } = build(m, false, fast);
		if (fast) ov.classList.add('zo-fast');
		const k = fast ? 0.35 : 1;
		const step = async (name, detail, ms) => {
			if (!fast) toApp({ type: 'step', name, state: 'run' });
			await sleep(ms * k);
			if (alive() && !fast) toApp({ type: 'step', name, state: 'done', detail });
			return alive();
		};
		await frame();
		if (!fast) toApp({ type: 'phase', phase: 1 });
		ov.querySelector('.zo-grid').classList.add('zo-draw');
		if (!(await step(g.call, g.detail, 1700))) return;
		if (!fast) toApp({ type: 'phase', phase: 2 });
		ov.classList.add('p-areas');
		if (!(await step('layout.defineAreas()', a.detail, a.time))) return;
		if (!fast) toApp({ type: 'phase', phase: 3 });
		ov.classList.add('p-struct');
		if (!(await step('typography.placeHierarchy()', s.detail, s.time))) return;
		if (!fast) toApp({ type: 'phase', phase: DONE });
		ov.classList.add('p-orig');
		html.remove('zds-hide');
		if (!(await step('content.render()', 'im Raster', 1100))) return;
		await sleep(400);
		if (alive()) {
			clear();
			mode = 'done';
			if (!fast) toApp({ type: 'played' });
		}
	}

	function phase(n) {
		run++;
		still = n;
		mode = 'still';
		html.add('zds-still');
		html.toggle('zds-hide', n < DONE);
		if (n >= DONE) return clear();
		build(measure(), true);
		if (n >= 2) ov.classList.add('p-areas');
		if (n >= 3) ov.classList.add('p-struct');
	}

	// Höhe des Inhalts, nicht des Dokuments: das Dokument ist mindestens so hoch wie der Rahmen,
	// sonst schrumpft der Rahmen nie, wenn eine kürzere Fassung kommt.
	const size = () =>
		toApp({
			type: 'size',
			height: Math.max(160, Math.ceil(root.getBoundingClientRect().bottom + scrollY + 24))
		});
	addEventListener('message', (e) => {
		const m = e.data || {};
		if (m.scale) viewScale = +m.scale;
		// Komponenten: Hell oder Dunkel über die Bühnen-Themen aus dem Paket (stage-themes.css)
		if ('theme' in m) {
			document.body.className = m.theme ? `zds-stage zds-stage--${m.theme}` : '';
			root.className = m.theme ? 'zds-matrix-root' : '';
		}
		if (m.sprite !== undefined) document.getElementById('sprite').innerHTML = m.sprite;
		if (m.html !== undefined) {
			root.innerHTML = m.html;
			tag();
		}
		if (m.play) requestAnimationFrame(() => play());
		if (m.morph) requestAnimationFrame(() => play({ fast: true }));
		if (m.phase) requestAnimationFrame(() => phase(+m.phase));
		requestAnimationFrame(size);
	});
	new ResizeObserver(size).observe(document.documentElement);
	addEventListener('resize', () => {
		if (mode === 'still') phase(still);
	});
	toApp({ type: 'ready' });
})();
