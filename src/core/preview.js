// @ts-check
/**
 * Vorschauseite — eine einzelne HTML-Datei, die fertiges ZDS-Markup auf einer Bühne zeigt.
 * `zds preview` schreibt sie und öffnet sie im Browser. Pur: CSS, Sprite und Markup kommen
 * herein, gelesen wird nichts.
 *
 * Die Seite bringt alles mit (CSS eingebettet), damit sie ohne Server und ohne Netz aufgeht.
 */

/** @param {unknown} text */
const escape = (text) =>
	String(text ?? '').replace(
		/[&<>"]/g,
		(ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch] ?? ch
	);

/**
 * @typedef {object} PreviewInput
 * @property {string} title                              Kurzer Titel, z. B. „Button“
 * @property {{ html: string, caption?: string }[]} items Fertiges Markup je Element, mit dem Befehl dazu
 * @property {'light'|'dark'} [theme]
 * @property {string} tokensCss
 * @property {string} componentsCss
 * @property {string} stageThemesCss                     Tokens je Modus als Klasse (.zds-stage--light/--dark)
 * @property {string} [sprite]                           Icon-Sprite als SVG, nur wenn Icons vorkommen
 * @property {string} [behaviors]                        Verhalten der Komponenten als Modul-Skript
 * @property {string[]} [fontFaces]                      @font-face-Regeln, wenn die Hausschriften lokal liegen
 * @property {string} [packageLabel]                     z. B. „@zeitonline/zds 0.1.0“
 * @property {boolean} [bare]                             nur die Bühne, so groß wie ihr Inhalt (für Bild und Vektorgrafik)
 * @property {string} [script]                           Skript, das nach dem Laden läuft (für den Schnappschuss)
 */

/** @param {PreviewInput} input */
export function previewPage({
	title,
	items,
	theme = 'light',
	tokensCss,
	componentsCss,
	stageThemesCss,
	sprite = '',
	behaviors = '',
	fontFaces = [],
	packageLabel = '',
	bare = false,
	script = ''
}) {
	const captions = items.map((item) => item.caption).filter(Boolean);
	if (bare)
		return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>${escape(title)}</title>
<style>
${fontFaces.join('\n')}
${tokensCss}
${stageThemesCss}
${componentsCss}
html, body { margin: 0; background: transparent; }
body { font-family: 'TabletGothic', system-ui, sans-serif; }
.preview-stage { box-sizing: border-box; display: inline-block; max-width: 720px; padding: var(--z-ds-space-24); background-color: var(--z-ds-color-background-0); color: var(--z-ds-color-text-100); }
.preview-frame { display: flex; flex-wrap: wrap; align-items: center; gap: var(--z-ds-space-12); }
.preview-frame :is(button, input, select, textarea) { font-family: inherit; }
</style>
</head>
<body>
${sprite ? `<div hidden>${sprite}</div>` : ''}
<main class="preview-stage zds-stage--${theme}"><div class="preview-frame">
${items.map((item) => item.html).join('\n')}
</div></main>
${script ? `<script>\n${script}\n</script>` : ''}
</body>
</html>
`;
	return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} / ZDS-Vorschau</title>
<style>
${fontFaces.join('\n')}
${tokensCss}
${stageThemesCss}
${componentsCss}
/* Rahmen der Vorschau. Die Bühne selbst nutzt nur Tokens des Designsystems. */
html, body { height: 100%; margin: 0; }
body { display: flex; flex-direction: column; font-family: 'TabletGothic', system-ui, sans-serif; background-color: var(--z-ds-color-background-10); color: var(--z-ds-color-text-100); }
.preview-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--z-ds-space-8) var(--z-ds-space-16); padding: var(--z-ds-space-12) var(--z-ds-space-16); border-bottom: 1px solid var(--z-ds-color-border-70); font-size: var(--z-ds-fontsize-14); }
.preview-bar__title { font-weight: 700; } .preview-bar__title span { font-weight: 400; color: var(--z-ds-color-text-55); }
.preview-bar__controls { display: flex; flex-wrap: wrap; gap: var(--z-ds-space-16); }
.preview-bar fieldset { display: flex; gap: var(--z-ds-space-8); margin: 0; padding: 0; border: 0; } .preview-bar legend { float: left; margin-right: var(--z-ds-space-8); padding: 0; color: var(--z-ds-color-text-55); }
.preview-bar label { display: inline-flex; align-items: center; gap: var(--z-ds-space-4); cursor: pointer; }
.preview-stage { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--z-ds-space-24); min-height: 0; padding: var(--z-ds-space-24) var(--z-ds-space-16); background-color: var(--z-ds-color-background-0); background-image: radial-gradient(var(--z-ds-color-background-20) 1px, transparent 1px); background-size: var(--z-ds-space-16) var(--z-ds-space-16); color: var(--z-ds-color-text-100); }
.preview-frame { width: 100%; max-width: 100%; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--z-ds-space-12); box-sizing: border-box; }
/* Wie auf zeit.de: Bedienelemente übernehmen die Schrift der Seite. */
.preview-frame :is(button, input, select, textarea) { font-family: inherit; }
.preview-stage[data-width="360"] .preview-frame { max-width: 360px; padding: var(--z-ds-space-16); outline: 1px dashed var(--z-ds-color-border-70); background-color: var(--z-ds-color-background-0); }
.preview-captions { margin: 0; padding: 0; list-style: none; text-align: center; font: var(--z-ds-fontsize-14) ui-monospace, 'SF Mono', Menlo, monospace; color: var(--z-ds-color-text-55); overflow-wrap: anywhere; }
</style>
</head>
<body>
<header class="preview-bar">
	<div class="preview-bar__title">${escape(title)} <span>/ ZEIT-Designsystem${packageLabel ? ` / ${escape(packageLabel)}` : ''}</span></div>
	<div class="preview-bar__controls">
		<fieldset><legend>Modus</legend><label><input type="radio" name="theme" value="light"${theme === 'light' ? ' checked' : ''}> Hell</label><label><input type="radio" name="theme" value="dark"${theme === 'dark' ? ' checked' : ''}> Dunkel</label></fieldset>
		<fieldset><legend>Breite</legend><label><input type="radio" name="width" value="full" checked> Voll</label><label><input type="radio" name="width" value="360"> Handy</label></fieldset>
	</div>
</header>
${sprite ? `<div hidden>${sprite}</div>` : ''}
<main class="preview-stage zds-stage--${theme}" data-width="full">
	<div class="preview-frame">
${items.map((item) => item.html).join('\n')}
	</div>
${captions.length ? `	<ul class="preview-captions">${captions.map((c) => `<li>${escape(c)}</li>`).join('')}</ul>` : ''}
</main>
<script>
const stage = document.querySelector('.preview-stage');
for (const input of document.querySelectorAll('input[name="theme"]')) input.addEventListener('change', () => { stage.classList.remove('zds-stage--light', 'zds-stage--dark'); stage.classList.add('zds-stage--' + input.value); });
for (const input of document.querySelectorAll('input[name="width"]')) input.addEventListener('change', () => { stage.dataset.width = input.value; });
</script>
${behaviors ? `<script type="module">\n${behaviors.replace(/<\/script/gi, '<\\/script')}\n</script>` : ''}
</body>
</html>
`;
}

/**
 * Liest eine Kurzangabe wie `button variant=primary label="Jetzt lesen"`.
 * @param {string} spec
 * @returns {{ slug: string, pairs: string[] }}
 */
export function parseItemSpec(spec) {
	const [slug = '', ...rest] = spec.trim().split(/\s+(?=[\w-]+=)/);
	const pairs = rest.map((pair) => {
		const i = pair.indexOf('=');
		return `${pair.slice(0, i)}=${pair.slice(i + 1).replace(/^(["'])(.*)\1$/, '$2')}`;
	});
	return { slug: slug.trim(), pairs };
}

/**
 * Läuft im Browser auf der schlanken Seite und paust die Bühne als Vektorgrafik ab: Flächen,
 * Rahmen, Texte und Icons mit den berechneten Farben und Maßen. Das Ergebnis steht danach in
 * `document.body.dataset.shot` (JSON mit svg, width, height).
 *
 * Nicht erfasst werden Schatten, Verläufe, Bilder und Inhalte aus ::before und ::after.
 */
export const SNAPSHOT_SCRIPT = `(() => {
	const stage = document.querySelector('.preview-stage'); const box = stage.getBoundingClientRect();
	const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
	const n = (v) => Math.round(v * 100) / 100; const clear = (c) => !c || c === 'transparent' || /rgba\\([^)]*,\\s*0\\)$/.test(c);
	const out = [];
	const walk = (el) => {
		const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || el.hidden) return;
		const r = el.getBoundingClientRect(); const x = r.left - box.left, y = r.top - box.top;
		if (el instanceof SVGSVGElement) {
			let inner = ''; for (const use of el.querySelectorAll('use')) { const id = (use.getAttribute('href') || use.getAttribute('xlink:href') || '').replace(/^.*#/, ''); const sym = id && document.getElementById(id); if (sym) inner += sym.innerHTML; }
			if (!inner) inner = el.innerHTML; const vb = el.getAttribute('viewBox') || (el.querySelector('use') && (document.getElementById((el.querySelector('use').getAttribute('href') || '').replace(/^.*#/, '')) || {}).getAttribute?.('viewBox')) || '0 0 ' + r.width + ' ' + r.height;
			out.push('<svg x="' + n(x) + '" y="' + n(y) + '" width="' + n(r.width) + '" height="' + n(r.height) + '" viewBox="' + esc(vb) + '" color="' + esc(cs.color) + '" fill="' + esc(clear(cs.fill) || cs.fill === 'rgb(0, 0, 0)' ? 'currentColor' : cs.fill) + '">' + inner + '</svg>'); return;
		}
		if (r.width > 0 && r.height > 0) {
			const bw = parseFloat(cs.borderTopWidth) || 0; const same = ['Right', 'Bottom', 'Left'].every((s) => cs['border' + s + 'Width'] === cs.borderTopWidth && cs['border' + s + 'Color'] === cs.borderTopColor && cs['border' + s + 'Style'] === cs.borderTopStyle);
			const stroke = same && bw > 0 && cs.borderTopStyle !== 'none' && !clear(cs.borderTopColor); const fill = !clear(cs.backgroundColor);
			if (fill || stroke) out.push('<rect x="' + n(x + (stroke ? bw / 2 : 0)) + '" y="' + n(y + (stroke ? bw / 2 : 0)) + '" width="' + n(r.width - (stroke ? bw : 0)) + '" height="' + n(r.height - (stroke ? bw : 0)) + '" rx="' + n(Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.height / 2, r.width / 2)) + '" fill="' + (fill ? esc(cs.backgroundColor) : 'none') + '"' + (stroke ? ' stroke="' + esc(cs.borderTopColor) + '" stroke-width="' + n(bw) + '"' + (cs.borderTopStyle === 'dashed' ? ' stroke-dasharray="4 3"' : '') : '') + '/>');
			if (!same) for (const [side, x1, y1, x2, y2] of [['Top', x, y, x + r.width, y], ['Right', x + r.width, y, x + r.width, y + r.height], ['Bottom', x, y + r.height, x + r.width, y + r.height], ['Left', x, y, x, y + r.height]]) { const w = parseFloat(cs['border' + side + 'Width']) || 0; if (w > 0 && cs['border' + side + 'Style'] !== 'none' && !clear(cs['border' + side + 'Color'])) out.push('<line x1="' + n(x1) + '" y1="' + n(y1) + '" x2="' + n(x2) + '" y2="' + n(y2) + '" stroke="' + esc(cs['border' + side + 'Color']) + '" stroke-width="' + n(w) + '"/>'); }
			if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 && !clear(cs.outlineColor)) { const o = parseFloat(cs.outlineOffset) || 0, ow = parseFloat(cs.outlineWidth); out.push('<rect x="' + n(x - o - ow / 2) + '" y="' + n(y - o - ow / 2) + '" width="' + n(r.width + 2 * o + ow) + '" height="' + n(r.height + 2 * o + ow) + '" rx="' + n((parseFloat(cs.borderTopLeftRadius) || 0) + o) + '" fill="none" stroke="' + esc(cs.outlineColor) + '" stroke-width="' + n(ow) + '"/>'); }
		}
		for (const node of el.childNodes) {
			if (node.nodeType === 1) walk(node);
			else if (node.nodeType === 3 && node.textContent.trim()) {
				const text = node.textContent; const range = document.createRange(); const lines = [];
				for (let i = 0; i < text.length; i++) { range.setStart(node, i); range.setEnd(node, i + 1); const cr = range.getClientRects()[0]; if (!cr || (cr.width === 0 && !text[i].trim())) continue; const last = lines[lines.length - 1]; if (last && Math.abs(last.top - cr.top) < 2) { last.text += text[i]; last.right = Math.max(last.right, cr.right); } else lines.push({ text: text[i], left: cr.left, right: cr.right, top: cr.top, height: cr.height }); }
				const size = parseFloat(cs.fontSize); const tt = cs.textTransform;
				for (const l of lines) { let t = l.text.replace(/\\s+/g, ' ').trim(); if (!t) continue; if (tt === 'uppercase') t = t.toUpperCase(); if (tt === 'lowercase') t = t.toLowerCase(); const lead = l.text.length - l.text.replace(/^\\s+/, '').length; let left = l.left; if (lead) { range.setStart(node, text.indexOf(l.text) + lead); range.setEnd(node, text.indexOf(l.text) + lead + 1); const fr = range.getClientRects()[0]; if (fr) left = fr.left; }
					const base = l.top + l.height / 2 + size * 0.35 - box.top; const w = l.right - left;
					out.push('<text x="' + n(left - box.left) + '" y="' + n(base) + '" font-size="' + n(size) + '" font-weight="' + esc(cs.fontWeight) + '"' + (cs.fontStyle === 'italic' ? ' font-style="italic"' : '') + ' fill="' + esc(cs.color) + '" textLength="' + n(w) + '" lengthAdjust="spacingAndGlyphs">' + esc(t) + '</text>');
					if (cs.textDecorationLine.includes('underline')) out.push('<line x1="' + n(left - box.left) + '" y1="' + n(base + size * 0.12) + '" x2="' + n(l.right - box.left) + '" y2="' + n(base + size * 0.12) + '" stroke="' + esc(cs.color) + '" stroke-width="1"/>'); }
			}
		}
	};
	const bg = getComputedStyle(stage).backgroundColor; walk(stage.querySelector('.preview-frame'));
	const w = Math.ceil(box.width), h = Math.ceil(box.height);
	const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" font-family="TabletGothic, system-ui, -apple-system, Helvetica Neue, Arial, sans-serif"><rect width="' + w + '" height="' + h + '" rx="8" fill="' + esc(bg) + '"/>' + out.join('') + '</svg>';
	document.body.dataset.shot = JSON.stringify({ svg, width: w, height: h });
})();`;
