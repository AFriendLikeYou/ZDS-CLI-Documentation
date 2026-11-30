// @ts-check
/**
 * Seite ansehen (`zds inspect`, MCP `zds_inspect`): öffnet fertiges HTML in Chrome ohne Fenster,
 * bei 320, 768 und 1280 px (dazu dunkel), misst seitlichen Überlauf und nennt die Elemente, die ihn verursachen.
 * Dazu Bildschirmfotos. So sieht ein Agent, was `check` nicht sieht: ob die Seite passt.
 *
 * Braucht Chrome (oder Chromium); der Pfad lässt sich mit der Umgebungsvariable CHROME setzen.
 * Die Arbeit macht inspect-runner.js in einem eigenen Prozess, damit der Aufruf hier synchron
 * bleibt (der MCP-Server antwortet synchron).
 */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RUNNER = fileURLToPath(new URL('./inspect-runner.js', import.meta.url));

/** Chrome oder Chromium auf diesem Rechner, sonst null. */
export function findChrome() {
	return (
		[
			process.env.CHROME,
			'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
			'/Applications/Chromium.app/Contents/MacOS/Chromium',
			'/usr/bin/google-chrome',
			'/usr/bin/chromium-browser',
			'/usr/bin/chromium'
		].find((path) => path && existsSync(path)) ?? null
	);
}

/**
 * @typedef {{ element: string, width: number }} Wide
 * @typedef {{
 *   rule: string,
 *   level: 'warn' | 'info',
 *   message: string,
 *   suggestion: string,
 *   element: string,
 *   measured: Record<string, number | string>
 * }} LayoutFinding  wie die Befunde von check, dazu das Element und die gemessenen Werte
 * @typedef {{
 *   component: string,
 *   variants: string[],
 *   title?: string,
 *   top: number,
 *   height: number,
 *   gap: number | null
 * }} OutlineItem  ein Kind von main, wie es gerendert steht (gap: Abstand zum vorigen in px)
 * @typedef {{
 *   width: number,
 *   png: string | null,
 *   overflow: boolean,
 *   pageWidth: number | null,
 *   causes: Wide[],
 *   start: Wide[],
 *   fonts: string[],
 *   layout: LayoutFinding[],
 *   outline: OutlineItem[]
 * }} View
 * @typedef {{
 *   width: number,
 *   png: string | null,
 *   measured: boolean,
 *   checked: number,
 *   skipped: Record<string, number>,
 *   contrast: LayoutFinding[]
 * }} DarkView  dieselbe Seite im Dunkelmodus: Bild und Kontrast von Text gegen seine Fläche
 */

/** Standardbreiten: Handy, Tablet (48em), Desktop. */
export const DEFAULT_WIDTHS = [320, 768, 1280];

/**
 * Breiten, die zusätzlich dunkel angesehen werden.
 * @param {number[]} widths @param {'wide' | 'all' | 'off' | undefined} dark
 *   wide (Vorgabe): nur die breiteste, all: jede, off: keine
 * @returns {number[]}
 */
export function darkWidthsFor(widths, dark = 'wide') {
	if (dark === 'off' || !widths.length) return [];
	if (dark === 'all') return [...widths];
	return [Math.max(...widths)];
}

/** Was die Kontrastmessung auslässt, als Wörter (für den Bericht). */
const SKIPPED = {
	image: 'auf Bild oder Verlauf',
	transparent: 'ohne deckende Fläche',
	covered: 'überdeckt oder frei gesetzt',
	effect: 'mit Deckkraft, Filter oder Schatten'
};

/**
 * Dunkle Ansicht als Textzeilen (für CLI und MCP gleich).
 * @param {DarkView} view
 * @returns {string[]}
 */
export function darkLines({ contrast = [], checked = 0, skipped = {} }) {
	const left = Object.entries(skipped)
		.filter(([, n]) => n > 0)
		.map(([k, n]) => `${n} ${SKIPPED[/** @type {keyof typeof SKIPPED} */ (k)] ?? k}`);
	return [
		...contrast.map((f) => `  Warnung  ${f.rule}  ${f.message}\n      → ${f.suggestion}`),
		`  Kontrast: ${checked} Textstellen gemessen, ${contrast.length ? `${contrast.length} unter 3:1` : 'keine unter 3:1'}${left.length ? `; nicht gemessen: ${left.join(', ')}` : ''}`
	];
}

