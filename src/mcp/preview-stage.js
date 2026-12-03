// Läuft in der Seite der Vorschau (eigenes Dokument im iframe), nicht in Node.
// Baut die Seite auf wie die Aufbau-Animation der Component Factory, mit derselben Bildsprache:
// 1 Raster (4-px-Linien, Seitenrand als leises rosa Band; Farben wie bisher, nur dezenter), 2 Flächen (jeder Baustein als Fläche nach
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
	const UNIT = 4;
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
	let viewScale = 1; // wie stark die App die Seite verkleinert; das Raster bleibt im Bild fein (4 px, verkleinert gröber)

	// Farben und Bewegungen wie factory.css (Component Factory)
	const style = document.createElement('style');
	style.textContent = `
#zds-ov{position:absolute;left:0;top:0;width:100%;pointer-events:none;z-index:2147483000;--paper:#fff;--g-blue:rgba(130,145,235,.13);--g-major:rgba(130,145,235,.26);--g-pink:rgba(229,0,125,.1);--band:rgba(229,0,125,.035);--edge:rgba(229,0,125,.2);--a-m:rgba(150,120,230,.1);--a-ml:rgba(140,110,220,.32);--a-t:rgba(110,150,235,.09);--a-tl:rgba(100,140,225,.28);--a-c:rgba(220,110,190,.09);--a-cl:rgba(205,100,185,.3);--a-x:rgba(140,155,185,.08);--a-xl:rgba(130,145,175,.24);--w-line:#d9d9d9;--w-ink:#a3a3a3;--s-fill:#f1f1f1;--s-media:#ececec;--s-icon:#e4e4e4;--s-bar:#e4e4e4;--s-title:#d2d2d2}
#zds-ov.zo-dark{--paper:#121212;--g-blue:rgba(150,165,240,.08);--g-major:rgba(150,165,240,.17);--g-pink:rgba(242,150,200,.08);--band:rgba(229,0,125,.045);--edge:rgba(238,170,211,.22);--a-m:rgba(170,140,235,.12);--a-ml:rgba(170,140,235,.3);--a-t:rgba(140,175,240,.1);--a-tl:rgba(140,175,240,.28);--a-c:rgba(225,140,210,.1);--a-cl:rgba(225,140,210,.3);--a-x:rgba(160,175,200,.08);--a-xl:rgba(160,175,200,.22);--w-line:#333;--w-ink:#6e6e72;--s-fill:#1e1e1e;--s-media:#262626;--s-icon:#2e2e2e;--s-bar:#2a2a2a;--s-title:#3a3a3a}
#zds-ov>div{position:absolute;inset:0}
#zds-ov.zo-fast{--gd:5ms;--gd0:80ms;}
#zds-ov svg{position:absolute;left:0;top:0;overflow:visible}
.zo-paper{background:var(--paper);transition:opacity .9s ease}
.zo-grid .gi line{stroke:var(--g-blue)}
.zo-grid .gb line{stroke:var(--g-pink)}
.zo-grid .band{fill:var(--band)}
.zo-grid .edge{fill:none;stroke:var(--edge);stroke-width:1;shape-rendering:crispEdges}
.zo-grid line{stroke-width:1;shape-rendering:crispEdges}
.zo-grid .band,.zo-grid .edge,.zo-grid .gb{opacity:0;transition:opacity .8s ease}
.zo-grid.zo-frame .band,.zo-grid.zo-frame .edge,.zo-grid.zo-frame .gb{opacity:1}
.zo-grid .gi{transition:opacity .6s ease}
.zo-still line{stroke-dashoffset:0;animation:none}
.p-areas .zo-grid .band,.p-areas .zo-grid .edge,.p-areas .zo-grid .gb{opacity:1}
.p-areas .zo-grid .gi,.p-areas .zo-grid .gb{opacity:.6;transition:opacity .8s ease}
.zo-a{position:absolute;border:1px solid;opacity:0;transform:translateY(6px) scale(.97);transform-origin:50% 0;filter:blur(3px);transition:opacity .9s cubic-bezier(.3,.6,.2,1) calc(var(--k)*var(--step,110ms) + 150ms),transform 1.1s cubic-bezier(.16,1,.3,1) calc(var(--k)*var(--step,110ms) + 150ms),filter .9s ease calc(var(--k)*var(--step,110ms) + 150ms)}
.zo-a.role-media{background:var(--a-m);border-color:var(--a-ml)}
.zo-a.role-text{background:var(--a-t);border-color:var(--a-tl)}
.zo-a.role-control{background:var(--a-c);border-color:var(--a-cl)}
.zo-a.role-meta{background:var(--a-x);border-color:var(--a-xl)}
.p-areas .zo-a{opacity:1;transform:none;filter:none}
.zo-s{position:absolute}
.zo-s.sf{background:var(--s-fill)}.zo-s.si{background:var(--s-icon);border-radius:50%}.zo-s.sm,.zo-s.sc{background:var(--s-media)}.zo-s.so{border:1px solid var(--w-line)}
.zo-wt{position:absolute;display:flex;align-items:center;clip-path:inset(-14px 100% 0 0);transition:clip-path .5s cubic-bezier(.3,.7,.2,1) calc(var(--k)*var(--step,40ms) + 200ms)}
.zo-wt i{display:block;width:100%;height:var(--bar);border-radius:2px;background:var(--s-bar)}
.zo-wt.is-title i{background:var(--s-title)}
.zo-wt b{position:absolute;left:0;bottom:calc(100% - 1px);font:500 8px/10px ui-monospace,Menlo,monospace;letter-spacing:.04em;color:var(--w-ink);white-space:nowrap}
.zo-names{transition:opacity .5s ease}
.zo-lb{position:absolute;transform-origin:0 0;transform:scale(var(--inv,1)) translateY(-50%);padding:0 4px;border-radius:2px;background:var(--paper);color:color-mix(in srgb,var(--w-ink) 55%,transparent);font:400 9px/1.2 ui-monospace,Menlo,monospace;letter-spacing:.02em;white-space:nowrap;opacity:0;translate:0 3px;transition:opacity .4s ease calc(var(--k)*var(--step,90ms) + 300ms),translate .5s cubic-bezier(.2,.8,.2,1) calc(var(--k)*var(--step,90ms) + 300ms)}
.p-areas .zo-lb{opacity:1;translate:0 0}
.zo-struct{display:none}
.zo-g,.zo-areas,.zo-names{transition:opacity .9s ease}
.p-orig .zo-g,.p-orig .zo-areas,.p-orig .zo-names,.p-orig .zo-paper{opacity:0;transition:opacity .9s ease}
.zo-still *{transition-delay:0ms!important}
html.zds-swap *{transition:none!important}
#root [data-zds-go]{cursor:pointer}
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
		// Zeichnet das 4-px-Raster
		// 4-px-Raster; im verkleinerten Bild nur jede Linie, die mindestens 5 px Abstand hat
		let G = UNIT;
		while (G * viewScale < 5) G *= 2;
		let lines = '';
		// Überall dasselbe gleichmäßige Raster, über die ganze Breite: deckungsgleich mit dem Arbeitszustand der App
		for (let x = G; x < W; x += G)
			lines += `<line x1="${x + 0.5}" y1="0" x2="${x + 0.5}" y2="${H}"/>`;
		for (let y = G; y < H; y += G)
			lines += `<line x1="0" y1="${y + 0.5}" x2="${W}" y2="${y + 0.5}"/>`;
		const band = `M${pr.x} 0H${pr.r}V${H}H${pr.x}Z M${I.x} ${I.y}V${I.b}H${I.r}V${I.y}Z`;
		const cells = Math.round((pr.r - pr.x) / UNIT) * Math.round(H / UNIT);
		return {
			html: `<svg class="zo-grid" width="${W}" height="${H}" aria-hidden="true"><defs><clipPath id="zo-ci"><path d="M0 0H${W}V${H}H0Z M${pr.x} 0V${H}H${pr.r}V0Z M${I.x} ${I.y}V${I.b}H${I.r}V${I.y}Z" clip-rule="evenodd"/></clipPath><clipPath id="zo-cb"><path d="${band}" clip-rule="evenodd"/></clipPath></defs><path class="band" d="${band}" fill-rule="evenodd"/><g class="gi" clip-path="url(#zo-ci)">${lines}</g><g class="gb" clip-path="url(#zo-cb)">${lines}</g><rect class="edge" x="${I.x + 0.5}" y="${I.y + 0.5}" width="${I.r - I.x - 1}" height="${I.b - I.y - 1}"/></svg>`,
			call: `grid.build({ unit: ${UNIT}, cols: ${Math.round((pr.r - pr.x) / UNIT)}, rows: ${Math.round(H / UNIT)} })`,
			detail: `${cells.toLocaleString('de-DE')} Zellen`
		};
	}

	// Flächen sitzen im 4-px-Raster: Kanten auf die nächste Linie, dann 1 px nach innen. So liegen
	// sie sauber auf dem Raster, und Nachbarn (Kicker über Titel, Knöpfe in einer Reihe) berühren sich nie.
	const snap = (a) => {
		const x = Math.round(a.x / UNIT) * UNIT;
		const y = Math.round(a.y / UNIT) * UNIT;
		const r = Math.max(x + UNIT, Math.round((a.x + a.w) / UNIT) * UNIT);
		const b = Math.max(y + UNIT, Math.round((a.y + a.h) / UNIT) * UNIT);
		return { x: x + 1, y: y + 1, w: r - x - 2, h: b - y - 2 };
	};
	function areasLayer(m) {
		// Nacheinander von oben nach unten, links nach rechts: jede Fläche kommt weich, eine nach der anderen
		const step = Math.max(35, Math.min(150, 2400 / Math.max(m.areas.length, 1)));
		const order = [...m.areas].sort(
			(p, q) => Math.round(p.y / 24) - Math.round(q.y / 24) || p.x - q.x
		);
		const count = (role) => m.areas.filter((a) => a.role === role).length;
		return {
			html: order
				.map(
					(a, k) =>
						`<div class="zo-a role-${a.role}" style="${box(snap(a))};border-radius:${a.rad}px;--k:${k}"></div>`
				)
				.join(''),
			step,
			time: 600 + m.areas.length * step + 900,
			detail: `${count('text') + count('meta')} Texte · ${count('control')} Bedienelemente · ${count('media')} Bilder`
		};
	}

	/** Namen der Bausteine an ihren Flächen (header, image-header, teaser …), wie im Bauplan. Das Etikett sitzt
	 * auf der oberen Kante, wie ein Reiter, damit es keine Fläche im Baustein verdeckt. */
	function namesLayer() {
		const inv = 1 / (viewScale || 1);
		const minW = 70 * inv;
		const placed = [];
		const out = [];
		for (const el of root.querySelectorAll('[data-zds-layer]')) {
			if (!visible(el)) continue;
			const r = docRect(el);
			if (r.w < minW || r.h < 22 * inv) continue;
			const name = blockName(el).replace(/-(wrapper|container|inner)$/, '');
			if (!name || name === 'page') continue;
			// Kein Etikett über einem anderen
			if (placed.some((p) => Math.abs(p.x - r.x) < 90 * inv && Math.abs(p.y - r.y) < 16 * inv))
				continue;
			placed.push(r);
			out.push(
				`<span class="zo-lb" style="left:${r.x + 8 * inv}px;top:${Math.max(r.y, 9 * inv)}px;--k:${out.length}">${name}</span>`
			);
			if (out.length >= 28) break;
		}
		return { html: out.join(''), inv, count: out.length };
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
	// Keine ganze Seite (Baustein, Zustände, Grafik, Entwurf): Der Aufbau erklärt dort nichts
	const piece = () => !root.querySelector('.z-page');
	function build(m, still = false, fast = false) {
		clear();
		if (still) ov.classList.add('zo-still');
		if (pageIsDark()) ov.classList.add('zo-dark');
		const g = gridLayer();
		const a = areasLayer(m);
		const s = structLayer(m);
		const n = namesLayer();
		ov.innerHTML = `<div class="zo-paper"></div><div class="zo-g">${g.html}</div><div class="zo-areas" style="--step:${fast ? 10 : a.step}ms">${a.html}</div><div class="zo-names" style="--inv:${n.inv};--step:${fast ? 10 : Math.max(40, Math.min(120, 1400 / Math.max(n.count, 1)))}ms">${n.html}</div>`;
		return { g, a, s };
	}
	const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

	// ---- Abläufe
	async function play({ fast = false } = {}) {
		const me = ++run;
		mode = 'play';
		const alive = () => me === run;
		html.remove('zds-still');
		if (piece()) {
			// Einzelteile blenden nur ein
			clear();
			html.remove('zds-hide');
			if (!reduce)
				root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
			mode = 'done';
			if (!fast) toApp({ type: 'phase', phase: DONE });
			// Auch schnell (Fassungswechsel) melden: Erst danach zeigt die App ihre Werkzeuge
			toApp({ type: 'played' });
			return;
		}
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
		// Das Raster steht schon (wie im Arbeitszustand); jetzt kommen Seitenrand und Inhaltskante dazu
		ov.querySelector('.zo-grid')?.classList.add('zo-frame');
		if (!(await step(g.call, g.detail, 900))) return;
		if (!fast) toApp({ type: 'phase', phase: 2 });
		ov.classList.add('p-areas');
		if (!(await step('layout.defineAreas()', a.detail, a.time))) return;
		// Keine graue Zwischenansicht mehr: von den farbigen Flächen direkt zum Inhalt
		if (!fast) toApp({ type: 'phase', phase: 3 });
		if (!fast) toApp({ type: 'phase', phase: DONE });
		ov.classList.add('p-orig');
		html.remove('zds-hide');
		if (!(await step('content.render()', 'im Raster', 1100))) return;
		await sleep(400);
		if (alive()) {
			clear();
			mode = 'done';
			toApp({ type: 'played' });
		}
	}

	function phase(n) {
		// Bricht das einen laufenden Aufbau ab, kommt dessen „played“ nie: dann hier melden
		const cut = mode === 'play';
		run++;
		still = n;
		mode = 'still';
		html.add('zds-still');
		html.toggle('zds-hide', n < DONE);
		if (n >= DONE) {
			clear();
			if (cut) toApp({ type: 'played' });
			return;
		}
		build(measure(), true);
		if (n >= 2) ov.classList.add('p-areas');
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
		figma: { targets: [], show: 'code', rows: [], cmp: '', pos: 50 },
		a11y: { order: [], issues: [] },
		maps: null
	};
	const tlStyle = document.createElement('style');
	tlStyle.textContent = `
