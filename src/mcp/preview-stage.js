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
//   { edit: { on, roots } }        Bearbeiten an/aus (nur Entwürfe: Elemente wählen, mit Tokens stylen)
//   { editSet: { prop, value } }   Stil der gewählten Gruppe setzen (fill, text, size, pad, rad, variant)
//   { editMove: -1 | 1 }           gewähltes Element unter Geschwistern gleicher Art verschieben
//   { tool: { mode, … } }          Werkzeug: check (Befunde) | measure (Maße) | stress | figma | '' (aus)
//   { toolSel: i }                 Eintrag i des Werkzeugs hervorheben und dorthin scrollen
// An die App: { zdsPreview: 'ready' | 'size' | 'step' | 'phase' | 'played' | 'select' | 'moved' |
//   'pick' | 'focus' | 'measure' | 'off' | 'stress' | 'figma' }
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
	// Platzhalterflächen beim Aufbau: mindestens 2px Rundung, eigene Rundungen (Buttons, Bilder) bleiben
	const radius = (el) => Math.max(2, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0);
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
			...texts.map((t) => ({ role: t.meta ? 'meta' : 'text', ...t.area, rad: 2 }))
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

	// ---- Bearbeiten: Entwürfe im Rahmen der Tokens nachjustieren (Skizze „Entwürfe mit Tokens“)
	// Gewählt wird je Klasse: ein Klick auf eine Zeile wählt alle Zeilen derselben Klasse. ZDS-Bausteine
	// (Wurzelklasse aus dem Paket) bekommen keine Stil-Regler, nur ihre Varianten.
	const ed = { on: false, roots: {}, key: '', el: null, group: [], label: null };
	const edStyle = document.createElement('style');
	edStyle.textContent = `
html.zds-edit #root [class]{cursor:default}
html.zds-edit #root [data-zds-draft] [class]:hover,html.zds-edit #root [data-zds-draft]:hover{outline:1px dashed rgba(111,108,243,.7);outline-offset:2px}
html.zds-edit #root .zds-sel{outline:2px solid #6f6cf3!important;outline-offset:3px}
html.zds-edit #root .zds-twin{outline:1px solid rgba(111,108,243,.5)!important;outline-offset:2px}
#zds-label{position:absolute;z-index:2147483001;transform:translateY(-55%);padding:3px 7px;border-radius:6px;background:#6f6cf3;color:#fff;font:600 11px/1 ui-sans-serif,system-ui,sans-serif;pointer-events:none;white-space:nowrap}`;
	document.head.append(edStyle);
	// Nächster ZDS-Baustein um el, aber nicht über die Grenze eines Entwurfs hinaus: Was im Entwurf
	// steckt, ist Entwurf, auch wenn der Entwurf in einer section liegt.
	const rootOf = (el) => {
		for (let n = el; n && n !== root; n = n.parentElement) {
			for (const c of n.classList) if (ed.roots[c]) return { el: n, cls: c };
			if (n.hasAttribute('data-zds-draft')) return null;
		}
		return null;
	};
	const textOf = (el) => (el.innerText || '').trim().replace(/\s+/g, ' ');
	const keyOf = (el) => el.classList[0] || '';
	const short = (cls) =>
		cls
			.replace(/^z-/, '')
			.replace(/^[\w-]*__/, '')
			.replace(/[-_]+/g, ' ');
	// Token-Werte, wie die Seite sie gerade auflöst (hell oder dunkel)
	const probe = document.createElement('i');
	const resolve = (prop, v) => {
		probe.style.cssText = `position:absolute;visibility:hidden;${prop}:${v}`;
		root.append(probe);
		const out = getComputedStyle(probe)[prop === 'background-color' ? 'backgroundColor' : 'color'];
		probe.remove();
		return out;
	};
	function nearest(prop, value, list) {
		for (const k of list) if (resolve(prop, `var(--z-ds-color-${k})`) === value) return k;
		return value === 'rgba(0, 0, 0, 0)' ? 'none' : '';
	}
	function describe() {
		const el = ed.el;
		const cs = getComputedStyle(el);
		const zds = rootOf(el);
		const px = (v) => String(Math.round(parseFloat(v) || 0));
		const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
		const box = el.children.length > 0 || !hasText;
		const sibs = el.parentElement
			? [...el.parentElement.children].filter((c) => keyOf(c) === keyOf(el))
			: [];
		const info = {
			type: 'select',
			key: ed.key,
			count: ed.group.length,
			label: zds ? ed.roots[zds.cls].slug : short(ed.key),
			text: textOf(el).slice(0, 40),
			kind: zds ? 'zds' : 'draft',
			movable: sibs.length > 1,
			index: sibs.indexOf(el),
			props: {}
		};
		if (zds) {
			const def = ed.roots[zds.cls];
			info.slug = def.slug;
			info.variants = def.variants.map((v) => ({
				...v,
				current:
					v.options.find((o) => o.class && el.classList.contains(o.class))?.key ??
					v.options.find((o) => !o.class)?.key ??
					''
			}));
		} else {
			if (box) {
				info.props.fill = nearest('background-color', cs.backgroundColor, [
					'background-0',
					'background-10',
					'background-20',
					'data-ground',
					'data-track'
				]);
				info.props.pad = px(cs.paddingTop);
				info.props.rad = px(cs.borderTopLeftRadius);
			}
			if (hasText) {
				info.props.text = nearest('color', cs.color, [
					'text-100',
					'text-70',
					'text-55',
					'accent-100'
				]);
				info.props.size = px(cs.fontSize);
			}
		}
		toApp(info);
	}
	function mark() {
		root
			.querySelectorAll('.zds-sel,.zds-twin')
			.forEach((n) => n.classList.remove('zds-sel', 'zds-twin'));
		if (!ed.on || !ed.el) return ed.label?.remove();
		ed.group.forEach((n) => n.classList.add(n === ed.el ? 'zds-sel' : 'zds-twin'));
		ed.label ??= Object.assign(document.createElement('div'), { id: 'zds-label' });
		const z = rootOf(ed.el);
		ed.label.textContent =
			(z ? ed.roots[z.cls].slug : short(ed.key)) +
			(ed.group.length > 1 ? ` × ${ed.group.length}` : '');
		const b = ed.el.getBoundingClientRect();
		Object.assign(ed.label.style, {
			left: `${b.left + scrollX - 3}px`,
			top: `${b.top + scrollY - 4}px`
		});
		document.body.append(ed.label);
	}
	function select(el) {
		if (!el.closest('[data-zds-draft]')) return;
		const z = rootOf(el);
		ed.el = z ? z.el : el.closest('[class]');
		if (!ed.el || !root.contains(ed.el)) return;
		ed.key = keyOf(ed.el);
		// ZDS-Baustein: nur dieses Element; Entwurf: alle Elemente derselben Klasse
		ed.group = z ? [ed.el] : [...root.querySelectorAll(`.${CSS.escape(ed.key)}`)];
		mark();
		describe();
	}
	root.addEventListener(
		'click',
		(e) => {
			if (!ed.on) return;
			e.preventDefault();
			e.stopPropagation();
			select(/** @type {Element} */ (e.target));
		},
		true
	);
	const PROP = {
		fill: (v) => ['background-color', v === 'none' ? 'transparent' : `var(--z-ds-color-${v})`],
		text: (v) => ['color', `var(--z-ds-color-${v})`],
		size: (v) => ['font-size', `var(--z-ds-fontsize-${v})`],
		pad: (v) => ['padding', v === '0' ? '0' : `var(--z-ds-space-${v})`],
		rad: (v) => ['border-radius', v === '0' ? '0' : `var(--z-ds-border-radius-${v})`]
	};
	function editSet({ prop, value, variant }) {
		if (!ed.el) return;
		if (variant) {
			const z = rootOf(ed.el);
			const v = z && ed.roots[z.cls].variants.find((x) => x.prop === variant);
			if (!v) return;
			for (const o of v.options) if (o.class) ed.el.classList.remove(o.class);
			const o = v.options.find((x) => x.key === value);
			if (o?.class) ed.el.classList.add(o.class);
		} else if (PROP[prop]) {
			const [name, css] = PROP[prop](value);
			for (const n of ed.group) n.style.setProperty(name, css);
		}
		mark();
		describe();
	}
	function editMove(dir) {
		const el = ed.el;
		if (!el?.parentElement) return;
		const sibs = [...el.parentElement.children].filter((c) => keyOf(c) === keyOf(el));
		const i = sibs.indexOf(el);
		const to = sibs[i + dir];
		if (!to) return;
		dir < 0 ? to.before(el) : to.after(el);
		const order = [...el.parentElement.children]
			.filter((c) => keyOf(c) === keyOf(el))
			.map((c) => textOf(c).slice(0, 24));
		toApp({ type: 'moved', key: ed.key, label: short(ed.key), order });
		mark();
		describe();
	}

	// ---- Werkzeuge: Befunde, Maße, Stresstest, Figma. Eigene Ebene über der Seite; Markierungen
	// bleiben trotz Verkleinerung gleich groß (--inv). Die Seite selbst wird nur beim Stresstest und
	// bei „Figma-Werte zeigen“ verändert und beim Wechsel aus dem gemerkten Markup wiederhergestellt.
	const tl = {
		mode: '',
		base: '',
		dirty: false,
		sel: -1,
		levels: [],
		tokens: { space: [], radius: [], fontsize: [], colors: [] },
		lengths: {},
		roots: {},
		hover: null,
		msel: null,
		offAll: false,
		off: [],
		stress: { cases: [], issues: [], emptied: [] },
		figma: { targets: [], show: 'code', rows: [] },
		maps: null
	};
	const tlStyle = document.createElement('style');
	tlStyle.textContent = `
#zds-tl{position:absolute;left:0;top:0;width:100%;pointer-events:none;z-index:2147483002;--inv:1}
#zds-tl>*{position:absolute;box-sizing:border-box}
#zds-tl .tp{display:grid;place-items:center;min-width:20px;height:20px;padding:0 6px;margin:0;border:0;border-radius:10px;background:#f0b35a;color:#151515;font:700 11px/1 ui-sans-serif,system-ui,sans-serif;font-variant-numeric:tabular-nums;transform:translate(-50%,-50%) scale(var(--inv));pointer-events:auto;cursor:pointer;box-shadow:0 0 0 1.5px #fff;white-space:nowrap}
#zds-tl .tp.e{background:#f2555a}#zds-tl .tp.n{background:#a3a3a8}
#zds-tl .tp.on{background:#6f6cf3;color:#fff}
#zds-tl .tb{border-radius:2px;outline:calc(2px*var(--inv)) solid #f2555a;outline-offset:calc(1px*var(--inv))}
#zds-tl .tb.w{outline-color:#f0b35a}#zds-tl .tb.sel{outline:calc(2px*var(--inv)) solid #6f6cf3}
#zds-tl .tb.dash{outline-style:dashed;outline-width:calc(1.5px*var(--inv))}
#zds-tl .tlab{transform-origin:0 100%;transform:translateY(-100%) scale(var(--inv));padding:2px 6px;border-radius:5px 5px 5px 0;background:#f2555a;color:#151515;font:600 10.5px/1.35 ui-sans-serif,system-ui,sans-serif;white-space:nowrap}
#zds-tl .tlab.w{background:#f0b35a}#zds-tl .tlab.sel{background:#6f6cf3;color:#fff}
#zds-tl .mp{background:repeating-linear-gradient(45deg,rgba(95,207,140,.34) 0 calc(3px*var(--inv)),rgba(95,207,140,.14) 0 calc(6px*var(--inv)))}
#zds-tl .mm{background:repeating-linear-gradient(45deg,rgba(240,179,90,.34) 0 calc(3px*var(--inv)),rgba(240,179,90,.14) 0 calc(6px*var(--inv)))}
#zds-tl .mg{background:repeating-linear-gradient(-45deg,rgba(111,108,243,.32) 0 calc(3px*var(--inv)),rgba(111,108,243,.12) 0 calc(6px*var(--inv)))}
#zds-tl .mc{outline:calc(1px*var(--inv)) solid rgba(111,108,243,.6)}
#zds-tl .mv{transform:translate(-50%,-50%) scale(var(--inv));padding:1px 5px;border-radius:4px;background:#151515;color:#fff;font:600 10.5px/1.4 ui-sans-serif,system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}
#zds-tl .mv.off{background:#f2555a;color:#151515}
#zds-tl .ml{background:#f2555a}
#zds-tl .ml.h{height:calc(1px*var(--inv))}#zds-tl .ml.v{width:calc(1px*var(--inv))}
#zds-tl .msz{transform-origin:50% 0;transform:translateX(-50%) scale(var(--inv));padding:1px 6px;border-radius:4px;background:#6f6cf3;color:#fff;font:600 10.5px/1.4 ui-sans-serif,system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}
html.zds-measure #root,html.zds-measure #root *{cursor:crosshair!important}
html.zds-tool #root a,html.zds-tool #root button{pointer-events:auto}`;
	document.head.append(tlStyle);
	const layer = document.createElement('div');
	layer.id = 'zds-tl';
	document.body.append(layer);
	const clearTl = () => {
		layer.innerHTML = '';
		layer.style.height = `${document.documentElement.scrollHeight}px`;
		layer.style.setProperty('--inv', String(1 / (viewScale || 1)));
	};
	const put = (cls, css, text = '') => {
		const d = document.createElement('div');
		d.className = cls;
		Object.assign(d.style, css);
		if (text) d.textContent = text;
		layer.append(d);
		return d;
	};
	const boxCss = (r) => ({
		left: `${r.x}px`,
		top: `${r.y}px`,
		width: `${Math.max(0, r.w)}px`,
		height: `${Math.max(0, r.h)}px`
	});
	// Nächstes sichtbares Element (Befunde können auf versteckten Teilen liegen, etwa in einem Dialog)
	const shown = (el) => {
		for (let n = el; n && n !== root; n = n.parentElement) if (visible(n)) return n;
		return null;
	};
	// Stecknadeln: nicht übereinander, sonst rückt die nächste nach rechts
	const placed = [];
	function pin(x, y, text, cls, onClick) {
		const gap = 22 / (viewScale || 1);
		// Am Rand der Seite nicht abschneiden
		x = Math.max(x, gap / 2);
		y = Math.max(y, gap / 2);
		while (placed.some((p) => Math.abs(p.x - x) < gap && Math.abs(p.y - y) < gap)) x += gap;
		placed.push({ x, y });
		const b = document.createElement('button');
		b.type = 'button';
		b.className = `tp ${cls}`;
		b.textContent = text;
		Object.assign(b.style, { left: `${x}px`, top: `${y}px` });
		b.onclick = (e) => {
			e.preventDefault();
			e.stopPropagation();
			onClick();
		};
		layer.append(b);
		return b;
	}
	const focus = (el) => {
		if (!el) return;
		const r = docRect(el);
		toApp({ type: 'focus', y: r.y, h: r.h });
	};

	// Token-Stufen, so wie die Seite sie gerade auflöst (rem, hell oder dunkel)
	function maps() {
		const dark = pageIsDark();
		const fs = getComputedStyle(document.documentElement).fontSize;
		if (tl.maps && tl.maps.dark === dark && tl.maps.fs === fs) return tl.maps;
		const len = (v) => {
			probe.style.cssText = `position:absolute;visibility:hidden;display:block;width:${v}`;
			root.append(probe);
			const w = parseFloat(getComputedStyle(probe).width);
			probe.remove();
			return Math.round(w * 10) / 10;
		};
		const m = {
			dark,
			fs,
			space: new Map(),
			radius: new Map(),
			fontsize: new Map(),
			colors: new Map()
		};
		for (const n of tl.tokens.space ?? []) m.space.set(len(`var(--z-ds-space-${n})`), `space-${n}`);
		for (const n of tl.tokens.radius ?? [])
			m.radius.set(len(`var(--z-ds-border-radius-${n})`), `radius-${n}`);
		for (const n of tl.tokens.fontsize ?? [])
			m.fontsize.set(len(`var(--z-ds-fontsize-${n})`), `fontsize-${n}`);
		for (const n of tl.tokens.colors ?? []) {
			const c = resolve('color', `var(--z-ds-color-${n})`);
			if (c && !m.colors.has(c)) m.colors.set(c, n);
		}
		return (tl.maps = m);
	}
	const rgb = (c) => {
		const m = String(c).match(/[\d.]+/g);
		return m ? m.slice(0, 3).map(Number) : null;
	};
	const hexOf = (c) => {
		const v = rgb(c);
		return v ? `#${v.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}` : '';
	};
	const transparent = (c) => !c || c === 'transparent' || /rgba\(.*,\s*0\)$/.test(c);
	const num = (v) => Math.round((parseFloat(v) || 0) * 10) / 10;
	const lenTok = (kind, v) => (!v ? '0' : (maps()[kind].get(num(v)) ?? ''));
	const colTok = (c) => (transparent(c) ? 'keine' : (maps().colors.get(c) ?? ''));
	const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
	const zdsRoot = (el) => {
		for (let n = el; n && n !== root; n = n.parentElement) {
			if (n.hasAttribute('data-zds-draft')) return null;
			for (const c of n.classList) if (tl.roots[c]) return n;
		}
		return null;
	};
	// Name für Listen und Nachrichten: Baustein (button) oder Block und Teil (teaser title)
	const nameOf = (el) => {
		const k = el.classList[0];
		if (k && tl.roots[k]) return tl.roots[k].slug;
		return k
			? k
					.replace(/^z-/, '')
					.replace('__', ' ')
					.replace(/--[\w-]+$/, '')
					.replace(/[-_]+/g, ' ')
			: el.tagName.toLowerCase();
	};
	const textIn = (el) =>
		ownText(el) ? el : [...el.querySelectorAll('*')].find((n) => ownText(n) && visible(n));

	// ---- Befunde: Nadel an das Element, auf dem zds_check etwas gefunden hat (data-zds-f)
	function drawCheck() {
		for (const el of root.querySelectorAll('[data-zds-f]')) {
			const ids = el.dataset.zdsF.split(' ').map(Number);
			const at = shown(el);
			if (!at) continue;
			const r = docRect(at);
			const on = ids.includes(tl.sel);
			const lead = on ? tl.sel : ids[0];
			if (on) put('tb sel', boxCss(r));
			const lv = ids.some((i) => tl.levels[i] === 'error') ? 'e' : '';
			pin(
				r.x,
				r.y,
				`${lead + 1}${ids.length > 1 ? ` +${ids.length - 1}` : ''}`,
				`${lv}${on ? ' on' : ''}`,
				() => toApp({ type: 'pick', i: lead })
			);
		}
	}

	// ---- Maße: Innen- und Außenabstände, Lücke, Größe; mit festgehaltenem Element der Abstand dazwischen
	function details(el) {
		const cs = getComputedStyle(el);
		const r = el.getBoundingClientRect();
		const side = (p) => ['Top', 'Right', 'Bottom', 'Left'].map((s) => num(cs[`${p}${s}`]));
		const pad = side('padding');
		const mar = side('margin');
		const flex = /flex|grid/.test(cs.display);
		const gap = flex ? num(cs.columnGap !== 'normal' ? cs.columnGap : cs.rowGap) : 0;
		const textEl = textIn(el);
		const tcs = textEl ? getComputedStyle(textEl) : null;
		const size = tcs ? num(tcs.fontSize) : 0;
		return {
			type: 'measure',
			label: nameOf(el),
			cls: [...el.classList].slice(0, 3).join(' ') || el.tagName.toLowerCase(),
			zds: !!zdsRoot(el),
			w: Math.round(r.width / 1),
			h: Math.round(r.height / 1),
			pad: pad.map((v) => ({ v, tok: lenTok('space', v) })),
			mar: mar.map((v) => ({ v, tok: lenTok('space', v) })),
			gap: flex && gap ? { v: gap, tok: lenTok('space', gap) } : null,
			radius: {
				v: num(cs.borderTopLeftRadius),
				tok: lenTok('radius', num(cs.borderTopLeftRadius))
			},
			font: tcs
				? {
						size,
						tok: lenTok('fontsize', size),
						lh:
							tcs.lineHeight === 'normal'
								? 'normal'
								: String(Math.round((parseFloat(tcs.lineHeight) / size) * 100) / 100),
						weight: tcs.fontWeight
					}
				: null,
			color: tcs ? { hex: hexOf(tcs.color), tok: colTok(tcs.color) } : null,
			fill: transparent(cs.backgroundColor)
				? null
				: { hex: hexOf(cs.backgroundColor), tok: colTok(cs.backgroundColor) }
		};
	}
	// Werte neben den Stufen: nur in Entwürfen und eigenem HTML, ZDS-Bausteine gelten als geprüft
	function scanOff() {
		const out = [];
		for (const el of root.querySelectorAll('*')) {
			if (el.closest('svg') || zdsRoot(el) || !visible(el)) continue;
			const cs = getComputedStyle(el);
			const what = [];
			const sides = (p, label) => {
				const v = ['Top', 'Right', 'Bottom', 'Left'].map((s) => num(cs[`${p}${s}`]));
				const bad = [...new Set(v.filter((x) => x > 0 && !lenTok('space', x)))];
				if (bad.length) what.push(`${label} ${bad.join(', ')} px`);
			};
			sides('padding', 'Innen');
			sides('margin', 'Außen');
			if (/flex|grid/.test(cs.display)) {
				const g = num(cs.columnGap !== 'normal' ? cs.columnGap : cs.rowGap);
				if (g > 0 && !lenTok('space', g)) what.push(`Lücke ${g} px`);
			}
			const rad = num(cs.borderTopLeftRadius);
			if (rad > 0 && rad < 99 && !lenTok('radius', rad)) what.push(`Rundung ${rad} px`);
			if (ownText(el)) {
				const s = num(cs.fontSize);
				if (!lenTok('fontsize', s)) what.push(`Schrift ${s} px`);
				if (!colTok(cs.color)) what.push(`Textfarbe ${hexOf(cs.color)}`);
			}
			if (!transparent(cs.backgroundColor) && !colTok(cs.backgroundColor))
				what.push(`Fläche ${hexOf(cs.backgroundColor)}`);
			if (what.length) out.push({ el, what });
		}
		tl.off = out;
		return out;
	}
	function drawBoxModel(el) {
		const r = docRect(el);
		const d = details(el);
		const [pt, pr, pb, pl] = d.pad.map((x) => x.v);
		const [mt, mr, mb, ml] = d.mar.map((x) => x.v);
		const lab = (x, y, item) =>
			item &&
			item.v > 0 &&
			put(`mv${item.tok ? '' : ' off'}`, { left: `${x}px`, top: `${y}px` }, String(item.v));
		if (mt > 0) put('mm', boxCss({ x: r.x, y: r.y - mt, w: r.w, h: mt }));
		if (mb > 0) put('mm', boxCss({ x: r.x, y: r.y + r.h, w: r.w, h: mb }));
		if (ml > 0) put('mm', boxCss({ x: r.x - ml, y: r.y, w: ml, h: r.h }));
		if (mr > 0) put('mm', boxCss({ x: r.x + r.w, y: r.y, w: mr, h: r.h }));
		if (pt) put('mp', boxCss({ x: r.x, y: r.y, w: r.w, h: pt }));
		if (pb) put('mp', boxCss({ x: r.x, y: r.y + r.h - pb, w: r.w, h: pb }));
		if (pl) put('mp', boxCss({ x: r.x, y: r.y + pt, w: pl, h: r.h - pt - pb }));
		if (pr) put('mp', boxCss({ x: r.x + r.w - pr, y: r.y + pt, w: pr, h: r.h - pt - pb }));
		if (d.gap) {
			const kids = [...el.children].filter(visible).map(docRect);
			for (let i = 1; i < kids.length; i++) {
				const a = kids[i - 1];
				const b = kids[i];
				if (b.x >= a.r - 1 && Math.abs(b.y - a.y) < a.h)
					put('mg', boxCss({ x: a.r, y: Math.min(a.y, b.y), w: b.x - a.r, h: Math.max(a.h, b.h) }));
				else if (b.y >= a.y + a.h - 1)
					put(
						'mg',
						boxCss({
							x: Math.min(a.x, b.x),
							y: a.y + a.h,
							w: Math.max(a.w, b.w),
							h: b.y - a.y - a.h
						})
					);
			}
			const [a, b] = kids;
			if (a && b) {
				const row = b.x >= a.r - 1;
				lab(
					row ? (a.r + b.x) / 2 : a.x + a.w / 2,
					row ? a.y + a.h / 2 : (a.y + a.h + b.y) / 2,
					d.gap
				);
			}
		}
		put('mc', boxCss({ x: r.x + pl, y: r.y + pt, w: r.w - pl - pr, h: r.h - pt - pb }));
		put('tb sel', boxCss(r));
		lab(r.x + r.w / 2, r.y + pt / 2, d.pad[0]);
		lab(r.x + r.w / 2, r.y + r.h - pb / 2, d.pad[2]);
		lab(r.x + pl / 2, r.y + r.h / 2, d.pad[3]);
		lab(r.x + r.w - pr / 2, r.y + r.h / 2, d.pad[1]);
		lab(r.x + r.w / 2, r.y - mt / 2, d.mar[0]);
		lab(r.x + r.w / 2, r.y + r.h + mb / 2, d.mar[2]);
		put(
			'msz',
			{ left: `${r.x + r.w / 2}px`, top: `${r.y + r.h + mb + 4 / (viewScale || 1)}px` },
			`${d.label} · ${d.w} × ${d.h}`
		);
	}
	// Abstand zwischen zwei Elementen wie in Figma: rote Linien mit Wert, bei Verschachtelung zu allen Kanten
	function drawDistance(a, b) {
		const A = docRect(a);
		const B = docRect(b);
		const within = (P, Q) =>
			P.x >= Q.x - 0.5 && P.r <= Q.r + 0.5 && P.y >= Q.y - 0.5 && P.y + P.h <= Q.y + Q.h + 0.5;
		const line = (x1, y1, x2, y2) => {
			const v = Math.round(Math.abs(x2 - x1) + Math.abs(y2 - y1));
			if (v < 1) return;
			if (y1 === y2)
				put('ml h', {
					left: `${Math.min(x1, x2)}px`,
					top: `${y1}px`,
					width: `${Math.abs(x2 - x1)}px`
				});
			else
				put('ml v', {
					left: `${x1}px`,
					top: `${Math.min(y1, y2)}px`,
					height: `${Math.abs(y2 - y1)}px`
				});
			put(
				`mv${lenTok('space', v) ? '' : ' off'}`,
				{ left: `${(x1 + x2) / 2}px`, top: `${(y1 + y2) / 2}px` },
				String(v)
			);
		};
		put('tb sel', boxCss(A));
		put('tb sel dash', boxCss(B));
		const [I, O] = within(A, B) ? [A, B] : within(B, A) ? [B, A] : [null, null];
		if (I && O) {
			const cx = I.x + I.w / 2;
			const cy = I.y + I.h / 2;
			line(O.x, cy, I.x, cy);
			line(I.r, cy, O.r, cy);
			line(cx, O.y, cx, I.y);
			line(cx, I.y + I.h, cx, O.y + O.h);
			return;
		}
		const ovY = Math.max(A.y, B.y) < Math.min(A.y + A.h, B.y + B.h);
		const ovX = Math.max(A.x, B.x) < Math.min(A.r, B.r);
		const my = ovY ? (Math.max(A.y, B.y) + Math.min(A.y + A.h, B.y + B.h)) / 2 : B.y + B.h / 2;
		const mx = ovX ? (Math.max(A.x, B.x) + Math.min(A.r, B.r)) / 2 : B.x + B.w / 2;
		if (B.x >= A.r) line(A.r, my, B.x, my);
		else if (A.x >= B.r) line(B.r, my, A.x, my);
		if (B.y >= A.y + A.h) line(mx, A.y + A.h, mx, B.y);
		else if (A.y >= B.y + B.h) line(mx, B.y + B.h, mx, A.y);
	}
	function drawMeasure() {
		if (tl.offAll)
			for (const o of tl.off)
				if (o.el.isConnected && visible(o.el)) put('tb w dash', boxCss(docRect(o.el)));
		const h = tl.hover;
		if (tl.msel && h && h !== tl.msel && root.contains(h)) drawDistance(tl.msel, h);
		else if (tl.msel && root.contains(tl.msel)) drawBoxModel(tl.msel);
		else if (h && root.contains(h)) drawBoxModel(h);
	}
	// Unter dem Zeiger, durch Klickflächen hindurch (etwa den unsichtbaren Link über einem Teaser)
	const pickable = (e) => {
		for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
			if (!root.contains(el) || el === root || layer.contains(el)) continue;
			if (el.matches('[class*="faux"],a[aria-hidden="true"]')) continue;
			return el.closest('svg') ?? el;
		}
		return null;
	};
	root.addEventListener('mousemove', (e) => {
		if (tl.mode !== 'measure') return;
		const el = pickable(e);
		if (el === tl.hover) return;
		tl.hover = el;
		drawTool();
	});
	root.addEventListener('mouseleave', () => {
		if (tl.mode !== 'measure') return;
		tl.hover = null;
		drawTool();
	});
	root.addEventListener(
		'click',
		(e) => {
			if (!tl.mode) return;
			e.preventDefault();
			e.stopPropagation();
			if (tl.mode !== 'measure') return;
			const el = pickable(e);
			tl.msel = el && el !== tl.msel ? el : null;
			tl.hover = null;
			toApp(tl.msel ? details(tl.msel) : { type: 'measure', none: true });
			drawTool();
		},
		true
	);

	// ---- Stresstest: Inhalte quälen, wie sie auf zeit.de vorkommen, und messen, was bricht
	const LONG = [
		'Bundesverfassungsgerichtsentscheidung',
		'Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz',
		'Bildungsgerechtigkeitsdebatte'
	];
	const NAMES = 'Anna-Lena Müller-Lüdenscheidt und Konstantin Oberhausen-Weiß';
	const isTitle = (el) =>
		/^H[1-6]$/.test(el.tagName) || /__(title|headline|heading)\b/.test(el.className);
	const isKicker = (el) => /kicker/.test(el.className);
	const isName = (el) => /author|byline|__name\b|__meta\b|__source\b|__byline/.test(el.className);
	const isSummary = (el) =>
		/summary|__text\b|__lead\b|__description\b|__body\b/.test(el.className) || el.tagName === 'P';
	const MEDIA_BOX =
		'[class*="__image"],[class*="__media"],[class*="placeholder"],figure,picture,[class*="__img"]';
	const textEls = () =>
		[...root.querySelectorAll('*')].filter(
			(el) =>
				ownText(el) &&
				!el.closest('svg,script,style,button,select,option,label,.z-skip-link,[hidden]') &&
				visible(el)
		);
	const ownTextOf = (el) =>
		[...el.childNodes]
			.filter((x) => x.nodeType === 3)
			.map((x) => x.data)
			.join('')
			.trim();
	const setOwnText = (el, text) => {
		const n = [...el.childNodes].find((x) => x.nodeType === 3 && x.data.trim());
		if (n) n.data = text;
	};
	// So lang wie die Obergrenze auf zeit.de: eigener Text, aufgefüllt mit üblichem Nachrichtendeutsch,
	// an einer Wortgrenze geschnitten
	const FILL =
		'und was das für Pendlerinnen und Pendler in den kommenden Jahren bedeutet, erklärt unsere Redaktion mit Stimmen aus Opposition, Wirtschaft und Wissenschaft';
	const fit = (text, n) => {
		let t = text.trim() || 'Text';
		while (t.length < n) t = `${t} ${FILL}`;
		const cut = t.slice(0, n);
		const sp = cut.lastIndexOf(' ');
		return (sp > n * 0.7 ? cut.slice(0, sp) : cut).trim();
	};
	function lists() {
		const out = [];
		for (const el of root.querySelectorAll('ul,ol,[class]')) {
			if (el.closest('.z-header,.z-footer,nav')) continue;
			const kids = [...el.children];
			const items = kids.filter((c) =>
				c.matches('li,article,[class*="teaser"],[class*="__item"],[class*="card"]')
			);
			if (items.length >= 2 && items.length === kids.length && !out.some((o) => o.contains(el)))
				out.push(el);
		}
		return out;
	}
	function applyStress(cases) {
		const on = new Set(cases);
		root.innerHTML = tl.base;
		tag();
		document.documentElement.style.fontSize = on.has('zoom') ? '200%' : '';
		tl.maps = null;
		let k = 0;
		const emptied = [];
		if (on.has('many'))
			for (const l of lists()) {
				const kids = [...l.children];
				for (let i = 0; i < 2; i++) for (const c of kids) l.append(c.cloneNode(true));
			}
		for (const el of textEls()) {
			const t = ownTextOf(el);
			if (on.has('max')) {
				if (isKicker(el)) setOwnText(el, fit(t, tl.lengths.kicker ?? 40));
				else if (isTitle(el)) setOwnText(el, fit(t, tl.lengths.title ?? 70));
				else if (isSummary(el)) setOwnText(el, fit(t, tl.lengths.summary ?? 170));
			}
			if (on.has('long') && (isTitle(el) || isKicker(el)))
				setOwnText(el, isKicker(el) ? LONG[2] : `${LONG[k++ % 2]} ${ownTextOf(el)}`);
			if (on.has('names') && isName(el))
				setOwnText(el, /\d/.test(t) && t.length < 24 ? t.replace(/\d[\d.,]*/g, '12.345') : NAMES);
		}
		if (on.has('noimg'))
			for (const img of root.querySelectorAll('img,picture>source,video')) img.remove();
		if (on.has('empty'))
			for (const l of lists()) {
				l.replaceChildren();
				emptied.push(l);
			}
		tl.dirty = true;
		tl.stress.emptied = emptied;
	}
	function detectStress() {
		const issues = [];
		const add = (kind, el, sev) => {
			if (!el || issues.some((x) => x.el === el)) return;
			issues.push({ kind, el, sev });
		};
		for (const el of textEls()) {
			const cs = getComputedStyle(el);
			const host = cs.display === 'inline' && el.parentElement ? el.parentElement : el;
			const box = host.parentElement ?? root;
			const hb = host.getBoundingClientRect();
			const bb = box.getBoundingClientRect();
			const bcs = getComputedStyle(box);
			const right = bb.right - parseFloat(bcs.paddingRight) - parseFloat(bcs.borderRightWidth);
			const clipped = /hidden|clip/.test(cs.overflow + cs.overflowX + cs.overflowY);
			const sw = host.scrollWidth > host.clientWidth + 1;
			if (clipped && (sw || el.scrollHeight > el.clientHeight + 1)) add('clip', el, 'w');
			else if (sw || hb.right > right + 1) {
				const word = LONG.some((w) => el.textContent.includes(w)) || !/\s/.test(ownTextOf(el));
				add(word ? 'word' : 'overflow', el, 'e');
			}
		}
		for (const el of root.querySelectorAll(MEDIA_BOX)) {
			if (el.parentElement?.closest(MEDIA_BOX)) continue;
			if (el.matches('img,svg') || el.querySelector('img,svg,video,canvas,iframe')) continue;
			const r = el.getBoundingClientRect();
			if (r.height > 24 && r.width > 24) add('media', el, 'w');
		}
		// Seite scrollt seitlich: nur melden, wenn kein Befund oben das schon erklärt. Was in einem
		// eigenen Scrollbereich liegt (Themenleiste, Karussell), schiebt die Seite nicht.
		const de = document.documentElement;
		if (de.scrollWidth > de.clientWidth + 1) {
			const scrolls = (el) => {
				for (let n = el.parentElement; n && n !== root; n = n.parentElement)
					if (/auto|scroll|hidden|clip/.test(getComputedStyle(n).overflowX)) return true;
				return false;
			};
			const wide = [...root.querySelectorAll('*')].filter(
				(el) => visible(el) && el.getBoundingClientRect().right > de.clientWidth + 1 && !scrolls(el)
			);
			const leaf = wide.filter((el) => !wide.some((o) => o !== el && el.contains(o)));
			const known = leaf.some((el) =>
				issues.some((x) => x.el === el || x.el.contains(el) || el.contains(x.el))
			);
			if (!known) add('hscroll', leaf[0] ?? root, 'e');
		}
		for (const l of tl.stress.emptied) {
			if (!l.isConnected) continue;
			const r = l.getBoundingClientRect();
			const holder = l.closest('section,.z-section,[class*="z-"]:not(ul):not(ol)');
			if (r.height < 8) add('empty', holder && holder !== l ? holder : (l.parentElement ?? l), 'w');
		}
		tl.stress.issues = issues.slice(0, 40);
		return tl.stress.issues;
	}
	const STRESS_TEXT = {
		hscroll: ['Seite scrollt seitlich', 'Etwas ist breiter als die Seite.'],
		word: ['Wort zu lang', 'Ein langes Wort passt nicht in die Zeile.'],
		overflow: ['Text läuft über', 'Der Text bricht nicht um und ragt über den Rand.'],
		clip: ['Text abgeschnitten', 'Der Text wird gekürzt. Prüfen, ob das gewollt ist.'],
		media: ['Leere Bildfläche', 'Ohne Bild bleibt eine leere Fläche stehen.'],
		empty: ['Kein leerer Zustand', 'Ohne Einträge steht der Bereich ohne Hinweis da.']
	};
	function drawStress() {
		tl.stress.issues.forEach((x, i) => {
			if (!x.el.isConnected) return;
			const at = shown(x.el);
			if (!at) return;
			const r = docRect(at);
			const w = x.sev === 'w' ? ' w' : '';
			const s = i === tl.sel ? ' sel' : '';
			put(`tb${w}${s}`, boxCss(r));
			put(
				`tlab${w}${s}`,
				{ left: `${r.x}px`, top: `${r.y - 2 / (viewScale || 1)}px` },
				STRESS_TEXT[x.kind][0]
			);
		});
	}
	async function runStress(cases) {
		tl.stress.cases = cases;
		applyStress(cases);
		await frame();
		size();
		const issues = detectStress();
		toApp({
			type: 'stress',
			issues: issues.map((x) => ({
				kind: x.kind,
				sev: x.sev,
				label: STRESS_TEXT[x.kind][0],
				text: STRESS_TEXT[x.kind][1],
				where: nameOf(x.el),
				sample: (x.el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60)
			})),
			width: document.documentElement.clientWidth
		});
		drawTool();
	}

	// ---- Figma: Werte aus Figma neben den gemessenen Werten der Seite
	const tokFig = (t) =>
		t
			? String(t)
					.toLowerCase()
					.replace(/^--z-ds-(color-)?/, '')
					.replace(/\s*\/\s*/g, '-')
					.replace(/\s+/g, '-')
			: '';
	function figmaRows() {
		const rows = [];
		tl.figma.targets.forEach((t, ti) => {
			const el = root.querySelector(t.selector);
			const label = t.label ?? t.selector;
			if (!el) {
				rows.push({
					ti,
					key: 'missing',
					label,
					figma: { text: 'vorhanden', tok: '' },
					code: { text: 'fehlt', tok: '' },
					sev: 'e',
					verdict: `${t.selector} steht nicht in der Vorschau.`,
					who: null
				});
				return;
			}
			const d = details(el);
			const f = t.values ?? {};
			const ftok = t.tokens ?? {};
			const len = (key, name, fv, cv, kind, ftk) => {
				if (fv === undefined || fv === null) return;
				const a = num(fv);
				const b = num(cv);
				if (Math.abs(a - b) < 0.6) return rows.push({ ti, key, ok: true });
				rows.push({
					ti,
					key,
					label: name,
					figma: { text: `${a} px`, tok: ftk || lenTok(kind, a) },
					code: { text: `${b} px`, tok: lenTok(kind, b) }
				});
			};
			if (Array.isArray(f.padding)) {
				const sides = ['oben', 'rechts', 'unten', 'links'];
				const pad = f.padding.map(Number);
				// Gleiche Höhe, anders gebaut (Figma: feste Höhe, Code: Innenabstand oben und unten): kein Unterschied im Bild
				const sameH = f.height !== undefined && Math.abs(+f.height - d.h) < 0.6;
				const diff = pad.map(
					(v, i) => Math.abs(v - d.pad[i].v) >= 0.6 && !(sameH && (i === 0 || i === 2))
				);
				if (!diff.some(Boolean)) rows.push({ ti, key: 'padding', ok: true });
				else
					pad.forEach(
						(v, i) =>
							diff[i] &&
							!(i === 3 && diff[1] && pad[3] === pad[1] && d.pad[3].v === d.pad[1].v) &&
							!(i === 2 && diff[0] && pad[2] === pad[0] && d.pad[2].v === d.pad[0].v) &&
							len(
								`padding-${i}`,
								i === 1 && pad[3] === pad[1] && d.pad[3].v === d.pad[1].v
									? 'Innenabstand seitlich'
									: i === 0 && pad[2] === pad[0] && d.pad[2].v === d.pad[0].v
										? 'Innenabstand oben, unten'
										: `Innenabstand ${sides[i]}`,
								v,
								d.pad[i].v,
								'space',
								tokFig(ftok.padding)
							)
					);
			}
			// Lücke zählt nur, wo es zwei sichtbare Teile gibt (Figma hat oft ausgeblendete Symbol-Plätze)
			if (f.gap !== undefined && [...el.children].filter(visible).length > 1)
				len('gap', 'Lücke', f.gap, d.gap?.v ?? 0, 'space', tokFig(ftok.gap));
			if (f.radius !== undefined)
				len('radius', 'Rundung', f.radius, d.radius.v, 'radius', tokFig(ftok.radius));
			if (f.fontSize !== undefined && d.font)
				len('fontSize', 'Schriftgröße', f.fontSize, d.font.size, 'fontsize', tokFig(ftok.fontSize));
			if (f.height !== undefined) len('height', 'Höhe', f.height, d.h, 'space', '');
			if (f.fontWeight !== undefined && d.font) {
				const same = String(f.fontWeight) === String(d.font.weight);
				rows.push(
					same
						? { ti, key: 'fontWeight', ok: true }
						: {
								ti,
								key: 'fontWeight',
								label: 'Schriftstärke',
								figma: { text: String(f.fontWeight), tok: '' },
								code: { text: String(d.font.weight), tok: '' }
							}
				);
			}
			const col = (key, name, fhex, ftk, code) => {
				if (!fhex && !ftk) return;
				const tok = tokFig(ftk);
				const want = tok ? resolve('color', `var(--z-ds-color-${tok})`) : '';
				const codeHex = code?.hex ?? '';
				const same =
					want && rgb(want) ? hexOf(want) === codeHex : String(fhex).toLowerCase() === codeHex;
				if (same) return rows.push({ ti, key, ok: true });
				rows.push({
					ti,
					key,
					label: name,
					figma: { text: String(fhex || hexOf(want)).toUpperCase(), tok },
					code: { text: codeHex ? codeHex.toUpperCase() : 'keine', tok: code?.tok ?? '' }
				});
			};
			col('background', 'Fläche', f.background, ftok.background, d.fill);
			col('color', 'Textfarbe', f.color, ftok.color, d.color);
		});
		for (const r of rows) {
			if (r.ok || r.verdict) continue;
			const ft = !!r.figma.tok && r.figma.tok !== 'keine';
			const ct = !!r.code.tok && r.code.tok !== 'keine';
			Object.assign(
				r,
				ft && !ct
					? {
							sev: 'e',
							verdict: 'Figma nutzt ein Token, der Code einen freien Wert.',
							who: 'figma'
						}
					: !ft && ct
						? {
								sev: 'w',
								verdict: 'Der Code nutzt ein Token, Figma einen freien Wert.',
								who: 'code'
							}
						: ft && ct
							? {
									sev: 'n',
									verdict: 'Beide nutzen Tokens, aber verschiedene. Das musst du entscheiden.',
									who: null
								}
							: { sev: 'w', verdict: 'Beide Werte liegen neben den Tokens.', who: null }
			);
		}
		return rows;
	}
	const FIG_CSS = {
		padding: (v) => ['padding', v.map((x) => `${x}px`).join(' ')],
		gap: (v) => ['gap', `${v}px`],
		radius: (v) => ['border-radius', `${v}px`],
		background: (v) => ['background-color', v],
		color: (v) => ['color', v],
		fontSize: (v) => ['font-size', `${v}px`],
		fontWeight: (v) => ['font-weight', String(v)],
		height: (v) => ['height', `${v}px`]
	};
	function showFigma() {
		for (const t of tl.figma.targets) {
			const el = root.querySelector(t.selector);
			if (!el) continue;
			const ftok = t.tokens ?? {};
			for (const [k, v] of Object.entries(t.values ?? {})) {
				if (!FIG_CSS[k] || v === undefined || v === null) continue;
				const val =
					(k === 'background' || k === 'color') && ftok[k]
						? `var(--z-ds-color-${tokFig(ftok[k])})`
						: v;
				const target = /color|font/.test(k) ? (textIn(el) ?? el) : el;
				const [p, css] = FIG_CSS[k](val);
				target.style.setProperty(p, css, 'important');
			}
		}
		tl.dirty = true;
	}
	function drawFigma() {
		let n = 0;
		tl.figma.rows.forEach((r, i) => {
			if (r.ok) return;
			n++;
			const t = tl.figma.targets[r.ti];
			const el = t && root.querySelector(t.selector);
			if (!el || !visible(el)) return;
			const R = docRect(el);
			const te = textIn(el);
			const T = te ? docRect(te) : R;
			const at = /^padding/.test(r.key)
				? [R.x + Math.min(10, R.w / 4), R.y + R.h / 2]
				: r.key === 'radius'
					? [R.x, R.y]
					: r.key === 'background'
						? [R.r, R.y]
						: r.key === 'height'
							? [R.x + R.w / 2, R.y + R.h]
							: r.key === 'gap'
								? [R.x + R.w / 2, R.y + R.h / 2]
								: [T.r + 8, T.y + T.h / 2];
			if (i === tl.sel) put('tb sel dash', boxCss(/color|font/i.test(r.key) ? T : R));
			pin(
				at[0],
				at[1],
				String(n),
				`${r.sev === 'e' ? 'e' : r.sev === 'n' ? 'n' : ''}${i === tl.sel ? ' on' : ''}`,
				() => toApp({ type: 'pick', i })
			);
		});
	}

	function drawTool() {
		placed.length = 0;
		clearTl();
		if (tl.mode === 'check') drawCheck();
		if (tl.mode === 'measure') drawMeasure();
		if (tl.mode === 'stress') drawStress();
		if (tl.mode === 'figma') drawFigma();
	}
	function restore() {
		if (tl.dirty) {
			root.innerHTML = tl.base;
			tag();
			tl.dirty = false;
		}
		document.documentElement.style.fontSize = '';
	}
	function setTool(m) {
		if (tl.mode !== (m.mode || '') || m.reset) {
			restore();
			tl.maps = null;
			tl.sel = -1;
			tl.msel = tl.hover = null;
			tl.off = [];
		}
		tl.mode = m.mode || '';
		html.toggle('zds-measure', tl.mode === 'measure');
		html.toggle('zds-tool', !!tl.mode);
		if (m.tokens) tl.tokens = m.tokens;
		if (m.lengths) tl.lengths = m.lengths;
		if (m.roots) tl.roots = m.roots;
		if (m.levels) tl.levels = m.levels;
		if ('offAll' in m) tl.offAll = !!m.offAll;
		if (tl.mode === 'measure' && !('offAll' in m && tl.off.length)) {
			scanOff();
			toApp({
				type: 'off',
				count: tl.off.length,
				list: tl.off.slice(0, 60).map((o) => ({ where: nameOf(o.el), what: o.what }))
			});
		}
		if (tl.mode === 'stress') return runStress(m.cases ?? tl.stress.cases);
		if (tl.mode === 'figma') {
			if (m.targets) tl.figma.targets = m.targets;
			restore();
			tl.figma.rows = figmaRows();
			tl.figma.show = m.show ?? 'code';
			if (tl.figma.show === 'figma') showFigma();
			toApp({ type: 'figma', rows: tl.figma.rows });
		}
		if (!tl.mode) clearTl();
		else drawTool();
		requestAnimationFrame(size);
	}
	function selTool(i) {
		tl.sel = i;
		drawTool();
		if (tl.mode === 'check') {
			const el = root.querySelector(`[data-zds-f~="${i}"]`);
			focus(el && shown(el));
		}
		if (tl.mode === 'stress') focus(tl.stress.issues[i]?.el);
		if (tl.mode === 'figma') {
			const t = tl.figma.targets[tl.figma.rows[i]?.ti];
			focus(t && root.querySelector(t.selector));
		}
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
		if (m.scale) {
			viewScale = +m.scale;
			if (tl.mode) requestAnimationFrame(drawTool);
		}
		// Komponenten: Hell oder Dunkel über die Bühnen-Themen aus dem Paket (stage-themes.css)
		if ('theme' in m) {
			document.body.className = m.theme ? `zds-stage zds-stage--${m.theme}` : '';
			root.className = m.theme ? 'zds-matrix-root' : '';
		}
		if (m.edit) {
			ed.on = !!m.edit.on;
			if (m.edit.roots) ed.roots = m.edit.roots;
			html.toggle('zds-edit', ed.on);
			if (!ed.on) ed.el = null;
			mark();
		}
		if (m.tool) setTool(m.tool);
		if ('toolSel' in m) selTool(+m.toolSel);
		if (m.editSet) editSet(m.editSet);
		if (m.editMove) editMove(+m.editMove);
		if (m.sprite !== undefined) document.getElementById('sprite').innerHTML = m.sprite;
		if (m.html !== undefined) {
			root.innerHTML = m.html;
			tl.base = m.html;
			tl.dirty = false;
			tl.maps = null;
			tag();
			ed.el = null;
			mark();
		}
		if (m.play) requestAnimationFrame(() => play());
		if (m.morph) requestAnimationFrame(() => play({ fast: true }));
		if (m.phase) requestAnimationFrame(() => phase(+m.phase));
		requestAnimationFrame(size);
	});
	new ResizeObserver(() => {
		size();
		if (ed.on) mark();
		if (tl.mode) drawTool();
	}).observe(document.documentElement);
	let rz = 0;
	addEventListener('resize', () => {
		if (mode === 'still') phase(still);
		// Andere Breite: Stresstest neu messen, Werkzeuge neu zeichnen
		clearTimeout(rz);
		rz = setTimeout(() => {
			if (tl.mode === 'stress') runStress(tl.stress.cases);
			else if (tl.mode === 'figma') setTool({ mode: 'figma', show: tl.figma.show });
			else if (tl.mode === 'measure') setTool({ mode: 'measure' });
			else if (tl.mode) drawTool();
		}, 120);
	});
	toApp({ type: 'ready' });
})();