/**
 * Layout-Befunde und Gerüst einer Ansicht als Textzeilen (für CLI und MCP gleich).
 * @param {Pick<View, 'layout' | 'outline'>} view
 * @returns {string[]}
 */
export function layoutLines({ layout = [], outline = [] }) {
	const skeleton = outline
		.map(
			(o) =>
				`${o.gap === null ? '' : `${o.gap} · `}${o.component.replace(/^z-/, '')}${o.variants.map((v) => `--${v}`).join('')}${o.title ? ` „${o.title}“` : ''}`
		)
		.join(' · ');
	return [
		...(layout.length
			? layout.map(
					(f) =>
						`  ${f.level === 'info' ? 'Hinweis' : 'Warnung'}  ${f.rule}  ${f.message}\n      → ${f.suggestion}`
				)
			: ['  Layout: keine Befunde']),
		...(skeleton ? [`  Gerüst (Abstände in px): ${skeleton}`] : [])
	];
}

/**
 * Begründete Ausnahmen der Seite (`<!-- zds-ignore layout/long-line – Grund -->`), wie check sie
 * liest: nur in Kommentaren, nur mit Grund ab zehn Zeichen. check.js exportiert seine Fassung
 * nicht; hier nur das Nötige, damit inspect dieselben Kommentare achtet.
 * @param {string} html
 * @returns {Set<string>}
 */