#zds-tl{position:absolute;left:0;top:0;width:100%;pointer-events:none;z-index:2147483002;--inv:1}
#zds-tl>*{position:absolute;box-sizing:border-box}
#zds-tl .tp{display:grid;place-items:center;min-width:20px;height:20px;padding:0 6px;margin:0;border:0;border-radius:10px;background:#f0b35a;color:#151515;font:700 11px/1 ui-sans-serif,system-ui,sans-serif;font-variant-numeric:tabular-nums;transform:translate(-50%,-50%) scale(var(--inv));pointer-events:auto;cursor:pointer;box-shadow:0 0 0 1.5px #fff;white-space:nowrap}
#zds-tl .tp.e{background:#f2555a}#zds-tl .tp.n{background:#a3a3a8}
#zds-tl .tp.on{background:#6f6cf3;color:#fff}
#zds-tl .tp.a{min-width:0;height:auto;padding:0;border-radius:0;background:none;box-shadow:none;color:color-mix(in srgb,var(--tl-ink) 60%,transparent);font:500 9.5px/1 ui-sans-serif,system-ui,sans-serif;transform:translate(-120%,-20%) scale(var(--inv))}
#zds-tl .tp.a.e{color:#c2410c;font-weight:700}
#zds-tl .tp.a.on{min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:var(--tl-ink);color:var(--tl-paper,#fff)}
#zds-tl .tp.dot{min-width:0;width:9px;height:9px;padding:0;border-radius:50%;background:#e0a84f;box-shadow:0 0 0 2px rgba(255,255,255,.9),0 1px 3px rgba(0,0,0,.25);opacity:.9;transition:transform .15s ease,opacity .15s ease}
#zds-tl .tp.dot::before{content:'';position:absolute;inset:-7px;border-radius:50%}
#zds-tl .tp.dot:hover{transform:translate(-50%,-50%) scale(calc(var(--inv)*1.35));opacity:1}
#zds-tl .tp.dot.e{background:#e5484d}
#zds-tl .tp.dot.on{width:auto;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#6f6cf3;opacity:1;font-size:10.5px}
#zds-tl .tk{position:absolute;padding:2px 5px;border-radius:4px;background:#1a7f4b;color:#fff;font:600 10px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:nowrap;transform-origin:0 50%;transform:translateY(-50%) scale(var(--inv));pointer-events:auto;box-shadow:0 0 0 1px rgba(255,255,255,.7)}
#zds-tl .tk.low{background:#d5303a}
@keyframes zds-tk-in{from{opacity:0;transform:translate(-6px,-50%) scale(calc(var(--inv)*.8))}}
@keyframes zds-tu-in{from{transform:scaleX(0)}}
#zds-tl .tu{transform-origin:0 50%}
#zds-tl .tu{position:absolute;height:calc(2px*var(--inv));background:#d5303a;border-radius:1px}
#zds-tl .tb{border-radius:2px;outline:calc(2px*var(--inv)) solid #f2555a;outline-offset:calc(1px*var(--inv))}
#zds-tl .tb.w{outline-color:#f0b35a}#zds-tl .tb.sel{outline:calc(2px*var(--inv)) solid #6f6cf3}
#zds-tl .tb.dash{outline-style:dashed;outline-width:calc(1.5px*var(--inv))}
#zds-tl .tlab{transform-origin:0 100%;transform:translateY(-100%) scale(var(--inv));padding:2px 6px;border-radius:5px 5px 5px 0;background:#f2555a;color:#151515;font:600 10.5px/1.35 ui-sans-serif,system-ui,sans-serif;white-space:nowrap}
#zds-tl .tlab.w{background:#f0b35a}#zds-tl .tlab.sel{background:#6f6cf3;color:#fff}
#zds-tl .mp{background:rgba(255,120,200,.16)}
#zds-tl .mm{background:rgba(255,166,41,.14)}
#zds-tl .mg{background:rgba(255,120,200,.16);box-shadow:inset 0 0 0 calc(.5px*var(--inv)) rgba(255,120,200,.5)}
#zds-tl .mh{outline:calc(1px*var(--inv)) solid #0d99ff}
#zds-tl .mh.sel{outline-width:calc(1.5px*var(--inv))}
#zds-tl .mname{transform-origin:0 100%;transform:translateY(calc(-100% - 2px*var(--inv))) scale(var(--inv));color:#0d99ff;font:500 11px/1.2 ui-sans-serif,system-ui,sans-serif;white-space:nowrap;text-shadow:0 0 3px var(--tl-paper,#fff),0 0 3px var(--tl-paper,#fff)}
#zds-tl .mv{transform:translate(-50%,-50%) scale(var(--inv));padding:0 4px;border-radius:3px;background:#ff78c8;color:#fff;font:600 10px/16px ui-sans-serif,system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}
#zds-tl .mv.d{background:#f24822}
#zds-tl .mv.off{background:#fff;color:#c2410c;box-shadow:inset 0 0 0 1px #f59e0b}
#zds-tl .ml{background:#f24822}
#zds-tl .ml.h{height:calc(1px*var(--inv))}#zds-tl .ml.v{width:calc(1px*var(--inv))}
#zds-tl .msz{transform-origin:50% 0;transform:translateX(-50%) scale(var(--inv));padding:0 5px;border-radius:3px;background:#0d99ff;color:#fff;font:600 10px/16px ui-sans-serif,system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}
#zds-tl .fpic{position:absolute;box-shadow:0 1px 2px rgba(0,0,0,.12)}
#zds-tl .fpic img{display:block;width:100%;height:100%}
#zds-tl .fframe{outline:calc(1px*var(--inv)) dashed rgba(21,21,21,.5);outline-offset:calc(3px*var(--inv))}
#zds-tl .fframe.f{outline-color:rgba(107,107,107,.6)}
#zds-tl .ftag{transform-origin:0 100%;transform:translateY(calc(-100% - 6px*var(--inv))) scale(var(--inv));padding:1px 6px;border-radius:3px;background:#151515;color:#fff;font:600 10.5px/16px ui-sans-serif,system-ui,sans-serif;white-space:nowrap}
#zds-tl .ftag.f{background:#6b6b6b}
#zds-tl .ftag.end{transform-origin:100% 100%;transform:translate(-100%,calc(-100% - 6px*var(--inv))) scale(var(--inv))}
#zds-tl .fcut{width:calc(2px*var(--inv));margin-left:calc(-1px*var(--inv));background:#151515;box-shadow:0 0 0 calc(1px*var(--inv)) rgba(255,255,255,.9);pointer-events:auto;cursor:ew-resize;touch-action:none}
#zds-tl .fcut::before{content:'';position:absolute;left:50%;top:50%;width:calc(14px*var(--inv));height:calc(26px*var(--inv));transform:translate(-50%,-50%);border-radius:calc(3px*var(--inv));background:#151515;box-shadow:0 0 0 calc(1px*var(--inv)) rgba(255,255,255,.9)}
#zds-tl .fcut::after{content:'';position:absolute;inset:0 calc(-8px*var(--inv))}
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
		layer.style.setProperty('--tl-paper', pageIsDark() ? '#121212' : '#fff');
		layer.style.setProperty('--tl-ink', pageIsDark() ? '#f2f2f2' : '#151515');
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
		const gap = (/\bdot\b/.test(cls) && !/\bon\b/.test(cls) ? 13 : 22) / (viewScale || 1);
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

	// Antwortkarte: Figma-Links öffnet der Host, Knöpfe wie „Lücke melden“ gehen als Nachricht an Claude
	document.addEventListener(
		'click',
		(e) => {
			const t = /** @type {Element} */ (e.target);
			const open = t.closest?.('[data-zds-open]');
			const ask = t.closest?.('[data-zds-ask]');
			if (!open && !ask) return;
			e.preventDefault();
			e.stopPropagation();
			if (open) toApp({ type: 'open', url: open.getAttribute('data-zds-open') });
			else {
				// data-zds-call: dieselbe Bitte als Aufruf, den die Karte direkt an den Server schicken kann
				let call = null;
				try {
					call = JSON.parse(ask.getAttribute('data-zds-call') || 'null');
				} catch {}
				toApp({ type: 'ask', text: ask.getAttribute('data-zds-ask'), call });
			}
		},
		true
	);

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
			// Dezent: ein kleiner Punkt an der Stelle; die Nummer erst, wenn die Stelle gewählt ist
			pin(r.x, r.y, on ? String(lead + 1) : '', `dot ${lv}${on ? ' on' : ''}`, () =>
				toApp({ type: 'pick', i: lead })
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
			// Wie beim Messen: nur was zu einem Baustein oder Entwurf gehört, nie das Gerüst der Vorschau
			if ((el.matches(SCAFFOLD) && !el.matches(COMPONENT)) || !el.closest(COMPONENT)) continue;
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
		// Wie im Dev Mode von Figma: beim Überfahren nur Rahmen, Name, Größe und Innenabstand;
		// den Außenabstand erst am festgehaltenen Element
		const held = tl.msel === el;
		if (held && mt > 0) put('mm', boxCss({ x: r.x, y: r.y - mt, w: r.w, h: mt }));
		if (held && mb > 0) put('mm', boxCss({ x: r.x, y: r.y + r.h, w: r.w, h: mb }));
		if (held && ml > 0) put('mm', boxCss({ x: r.x - ml, y: r.y, w: ml, h: r.h }));
		if (held && mr > 0) put('mm', boxCss({ x: r.x + r.w, y: r.y, w: mr, h: r.h }));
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
		put(`mh${held ? ' sel' : ''}`, boxCss(r));
		const inv = 1 / (viewScale || 1);
		const docH = document.documentElement.scrollHeight;
		// Name über dem Element; ganz oben im Bild rutscht er hinein, sonst wäre er abgeschnitten
		put('mname', { left: `${r.x}px`, top: `${r.y < 16 * inv ? r.y + 18 * inv : r.y}px` }, d.label);
		lab(r.x + r.w / 2, r.y + pt / 2, d.pad[0]);
		lab(r.x + r.w / 2, r.y + r.h - pb / 2, d.pad[2]);
		// Seitlicher Innenabstand schmaler als das Etikett: außen daneben, sonst verdeckt es den Inhalt
		const thin = (v) => v < 24 * inv;
		const out = 14 * inv;
		lab(thin(pl) && r.x > 2 * out ? r.x - out : r.x + pl / 2, r.y + r.h / 2, d.pad[3]);
		lab(
			thin(pr) && r.x + r.w + 2 * out < innerWidth ? r.x + r.w + out : r.x + r.w - pr / 2,
			r.y + r.h / 2,
			d.pad[1]
		);
		if (held) {
			lab(r.x + r.w / 2, r.y - mt / 2, d.mar[0]);
			lab(r.x + r.w / 2, r.y + r.h + mb / 2, d.mar[2]);
		}
		put(
			'msz',
			{
				left: `${r.x + r.w / 2}px`,
				// Unter dem Element; am unteren Bildrand innen, sonst schneidet der Rahmen die Größe ab
				top: `${
					r.y + r.h + (held ? mb : 0) + 24 * inv > docH
						? r.y + r.h - 22 * inv
						: r.y + r.h + (held ? mb : 0) + 5 * inv
				}px`
			},
			`${d.w} × ${d.h}`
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
				`mv d${lenTok('space', v) ? '' : ' off'}`,
				{ left: `${(x1 + x2) / 2}px`, top: `${(y1 + y2) / 2}px` },
				String(v)
			);
		};
		put('mh sel', boxCss(A));
		put('mh', boxCss(B));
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
	// Messen lässt sich nur, was zum Designsystem gehört: ein Element mit z-Klasse (oder ein markierter Entwurf)
	// und alles darin. Das Gerüst der Vorschau (zds-…: Tabelle der Zustände, Beschriftungen, Rahmen) nie.
	const COMPONENT = '[class^="z-"],[class*=" z-"],[data-zds-draft]';
	const SCAFFOLD = '[class^="zds-"],[class*=" zds-"]';
	const pickable = (e) => {
		for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
			if (!root.contains(el) || el === root || layer.contains(el)) continue;
			if ((el.matches(SCAFFOLD) && !el.matches(COMPONENT)) || !el.closest(COMPONENT)) continue;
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
	// Figma-Fassung als Bild: das PNG aus Figma, sonst aus den Figma-Daten nachgestellt (in der Schrift
	// der Seite, damit nur zählt, was Figma anders festlegt)
	function figmaPicture(p, el) {
		const box = document.createElement('div');
		box.className = 'fpic';
		Object.assign(box.style, { width: `${p.w}px`, height: `${p.h}px` });
		if (p.src) {
			const img = document.createElement('img');
			img.src = p.src;
			img.alt = '';
			box.append(img);
			return box;
		}
		const d = p.draw ?? {};
		const te = textIn(el);
		const font = getComputedStyle(te ?? el).fontFamily;
		const pad = (d.pad ?? [0, 0, 0, 0]).map((v) => `${v}px`).join(' ');
		const inner = document.createElement('div');
		Object.assign(inner.style, {
			width: '100%',
			height: '100%',
			boxSizing: 'border-box',
			display: 'flex',
			alignItems: 'center',
			justifyContent: 'center',
			padding: pad,
			borderRadius: `${d.radius ?? 0}px`,
			background: d.bg,
			color: d.color,
			font: `${d.weight ?? 400} ${d.size ?? 16}px/1 ${font}`,
			whiteSpace: 'nowrap',
			overflow: 'hidden'
		});
		inner.textContent = d.text ?? '';
		box.append(inner);
		return box;
	}
	function drawCompare() {
		const inv = 1 / (viewScale || 1);
		tl.figma.targets.forEach((t) => {
			if (!t.picture) return;
			const el = root.querySelector(t.selector);
			if (!el || !visible(el)) return;
			const R = docRect(el);
			const p = t.picture;
			const W = document.documentElement.clientWidth;
			const tag = (x, y, text, cls = '') =>
				put(`ftag${cls}`, { left: `${x}px`, top: `${y}px` }, text);
			if (tl.figma.cmp === 'side') {
				const gap = 32 * inv;
				const right = R.r + gap + p.w <= W - 8;
				const x = right ? R.r + gap : R.x;
				const y = right ? R.y : R.y + R.h + gap;
				const pic = figmaPicture(p, el);
				Object.assign(pic.style, { left: `${x}px`, top: `${y}px` });
				layer.append(pic);
				put('fframe', boxCss({ x: R.x, y: R.y, w: R.w, h: R.h }));
				put('fframe f', boxCss({ x, y, w: p.w, h: p.h }));
				tag(R.x, R.y, `Code · ${Math.round(R.w)} × ${Math.round(R.h)}`);
				tag(x, y, `Figma · ${p.w} × ${p.h}`, ' f');
			}
			if (tl.figma.cmp === 'wipe') {
				const pic = figmaPicture(p, el);
				const pos = Math.max(0, Math.min(100, tl.figma.pos));
				Object.assign(pic.style, {
					left: `${R.x}px`,
					top: `${R.y}px`,
					clipPath: `inset(0 0 0 ${pos}%)`
				});
				layer.append(pic);
				const cut = R.x + (p.w * pos) / 100;
				// Der Strich lässt sich direkt in der Vorschau ziehen
				const bar = put('fcut', {
					left: `${cut}px`,
					top: `${R.y - 10 * inv}px`,
					height: `${Math.max(R.h, p.h) + 20 * inv}px`
				});
				bar.title = 'Ziehen: links Code, rechts Figma';
				bar.onpointerdown = (e) => {
					e.preventDefault();
					bar.setPointerCapture(e.pointerId);
					const move = (ev) => {
						const x = ev.clientX + scrollX;
						tl.figma.pos = Math.max(0, Math.min(100, ((x - R.x) / p.w) * 100));
						// Nur Bild und Strich bewegen, nicht neu zeichnen: sonst geht der gefasste Strich verloren
						pic.style.clipPath = `inset(0 0 0 ${tl.figma.pos}%)`;
						bar.style.left = `${R.x + (p.w * tl.figma.pos) / 100}px`;
						toApp({ type: 'figpos', pos: Math.round(tl.figma.pos) });
					};
					bar.onpointermove = move;
					bar.onpointerup = () => (bar.onpointermove = null);
				};
				tag(R.x, R.y, 'Code');
				tag(R.x + Math.max(R.w, p.w), R.y, 'Figma', ' f end');
				if (Math.abs(R.w - p.w) > 0.6 || Math.abs(R.h - p.h) > 0.6)
					put('fframe f', boxCss({ x: R.x, y: R.y, w: p.w, h: p.h }));
			}
		});
	}
	function drawFigma() {
		if (tl.figma.cmp) drawCompare();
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

	// ---- A11y: Reihenfolge beim Vorlesen und für die Tastatur, fehlende Namen, Kontraste
	const KIND = {
		a: 'Link',
		button: 'Knopf',
		select: 'Auswahlliste',
		textarea: 'Textfeld',
		summary: 'Aufklapper',
		img: 'Bild',
		svg: 'Bild',
		checkbox: 'Kontrollkästchen',
		radio: 'Auswahl',
		tab: 'Reiter',
		link: 'Link',
		switch: 'Schalter'
	};
	const squash = (t) => (t || '').trim().replace(/\s+/g, ' ');
	// Name, wie ihn ein Screenreader vorliest (vereinfacht): aria-labelledby, aria-label, alt, Text, title
	function spokenName(el) {
		const by = (el.getAttribute('aria-labelledby') || '')
			.split(/\s+/)
			.map((id) => id && document.getElementById(id)?.textContent)
			.filter(Boolean)
			.join(' ');
		if (squash(by)) return squash(by);
		if (el.getAttribute('aria-label')) return squash(el.getAttribute('aria-label'));
		if (el.tagName === 'IMG') return squash(el.getAttribute('alt'));
		if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
			const label =
				(el.id && root.querySelector(`label[for="${CSS.escape(el.id)}"]`)) || el.closest('label');
			return squash(label?.textContent || el.getAttribute('placeholder') || el.value);
		}
		const text = squash(el.textContent);
		if (text) return text;
		const inner = el.querySelector('img[alt], [aria-label], svg title');
		return squash(
			inner?.getAttribute('alt') ||
				inner?.getAttribute('aria-label') ||
				inner?.textContent ||
				el.title
		);
	}
	// Farben mischt die Zeichenfläche: jede Schreibweise (oklch, color-mix) und halbdurchsichtige Flächen
	let ink = null;
	function paintOver(colors) {
		ink ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
		ink.canvas.width = ink.canvas.height = 1;
		ink.clearRect(0, 0, 1, 1);
		for (const c of colors) {
			ink.fillStyle = c;
			ink.fillRect(0, 0, 1, 1);
		}
		return [...ink.getImageData(0, 0, 1, 1).data].slice(0, 3);
	}
	const lum = (c) => {
		const [r, g, b] = c.map((v) => {
			const x = v / 255;
			return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
		});
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	};
	// Kontrast eines Textes zu seinem Grund; null, wenn ein Bild oder Verlauf dahinter liegt (nicht messbar)
	function contrastOf(el) {
		const grounds = [];
		for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
			const cs = getComputedStyle(n);
			if (cs.backgroundImage !== 'none' || n.tagName === 'IMG') return null;
			if (!transparent(cs.backgroundColor)) grounds.unshift(cs.backgroundColor);
		}
		const bg = paintOver([pageIsDark() ? '#121212' : '#fff', ...grounds]);
		const cs = getComputedStyle(el);
		const fg = paintOver([`rgb(${bg.join(',')})`, cs.color]);
		const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
		const size = parseFloat(cs.fontSize) || 16;
		const big = size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700);
		return { ratio: (hi + 0.05) / (lo + 0.05), need: big ? 3 : 4.5 };
	}
	function scanA11y() {
		const stops = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex]';
		const all = [...root.querySelectorAll(`${stops},h1,h2,h3,h4,h5,h6,img,[role=img]`)].filter(
			(el) =>
				visible(el) && !el.closest('[aria-hidden="true"],[inert]') && !el.closest('.zds-piece__tag')
		);
		const issues = [];
		let level = 0;
		const order = [];
		for (const el of all) {
			const tagName = el.tagName.toLowerCase();
			const heading = /^h[1-6]$/.test(tagName) ? +tagName[1] : 0;
			const picture = tagName === 'img' || el.getAttribute('role') === 'img';
			const stop = el.matches(stops) && !el.disabled && el.tabIndex >= 0;
			if (!heading && !picture && !stop) continue;
			// Bilder mit leerem alt sind Schmuck: Sie werden nicht vorgelesen
			if (picture && tagName === 'img' && el.getAttribute('alt') === '') continue;
			const name = spokenName(el);
			const kind = heading
				? `Überschrift ${heading}`
				: (KIND[el.getAttribute('role')] ??
					KIND[el.type] ??
					KIND[tagName] ??
					(stop ? 'Feld' : 'Element'));
			const i = order.push({ el, kind, name: name.slice(0, 80), stop }) - 1;
			if (!name)
				issues.push({
					el,
					at: i,
					kind: picture ? 'alt' : 'name',
					label: picture ? 'Bild ohne Beschreibung' : `${kind} ohne Namen`,
					text: picture
						? 'Ein Screenreader liest nur „Bild“ oder den Dateinamen vor.'
						: 'Ein Screenreader kann nicht sagen, was hier passiert.',
					fix: picture
						? 'alt mit einer kurzen Beschreibung, bei Schmuckbildern alt=""'
						: 'sichtbaren Text oder aria-label ergänzen'
				});
			if (heading) {
				if (level && heading > level + 1)
					issues.push({
						el,
						at: i,
						kind: 'heading',
						label: `Überschrift springt von ${level} auf ${heading}`,
						text: 'Wer per Überschriften springt, vermutet eine fehlende Ebene.',
						fix: `Ebene ${level + 1} verwenden`
					});
				level = heading;
			}
		}
		// Kontraste: je Paar aus Schrift und Grund nur die erste Stelle, sonst zählt jede Zeile einzeln.
		// Alle gemessenen Texte merkt sich die Ansicht für die Etiketten an der Seite.
		const seen = new Set();
		const texts = [];
		for (const el of root.querySelectorAll('*')) {
			if (!ownText(el) || !visible(el) || el.closest('.zds-piece__tag,[aria-hidden="true"]'))
				continue;
			const c = contrastOf(el);
			if (c && texts.length < 80) texts.push({ el, ratio: c.ratio, need: c.need });
			if (!c || c.ratio >= c.need - 0.05) continue;
			const key = `${nameOf(el)}|${Math.round(c.ratio * 10)}`;
			if (seen.has(key)) continue;
			seen.add(key);
			const de = (n) => n.toFixed(1).replace('.', ',');
			issues.push({
				el,
				at: -1,
				kind: 'contrast',
				label: `${nameOf(el)}: Kontrast ${de(c.ratio)} : 1`,
				text: `Gefordert sind ${de(c.need)} : 1${c.need === 3 ? ' (große Schrift)' : ''}. „${squash(el.textContent).slice(0, 40)}“`,
				fix: 'dunklere Textfarbe aus den Tokens (text-100 oder text-70) oder einen anderen Grund'
			});
		}
		// fresh: Die Etiketten erscheinen nach einer neuen Messung nacheinander, beim bloßen Neuzeichnen nicht.
		tl.a11y = { order, issues: issues.slice(0, 40), texts, fresh: !reduce };
		toApp({
			type: 'a11y',
			order: order.map(({ kind, name, stop }) => ({ kind, name, stop })),
			issues: tl.a11y.issues.map(({ el, ...x }) => x),
			texts: { count: texts.length, low: texts.filter((t) => t.ratio < t.need - 0.05).length }
		});
	}
	// Gewählt wird über eine Nummer: erst die Reihenfolge, danach die Auffälligkeiten
	const a11yEl = (i) => tl.a11y.order[i]?.el ?? tl.a11y.issues[i - tl.a11y.order.length]?.el;
	function drawA11y() {
		const { order, issues } = tl.a11y;
		const bad = new Set(issues.filter((x) => x.at >= 0).map((x) => x.at));
		order.forEach((o, i) => {
			if (!o.el.isConnected) return;
			const r = docRect(o.el);
			const on = tl.sel === i;
			if (on) put('tb sel', boxCss(r));
			pin(r.x, r.y, String(i + 1), `a${bad.has(i) ? ' e' : ''}${on ? ' on' : ''}`, () =>
				toApp({ type: 'pick', i })
			);
		});
		const sel = tl.sel >= order.length ? issues[tl.sel - order.length] : null;
		if (sel?.el.isConnected) put('tb sel', boxCss(docRect(sel.el)));
		// Gemessener Kontrast als Etikett am Ende der letzten Textzeile: grün reicht, rot reicht nicht.
		const right = docRect(root).x + docRect(root).w;
		const fresh = tl.a11y.fresh;
		tl.a11y.fresh = false;
		let step = 0;
		for (const t of tl.a11y.texts ?? []) {
			if (!t.el.isConnected) continue;
			const node = [...t.el.childNodes].find((n) => n.nodeType === 3 && n.data.trim());
			const range = document.createRange();
			range.selectNodeContents(node);
			const line = [...range.getClientRects()].at(-1);
			if (!line) continue;
			const box = docRect(t.el);
			const own = t.el.getBoundingClientRect();
			const x = box.x + (line.right - own.left);
			const y = box.y + (line.top - own.top) + line.height / 2;
			const low = t.ratio < t.need - 0.05;
			const chip = put(
				`tk${low ? ' low' : ''}`,
				{},
				`${t.ratio.toFixed(t.ratio < 10 ? 2 : 1).replace('.', ',')}:1`
			);
			chip.title = `Gemessen ${t.ratio.toFixed(2).replace('.', ',')}:1, verlangt ${String(t.need).replace('.', ',')}:1`;
			// Passt das Etikett nicht mehr neben den Text, sitzt es am rechten Rand über dem Zeilenende.
			const w = chip.offsetWidth / (viewScale || 1) + 6;
			Object.assign(chip.style, { left: `${Math.min(x + 6, right - w)}px`, top: `${y}px` });
			const delay = `${120 + step++ * 140}ms`;
			if (fresh) chip.style.animation = `zds-tk-in 260ms cubic-bezier(.2,0,0,1) ${delay} both`;
			if (low)
				put('tu', {
					...(fresh ? { animation: `zds-tu-in 320ms cubic-bezier(.2,0,0,1) ${delay} both` } : {}),
					left: `${box.x + (line.left - own.left)}px`,
					top: `${box.y + (line.bottom - own.top)}px`,
					width: `${line.width}px`
				});
		}
	}

	function drawTool() {
		placed.length = 0;
		clearTl();
		if (tl.mode === 'a11y') drawA11y();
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
		if (tl.mode === 'a11y') scanA11y();
		if (tl.mode === 'stress') return runStress(m.cases ?? tl.stress.cases);
		if (tl.mode === 'figma') {
			if (m.targets) tl.figma.targets = m.targets;
			restore();
			tl.figma.rows = figmaRows();
			tl.figma.show = m.show ?? 'code';
			tl.figma.cmp = m.cmp ?? '';
			tl.figma.pos = Number.isFinite(m.pos) ? m.pos : 50;
			if (tl.figma.show === 'figma') showFigma();
			toApp({ type: 'figma', rows: tl.figma.rows });
		}
		if (!tl.mode) clearTl();
		else {
			drawTool();
			// Das Bedienfeld verändert beim Öffnen die Breite: danach noch einmal zeichnen
			setTimeout(() => tl.mode && drawTool(), 350);
		}
		requestAnimationFrame(size);
	}
	function selTool(i) {
		tl.sel = i;
		drawTool();
		if (tl.mode === 'check') {
			const el = root.querySelector(`[data-zds-f~="${i}"]`);
			focus(el && shown(el));
		}
		if (tl.mode === 'a11y') focus(a11yEl(i));
		if (tl.mode === 'stress') focus(tl.stress.issues[i]?.el);
		if (tl.mode === 'figma') {
			const t = tl.figma.targets[tl.figma.rows[i]?.ti];
			focus(t && root.querySelector(t.selector));
		}
	}

	// Strecke: Links und Knöpfe mit dem genannten Text führen zur Zielseite (data-zds-go), der Klick geht an die App
	let flowLinks = [];
	function markLinks() {
		if (!flowLinks.length) return;
		for (const el of root.querySelectorAll('a,button,[role=button]')) {
			const text = squash(el.getAttribute('aria-label') || el.textContent).toLowerCase();
			const hit = text && flowLinks.find((l) => text.includes(l.text.toLowerCase()));
			if (hit) el.setAttribute('data-zds-go', hit.to);
		}
	}
	document.addEventListener(
		'click',
		(e) => {
			const go = !tl.mode && !ed.on && e.target.closest?.('[data-zds-go]');
			if (!go) return;
			e.preventDefault();
			e.stopPropagation();
			toApp({ type: 'goto', to: go.getAttribute('data-zds-go') });
		},
		true
	);

	// Teil-Update: Nur bei gleichem Aufbau (gleiche Elemente in gleicher Reihenfolge). Attribute und eigener
	// Text der Elemente werden übernommen; geänderte Elemente leuchten kurz auf. Sonst false (ganz neu).
	function patchRoot(html) {
		const tpl = document.createElement('template');
		tpl.innerHTML = html;
		const now = [...root.querySelectorAll('*')];
		const next = [...tpl.content.querySelectorAll('*')];
		if (now.length !== next.length || now.some((x, i) => x.tagName !== next[i].tagName))
			return false;
		const changed = [];
		now.forEach((x, i) => {
			const y = next[i];
			let diff = false;
			for (const at of [...y.attributes])
				if (x.getAttribute(at.name) !== at.value) {
					x.setAttribute(at.name, at.value);
					diff = true;
				}
			for (const at of [...x.attributes])
				// Eigene Markierungen der Vorschau (data-zds-…) bleiben, sie stehen nicht im neuen Markup
				if (!y.hasAttribute(at.name) && !at.name.startsWith('data-zds-')) {
					x.removeAttribute(at.name);
					diff = true;
				}
			const tx = [...x.childNodes].filter((n) => n.nodeType === 3);
			const ty = [...y.childNodes].filter((n) => n.nodeType === 3);
			tx.forEach((n, k) => {
				if (ty[k] && n.data !== ty[k].data) {
					n.data = ty[k].data;
					diff = true;
				}
			});
			// Unsichtbare Klickflächen (Faux-Link über dem ganzen Teaser) nicht markieren, sonst leuchtet alles auf
			if (diff && !x.matches('[aria-hidden="true"],[class*="faux"]')) changed.push(x);
		});
		for (const el of changed) {
			// Nur das äußerste geänderte Element markieren, damit nicht alles aufleuchtet
			if (changed.some((o) => o !== el && o.contains(el))) continue;
			el.setAttribute('data-zds-changed', '');
			setTimeout(() => el.removeAttribute('data-zds-changed'), 1400);
		}
		toApp({ type: 'patched', count: changed.length });
		return true;
	}

	// Prototypen: data-zds-show="x" an einem Knopf, Link, Chip oder Radio zeigt das Element mit
	// data-zds-panel="x" und blendet dessen Geschwister mit data-zds-panel aus (Tabs, Filter, Ansichten)
	// Nach jedem Wechsel: Zähler (data-zds-count="CSS-Selektor" zählt sichtbare Treffer) und Toasts in
	// Bereichen (sichtbar = geöffnet, wie nach einer Handlung; sie stehen unten im sichtbaren Ausschnitt)
	function syncProto() {
		for (const el of root.querySelectorAll('[data-zds-count]')) {
			let n = 0;
			try {
				n = [...root.querySelectorAll(el.getAttribute('data-zds-count'))].filter(
					(x) => !x.closest('[hidden]')
				).length;
			} catch {}
			el.textContent = String(n);
		}
		for (const t of root.querySelectorAll('[data-zds-panel] .z-notification[popover]')) {
			try {
				if (t.closest('[hidden]')) t.hidePopover();
				else t.showPopover();
			} catch {}
		}
	}
	function showPanel(ctrl) {
		const name = ctrl.getAttribute('data-zds-show');
		const panel = name && root.querySelector(`[data-zds-panel="${CSS.escape(name)}"]`);
		if (!panel) return false;
		for (const sib of panel.parentElement.children)
			if (sib.hasAttribute('data-zds-panel')) sib.hidden = sib !== panel;
		const group = ctrl.closest('[role=tablist],fieldset,.z-button-group') ?? ctrl.parentElement;
		for (const c of group.querySelectorAll('[data-zds-show]')) {
			const on = c === ctrl;
			if (c.getAttribute('role') === 'tab') c.setAttribute('aria-selected', String(on));
			else if (c.tagName === 'BUTTON') c.setAttribute('aria-pressed', String(on));
		}
		syncProto();
		return true;
	}
	document.addEventListener('click', (e) => {
		if (tl.mode || ed.on) return;
		const ctrl = e.target.closest?.('[data-zds-show]');
		if (ctrl && !ctrl.matches('input') && showPanel(ctrl) && ctrl.matches('a')) e.preventDefault();
	});
	document.addEventListener('change', (e) => {
		if (tl.mode || ed.on) return;
		if (e.target.matches?.('input[data-zds-show]')) showPanel(e.target);
	});

	// ---- Formulare im Prototyp: prüfen wie echt (Idee aus A2UI), nichts senden
	// Regeln nur aus HTML (required, type=email, minlength, pattern, min/max) über el.validity.
	// Fehler im Markup der Bausteine: .z-input/.z-textarea/.z-select mit --error, __error und
	// aria-invalid; Checkbox mit --error, aria-describedby und <p class="z-checkbox__error"> darunter;
	// Newsletter Signup schreibt in sein Fehlerfeld (aria-live). Eigener Text: data-zds-error am Feld.
	// Der Klick auf den Absende-Knopf wird auf window geprüft, also vor dem Strecken-Klick
	// (data-zds-go, document/capture): Erst wenn alles stimmt, darf der Knopf die Seite wechseln.
	const FIELD_KINDS = ['z-input', 'z-textarea', 'z-select'];
	const formUndo = new Map(); // Feld → stellt den Zustand vor dem Fehler wieder her
	let formErrorId = 0;
	const inForm = (el) => root.contains(el) && !el.closest('[hidden]');
	function fieldMessage(el) {
		const own = el.getAttribute('data-zds-error');
		if (own) return own;
		// Ein Text, den der Baustein schon mitbringt (errorText), ist für dieses Feld geschrieben: Er
		// gilt für ein leeres Feld; ein Tippfehler bekommt den genaueren Text dazu
		const kind = FIELD_KINDS.find((k) => el.classList.contains(`${k}__field`));
		const box = kind && el.closest(`.${kind}`);
		const preset = box && squash(box.querySelector(`.${kind}__error`)?.textContent);
		const v = el.validity;
		if (v.valueMissing) {
			if (preset) return preset;
			if (el.type === 'checkbox') return 'Bitte bestätigen.';
			if (el.type === 'radio') return 'Bitte eine Möglichkeit wählen.';
			if (el.tagName === 'SELECT') return 'Bitte auswählen.';
			return 'Bitte ausfüllen.';
		}
		if (v.typeMismatch && el.type === 'email')
			return 'Bitte eine vollständige E-Mail-Adresse eingeben.';
		if (v.typeMismatch && el.type === 'url')
			return 'Bitte eine vollständige Adresse eingeben, etwa https://www.zeit.de.';
		if (v.tooShort || tooShort(el)) return `Bitte mindestens ${el.minLength} Zeichen eingeben.`;
		if (v.tooLong) return `Bitte höchstens ${el.maxLength} Zeichen eingeben.`;
		if (v.rangeUnderflow) return `Bitte mindestens ${el.min} eingeben.`;
		if (v.rangeOverflow) return `Bitte höchstens ${el.max} eingeben.`;
		if (v.patternMismatch) return el.title || preset || 'Bitte im angegebenen Format eingeben.';
		return preset || el.validationMessage || 'Bitte prüfen.';
	}
	// minlength meldet der Browser nur nach einer Eingabe von Hand, nicht für vorbefüllte Werte
	const tooShort = (el) =>
		el.minLength > 0 && el.value.length > 0 && el.value.length < el.minLength;
	const fieldValid = (el) => el.validity.valid && !tooShort(el);
	function showFieldError(el, text, form) {
		formUndo.get(el)?.();
		const undo = [];
		const attr = (node, name, value) => {
			const old = node.getAttribute(name);
			node.setAttribute(name, value);
			undo.push(() => (old === null ? node.removeAttribute(name) : node.setAttribute(name, old)));
		};
		const addClass = (node, cls) => {
			if (node.classList.contains(cls)) return;
			node.classList.add(cls);
			undo.push(() => node.classList.remove(cls));
		};
		const errorText = (node) => {
			const old = { text: node.textContent, hidden: node.hidden };
			node.textContent = text;
			node.hidden = false;
			undo.push(() => {
				node.textContent = old.text;
				node.hidden = old.hidden;
			});
		};
		const describe = (node, id) => {
			const ids = (node.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
			if (!ids.includes(id)) attr(node, 'aria-describedby', [...ids, id].join(' '));
		};
		const newError = (cls, after, inside) => {
			const p = document.createElement('p');
			p.className = cls;
			p.id = el.id ? `${el.id}-error` : `zds-form-error-${++formErrorId}`;
			p.textContent = text;
			if (inside) inside.append(p);
			else after.after(p);
			undo.push(() => p.remove());
			return p;
		};
		attr(el, 'aria-invalid', 'true');
		const kind = FIELD_KINDS.find((k) => el.classList.contains(`${k}__field`));
		const box = kind && el.closest(`.${kind}`);
		const check = el.type === 'checkbox' && el.closest('.z-checkbox');
		if (box) {
			addClass(box, `${kind}--error`);
			const err = box.querySelector(`.${kind}__error`) ?? newError(`${kind}__error`, null, box);
			if (!err.id) attr(err, 'id', `zds-form-error-${++formErrorId}`);
			errorText(err);
			describe(el, err.id);
		} else if (check) {
			addClass(check, 'z-checkbox--error');
			const next = check.nextElementSibling;
			const err = next?.classList.contains('z-checkbox__error')
				? next
				: newError('z-checkbox__error', check);
			errorText(err);
			describe(el, err.id);
		} else {
			// Ohne eigenes Fehlerfeld (Radio, Newsletter Signup): Fehlerfeld des Formulars, falls da
			const live = form?.querySelector('.z-newsletter-signup__error');
			if (live && !live.textContent.trim()) errorText(live);
		}
		formUndo.set(el, () => undo.reverse().forEach((f) => f()));
	}
	function clearFieldError(el) {
		formUndo.get(el)?.();
		formUndo.delete(el);
	}
	/** Prüft ein Formular; zeigt Fehler und fokussiert das erste fehlerhafte Feld. */
	function checkForm(form) {
		const fields = [...form.elements].filter((el) => el.willValidate && inForm(el));
		for (const el of fields) clearFieldError(el);
		const bad = fields.filter((el) => !fieldValid(el));
		const seen = new Set();
		for (const el of bad) {
			// Eine Radio-Gruppe meldet einmal, am ersten Radio
			if (el.type === 'radio' && el.name) {
				if (seen.has(el.name)) {
					el.setAttribute('aria-invalid', 'true');
					formUndo.set(el, () => el.removeAttribute('aria-invalid'));
					continue;
				}
				seen.add(el.name);
			}
			showFieldError(el, fieldMessage(el), form);
		}
		bad[0]?.focus();
		return !bad.length;
	}
	// Fehler verschwinden beim Korrigieren; solange es noch nicht stimmt, passt der Text sich an
	function recheck(el) {
		if (!formUndo.has(el)) return;
		const group =
			el.type === 'radio' && el.name && el.form
				? [...el.form.elements].filter((r) => r.type === 'radio' && r.name === el.name)
				: [el];
		// Erst zurücksetzen: fieldMessage liest sonst den eigenen alten Text als Vorgabe des Bausteins
		group.forEach(clearFieldError);
		if (!fieldValid(el)) showFieldError(el, fieldMessage(el), el.form);
	}
	document.addEventListener('input', (e) => recheck(e.target), true);
	document.addEventListener('change', (e) => recheck(e.target), true);
	const isSubmit = (el) =>
		el?.form && (el.matches('button') ? el.type === 'submit' : /^(submit|image)$/.test(el.type));
	addEventListener(
		'click',
		(e) => {
			if (tl.mode || ed.on) return;
			const btn = e.target.closest?.('button,input');
			if (!isSubmit(btn) || !inForm(btn) || btn.formNoValidate || btn.form.noValidate) return;
			if (checkForm(btn.form)) return; // weiter: data-zds-go, data-zds-show oder submit (unten abgefangen)
			e.preventDefault();
			e.stopImmediatePropagation();
		},
		true
	);
	// Absenden ohne Knopf (Enter in einem Formular ohne Absende-Knopf) und der Rest nach der Prüfung
	document.addEventListener(
		'submit',
		(e) => {
			if (!root.contains(e.target)) return;
			e.preventDefault(); // Der Prototyp sendet nie etwas
			if (tl.mode || ed.on || e.submitter) return;
			const form = e.target;
			if (!checkForm(form)) return;
			if (form.hasAttribute('data-zds-go'))
				toApp({ type: 'goto', to: form.getAttribute('data-zds-go') });
			else if (form.hasAttribute('data-zds-show')) showPanel(form);
		},
		true
	);
	// Der Browser zeigt sonst seine eigenen Blasen (etwa bei Enter ohne Absende-Knopf)
	document.addEventListener(
		'invalid',
		(e) => {
			if (!root.contains(e.target)) return;
			e.preventDefault();
			if (!tl.mode && !ed.on && e.target.form) queueMicrotask(() => checkForm(e.target.form));
		},
		true
	);

	// Beispielbilder der Antwortkarte: ganz zeigen und mittig setzen; bei einem markierten Teil auf den Teil
	function fitSamples() {
		for (const fit of root.querySelectorAll('.zds-ans__fit')) {
			fit.dataset.zdsFit = '';
			fit.style.transform = 'none';
			const pic = fit.parentElement.getBoundingClientRect();
			const own = fit.getBoundingClientRect();
			const marked = [...fit.querySelectorAll('[data-zds-hl]')];
			const boxes = (marked.length ? marked : [...fit.children])
				.map((el) => el.getBoundingClientRect())
				.filter((b) => b.width && b.height);
			if (!boxes.length || !pic.width) continue;
			const l = Math.min(...boxes.map((b) => b.left));
			const t = Math.min(...boxes.map((b) => b.top));
			const w = Math.max(...boxes.map((b) => b.right)) - l;
			const h = Math.max(...boxes.map((b) => b.bottom)) - t;
			const s = Math.min(1, (pic.width - 24) / w, (pic.height - 20) / h);
			const x = pic.width / 2 - (l - own.left + w / 2) * s;
			const y = pic.height / 2 - (t - own.top + h / 2) * s;
			fit.style.transform = `translate(${x}px,${y}px) scale(${s})`;
		}
	}

	// Höhe des Inhalts, nicht des Dokuments: das Dokument ist mindestens so hoch wie der Rahmen,
	// sonst schrumpft der Rahmen nie, wenn eine kürzere Fassung kommt.
	// Eine Komponente oder Matrix bringt ihre Luft oben und unten selbst mit (zds-solo, zds-matrix):
	// kein Zuschlag und keine Mindesthöhe, sonst stünde sie nicht mehr mittig.
	const size = () => {
		const own = root.querySelector(':scope > .zds-solo, :scope > .zds-matrix');
		const bottom = Math.ceil(root.getBoundingClientRect().bottom + scrollY);
		toApp({ type: 'size', height: own ? bottom : Math.max(160, bottom + 16) });
	};
	addEventListener('resize', () => tl.mode && requestAnimationFrame(drawTool));
	addEventListener('message', (e) => {
		const m = e.data || {};
		if (m.anchor) {
			const el = root.querySelector(String(m.anchor));
			if (el) toApp({ type: 'anchor', top: el.getBoundingClientRect().top + scrollY });
		}
		if (m.scale) {
			viewScale = +m.scale;
			if (tl.mode) requestAnimationFrame(drawTool);
		}
		// Komponenten: Hell oder Dunkel über die Bühnen-Themen aus dem Paket (stage-themes.css)
		if ('theme' in m) {
			// Alle Farben wechseln im selben Moment: Übergänge kurz aus, sonst zieht jede Fläche einzeln nach
			html.add('zds-swap');
			requestAnimationFrame(() => requestAnimationFrame(() => html.remove('zds-swap')));
			document.body.className = m.theme ? `zds-stage zds-stage--${m.theme}` : '';
			root.className = m.theme ? 'zds-matrix-root' : '';
			// Gleiches Farbschema wie die App: nur dann bleibt ein durchsichtiger Grund durchsichtig
			document.documentElement.style.colorScheme = m.theme || '';
			html.toggle('zds-on-card', m.ground === 'card');
			requestAnimationFrame(() => toApp({ type: 'scheme', dark: pageIsDark() }));
		}
		if (m.chrome) {
			document.documentElement.style.setProperty('--zds-host-ink', m.chrome.ink || '');
			document.documentElement.style.setProperty('--zds-host-font', m.chrome.font || '');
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
		if (m.links) flowLinks = m.links;
		if (m.sprite !== undefined) document.getElementById('sprite').innerHTML = m.sprite;
		// Sichtbarer Ausschnitt der Seite in der Karte (in Seitenpixeln): dort erscheinen Toasts
		if (m.viewport) {
			document.documentElement.style.setProperty('--zds-vp-top', `${m.viewport.top}px`);
			document.documentElement.style.setProperty('--zds-vp-h', `${m.viewport.height}px`);
		}
		// Gleicher Aufbau, andere Daten (Idee aus A2UI: Teil-Updates): nur Geändertes ersetzen und kurz markieren
		if (m.html !== undefined && m.patch && patchRoot(m.html)) {
			tl.base = m.html;
			tl.dirty = false;
			tl.maps = null;
			markLinks();
			syncProto();
			mark();
		} else if (m.html !== undefined) {
			root.innerHTML = m.html;
			tl.base = m.html;
			tl.dirty = false;
			tl.maps = null;
			tag();
			fitSamples();
			document.fonts?.ready.then(fitSamples);
			markLinks();
			syncProto();
			// Welches Schema die Seite wirklich zeigt (Seiten folgen dem Gerät, nicht dem Chat): für das Symbol
			requestAnimationFrame(() => toApp({ type: 'scheme', dark: pageIsDark() }));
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
			else if (tl.mode === 'figma')
				setTool({ mode: 'figma', show: tl.figma.show, cmp: tl.figma.cmp, pos: tl.figma.pos });
			else if (tl.mode === 'measure') setTool({ mode: 'measure' });
			else if (tl.mode === 'a11y') setTool({ mode: 'a11y' });
			else if (tl.mode) drawTool();
		}, 120);
	});
	toApp({ type: 'ready' });
})();
