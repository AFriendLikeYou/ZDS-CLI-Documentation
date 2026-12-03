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
import { activeExperiments } from './experiments.js';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readIgnores } from './check.js';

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
 *   contrast: LayoutFinding[],
 *   alsoMeasured?: number[]
 * }} DarkView  dieselbe Seite im Dunkelmodus: Bild und Kontrast von Text gegen seine Fläche; alsoMeasured:
 *   weitere Breiten, deren Kontrast mitgezählt ist (ohne eigenes Bild)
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

/**
 * Breiten, die dunkel nur gemessen werden (Kontrast, kein Bild): bei „wide“ die schmalste. Am Handy
 * stehen Texte auf anderen Flächen (eingeklappte Menüs, gestapelte Kacheln); ein zweites Bild kostete
 * unter Last merklich Zeit, die Messung allein einen Chrome-Lauf.
 * @param {number[]} widths @param {'wide' | 'all' | 'off' | undefined} dark
 * @returns {number[]}
 */
export function darkProbeWidthsFor(widths, dark = 'wide') {
	if (dark !== 'wide' || widths.length < 2) return [];
	const narrow = Math.min(...widths);
	return narrow === Math.max(...widths) ? [] : [narrow];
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
export function darkLines({ contrast = [], checked = 0, skipped = {}, alsoMeasured = [] }) {
	const left = Object.entries(skipped)
		.filter(([, n]) => n > 0)
		.map(([k, n]) => `${n} ${SKIPPED[/** @type {keyof typeof SKIPPED} */ (k)] ?? k}`);
	return [
		...contrast.map((f) => `  Warnung  ${f.rule}  ${f.message}\n      → ${f.suggestion}`),
		`  Kontrast: ${checked} Textstellen gemessen${alsoMeasured.length ? ` (auch bei ${alsoMeasured.join(', ')} px, ohne Bild)` : ''}, ${contrast.length ? `${contrast.length} unter 4,5:1 (große Schrift 3:1)` : 'keine unter 4,5:1 (große Schrift 3:1)'}${left.length ? `; nicht gemessen: ${left.join(', ')}` : ''}`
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
 * Begründete Ausnahmen der Seite (`<!-- zds-ignore layout/long-line – Grund -->`), gelesen wie in
 * check (readIgnores): nur in Kommentaren, nur mit Grund aus echten Wörtern. Die Befunde von inspect
 * haben keine Zeile, deshalb gilt eine Ausnahme hier für die ganze Seite.
 * @param {string} html
 * @returns {Set<string>}
 */
export function ignoredRules(html) {
	return new Set(
		readIgnores(html)
			.filter((i) => i.valid)
			.map((i) => i.rule)
	);
}

/**
 * Ausnahmen, die inspect gelten lässt oder verwirft, für die Ausgabe (wie ignored bei check).
 * @param {string} html
 * @returns {{ rule: string, reason: string, line: number, valid: boolean }[]}
 */
export function inspectIgnores(html) {
	return readIgnores(html)
		.filter((i) => /^(?:layout|view)\//.test(i.rule))
		.map(({ rule, reason, line, valid }) => ({ rule, reason, line, valid }));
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
	// Chrome bleibt gelegentlich beim Start hängen (einmal in einigen Dutzend Läufen, unter Last öfter);
	// ein Lauf dauert sonst 5 bis 25 Sekunden. Deshalb ein knappes Zeitlimit und EIN zweiter Versuch,
	// statt fünf Minuten zu warten und dann abzubrechen.
	const timeout = Number(process.env.ZDS_INSPECT_TIMEOUT) || 120000;
	const run = () =>
		execFileSync(process.execPath, [RUNNER], {
			input: JSON.stringify({
				html,
				baseDir,
				dist,
				widths,
				darkWidths: darkWidthsFor(widths, dark),
				darkProbeWidths: darkProbeWidthsFor(widths, dark),
				outDir,
				chrome,
				exp: activeExperiments()
			}),
			encoding: 'utf8',
			timeout,
			maxBuffer: 10 * 1024 * 1024
		});
	let raw;
	try {
		try {
			raw = run();
		} catch (err) {
			if (/** @type {any} */ (err)?.code !== 'ETIMEDOUT') throw err;
			rmSync(join(outDir, '.chrome'), { recursive: true, force: true, maxRetries: 3 });
			raw = run();
		}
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
				darkProbeWidths: darkProbeWidthsFor(widths, dark),
				outDir,
				chrome,
				exp: activeExperiments()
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
	/** @type {{ width: number, theme?: 'dark', probeOnly?: boolean, png: string | null, probe: any }[]} */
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
			// Kontrast im hellen Modus steht bei den Layout-Befunden: gleiche Ausgabe in CLI und MCP.
			layout: [
				...(probe?.layout ?? []),
				...(ignored.has(LIGHT_CONTRAST_RULE)
					? []
					: contrastFindings(probe?.contrast?.low ?? [], LIGHT_CONTRAST_RULE))
			].filter((/** @type {LayoutFinding} */ f) => !ignored.has(f.rule)),
			outline: probe?.outline ?? []
		}));
	// Nur gemessene Breiten (ohne Bild) gehen in die erste dunkle Ansicht mit Bild ein: eine Liste,
	// gleiche Stellen nur einmal.
	const probes = result.filter((v) => v.theme === 'dark' && v.probeOnly && v.probe?.dark);
	/** @type {DarkView[]} */
	const dark = result
		.filter((v) => v.theme === 'dark' && !v.probeOnly)
		.map(({ width, png, probe }, i) => {
			const c = probe?.contrast;
			const extra = i === 0 ? probes.filter((p) => p.probe?.contrast) : [];
			const seen = new Set();
			const low = [...(c?.low ?? []), ...extra.flatMap((p) => p.probe.contrast.low ?? [])].filter(
				(/** @type {any} */ l) => {
					const key = `${l.element} ${l.color} ${l.background}`;
					return seen.has(key) ? false : (seen.add(key), true);
				}
			);
			/** @type {Record<string, number>} */
			const skipped = { ...(c?.skipped ?? {}) };
			for (const p of extra)
				for (const [k, n] of Object.entries(p.probe.contrast.skipped ?? {}))
					skipped[k] = (skipped[k] ?? 0) + Number(n);
			return {
				width,
				png,
				// Nur gemessen, wenn Chrome wirklich dunkel gerendert hat.
				measured: Boolean(probe?.dark && c),
				checked: (c?.checked ?? 0) + extra.reduce((n, p) => n + (p.probe.contrast.checked ?? 0), 0),
				skipped,
				contrast: ignored.has(CONTRAST_RULE) ? [] : contrastFindings(low, CONTRAST_RULE),
				...(extra.length ? { alsoMeasured: extra.map((p) => p.width) } : {})
			};
		});
	return { views, dark };
}

const CONTRAST_RULE = 'view/dark-contrast';
const LIGHT_CONTRAST_RULE = 'view/contrast';

/**
 * Zu schwacher Text, je Farbpaar ein Befund (dieselbe Farbe auf derselben Fläche ist meist eine
 * Ursache, etwa ein fester Farbwert), höchstens acht. Schwelle WCAG AA: 4,5:1, große Schrift 3:1.
 * Warnungen, keine Fehler: Auch Farben von zeit.de selbst (Markenfarben, graue Nebentexte) können
 * darunter liegen, und die sind gesetzt.
 * @param {{ element: string, text: string, color: string, background: string, backgroundElement: string, ratio: number, min?: number, large?: boolean, component?: string | null }[]} low
 * @param {string} rule  view/contrast (hell) oder view/dark-contrast
 * @returns {LayoutFinding[]}
 */
function contrastFindings(low, rule) {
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
			rule,
			level: 'warn',
			message: `${rule === CONTRAST_RULE ? 'Dunkel' : 'Hell'} zu schwach: ${f.element} „${f.text}“${more}, Text ${f.color} auf ${f.background} (${f.backgroundElement}), Kontrast ${String(f.ratio).replace('.', ',')}:1 (unter ${String(f.min ?? 4.5).replace('.', ',')}:1${f.large ? ', große Schrift' : ''}).${f.component ? ` Die Farbe kommt aus .${f.component} (so auch auf zeit.de): an der Seite nichts ändern, im Bericht nennen.` : ''}`,
			suggestion:
				rule === CONTRAST_RULE
					? 'Farben über die Tokens setzen (--z-ds-color-text-…, --z-ds-color-background-…), die im Dunkelmodus umschalten; feste Farbwerte und helle Flächen ohne dunkles Gegenstück ersetzen.'
					: 'Für Lesetext eine kräftigere Textrolle nehmen (--z-ds-color-text-70 oder -100 statt -40/-55), feste helle Grautöne ersetzen; graue Nebentexte nur für Beiwerk wie Zeitangaben. Ist es eine Farbe aus einem Baustein, die Stelle als Befund an das Designsystem melden.',
			element: f.element,
			measured: {
				color: f.color,
				background: f.background,
				ratio: f.ratio,
				min: f.min ?? 4.5,
				...(f.component ? { component: f.component } : {}),
				count: group.length
			}
		};
	});
}