export function ignoredRules(html) {
	const rules = new Set();
	for (const m of String(html ?? '').matchAll(/<!--([\s\S]*?)-->|\/\*([\s\S]*?)\*\//g))
		for (const x of (m[1] ?? m[2] ?? '').matchAll(/zds-ignore\s+([\w/-]+)(?:\s*[–—:-]\s*(.*))?/g))
			if ((x[2] ?? '').replace(/\s*-*$/, '').trim().length >= 10) rules.add(x[1]);
	return rules;
}

/** Bilderordner: der angegebene (im Projekt), sonst ein neuer im Temp-Ordner. @param {string} [dir] */
function makeOutDir(dir) {
	if (!dir) return mkdtempSync(join(tmpdir(), 'zds-inspect-'));
	mkdirSync(dir, { recursive: true });
	return dir;
}

/**
 * @param {{ html: string, baseDir: string, dist: string, widths?: number[], dark?: 'wide' | 'all' | 'off', chrome: string, outDir?: string }} input
 * @returns {{ outDir: string, views: View[], dark: DarkView[] }}
 */
export function inspectPage({
	html,
	baseDir,
	dist,
	widths = DEFAULT_WIDTHS,
	dark,
	chrome,
	outDir: dir
}) {
	const outDir = makeOutDir(dir);
	let raw;
	try {
		raw = execFileSync(process.execPath, [RUNNER], {
			input: JSON.stringify({
				html,
				baseDir,
				dist,
				widths,
				darkWidths: darkWidthsFor(widths, dark),
				outDir,
				chrome
			}),
			encoding: 'utf8',
			timeout: 120000,
			maxBuffer: 10 * 1024 * 1024
		});
	} finally {
		// Der Runner löscht das Chrome-Profil selbst; bricht er ab (Zeitlimit), räumt es hier auf.
		rmSync(join(outDir, '.chrome'), { recursive: true, force: true, maxRetries: 3 });
	}
	return { outDir, ...toViews(raw, html) };
}

/**
 * Wie inspectPage, aber ohne den Prozess zu blockieren und abbrechbar (nach Astryx: jeder Aufruf für
 * sich, notifications/cancelled bricht ab). Der MCP-Server nutzt das; andere Aufrufe warten nicht mehr
 * 10 bis 20 Sekunden auf Chrome.
 * @param {{ html: string, baseDir: string, dist: string, widths?: number[], dark?: 'wide' | 'all' | 'off', chrome: string, outDir?: string }} opts
 * @param {AbortSignal} [signal]
 */
export function inspectPageAsync(
	{ html, baseDir, dist, widths = DEFAULT_WIDTHS, dark, chrome, outDir: dir },
	signal
) {
	const outDir = makeOutDir(dir);
	return new Promise((resolve, reject) => {
		const child = spawn(process.execPath, [RUNNER], { stdio: ['pipe', 'pipe', 'ignore'], signal });
		/** @type {Buffer[]} */
		const out = [];
		const timer = setTimeout(() => child.kill(), 120000);
		child.stdout.on('data', (chunk) => out.push(chunk));
		child.on('error', (err) => {
			clearTimeout(timer);
			rmSync(join(outDir, '.chrome'), { recursive: true, force: true, maxRetries: 3 });
			reject(err);
		});
		child.on('close', (code) => {
			clearTimeout(timer);
			rmSync(join(outDir, '.chrome'), { recursive: true, force: true, maxRetries: 3 });
			if (signal?.aborted) return reject(new Error('abgebrochen'));
			if (code !== 0) return reject(new Error(`Ansicht fehlgeschlagen (Code ${code}).`));
			try {
				resolve({ outDir, ...toViews(Buffer.concat(out).toString('utf8'), html) });
			} catch (err) {
				reject(err);
			}
		});
		child.stdin.end(
			JSON.stringify({
				html,
				baseDir,
				dist,
				widths,
				darkWidths: darkWidthsFor(widths, dark),
				outDir,
				chrome
			})
		);
	});
}

/**
 * Ausgabe des Runners in Ansichten übersetzen; Layout-Befunde, die die Seite begründet ausnimmt,
 * fallen weg (alle sind Warnungen oder Hinweise, Überlauf bleibt immer).
 * @param {string} raw @param {string} html
 */
function toViews(raw, html) {
	/** @type {{ width: number, theme?: 'dark', png: string | null, probe: any }[]} */
	const result = JSON.parse(raw);
	const ignored = ignoredRules(html);
	const views = result
		.filter((v) => v.theme !== 'dark')
		.map(({ width, png, probe }) => ({
			width,
			png,
			// Ohne Messung (Chrome lief nicht) nie „passt“ melden.
			measured: Boolean(probe),
			overflow: probe ? probe.scrollWidth > probe.width + 1 : false,
			pageWidth: probe?.scrollWidth ?? null,
			causes: probe?.overflow ?? [],
			start: probe?.start ?? [],
			fonts: probe?.fontsLoaded ?? [],
			layout: (probe?.layout ?? []).filter(
				(/** @type {LayoutFinding} */ f) => !ignored.has(f.rule)
			),
			outline: probe?.outline ?? []
		}));
	/** @type {DarkView[]} */
	const dark = result
		.filter((v) => v.theme === 'dark')
		.map(({ width, png, probe }) => {
			const c = probe?.contrast;
			return {
				width,
				png,
				// Nur gemessen, wenn Chrome wirklich dunkel gerendert hat.
				measured: Boolean(probe?.dark && c),
				checked: c?.checked ?? 0,
				skipped: c?.skipped ?? {},
				contrast: ignored.has(CONTRAST_RULE) ? [] : contrastFindings(c?.low ?? [])
			};
		});
	return { views, dark };
}

const CONTRAST_RULE = 'view/dark-contrast';

/**
 * Zu schwacher Text, je Farbpaar ein Befund (dieselbe Farbe auf derselben Fläche ist meist eine
 * Ursache, etwa ein fester Farbwert), höchstens acht.
 * @param {{ element: string, text: string, color: string, background: string, backgroundElement: string, ratio: number }[]} low
 * @returns {LayoutFinding[]}
 */
function contrastFindings(low) {
	/** @type {Map<string, typeof low>} */
	const pairs = new Map();
	for (const l of low) {
		const key = `${l.color} ${l.background}`;
		pairs.set(key, [...(pairs.get(key) ?? []), l]);
	}
	return [...pairs.values()].slice(0, 8).map((group) => {
		const f = group[0];
		const more = group.length > 1 ? ` und ${group.length - 1} weitere Stellen` : '';
		return {
			rule: CONTRAST_RULE,
			level: 'warn',
			message: `Dunkel kaum lesbar: ${f.element} „${f.text}“${more}, Text ${f.color} auf ${f.background} (${f.backgroundElement}), Kontrast ${String(f.ratio).replace('.', ',')}:1 (unter 3:1).`,
			suggestion:
				'Farben über die Tokens setzen (--z-ds-color-text-…, --z-ds-color-background-…), die im Dunkelmodus umschalten; feste Farbwerte und helle Flächen ohne dunkles Gegenstück ersetzen.',
			element: f.element,
			measured: {
				color: f.color,
				background: f.background,
				ratio: f.ratio,
				count: group.length
			}
		};
	});
}
