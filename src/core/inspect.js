// @ts-check
/**
 * Seite ansehen (`zds inspect`, MCP `zds_inspect`): öffnet fertiges HTML in Chrome ohne Fenster,
 * bei 320 und 1280 px, misst seitlichen Überlauf und nennt die Elemente, die ihn verursachen.
 * Dazu Bildschirmfotos. So sieht ein Agent, was `check` nicht sieht: ob die Seite passt.
 *
 * Braucht Chrome (oder Chromium); der Pfad lässt sich mit der Umgebungsvariable CHROME setzen.
 * Die Arbeit macht inspect-runner.js in einem eigenen Prozess, damit der Aufruf hier synchron
 * bleibt (der MCP-Server antwortet synchron).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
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
 */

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
 * @param {{ html: string, baseDir: string, dist: string, widths?: number[], chrome: string }} input
 * @returns {{ outDir: string, views: View[] }}
 */
export function inspectPage({ html, baseDir, dist, widths = [320, 1280], chrome }) {
	const outDir = mkdtempSync(join(tmpdir(), 'zds-inspect-'));
	let raw;
	try {
		raw = execFileSync(process.execPath, [RUNNER], {
			input: JSON.stringify({ html, baseDir, dist, widths, outDir, chrome }),
			encoding: 'utf8',
			timeout: 120000,
			maxBuffer: 10 * 1024 * 1024
		});
	} finally {
		// Der Runner löscht das Chrome-Profil selbst; bricht er ab (Zeitlimit), räumt es hier auf.
		rmSync(join(outDir, '.chrome'), { recursive: true, force: true, maxRetries: 3 });
	}
	/** @type {{ width: number, png: string | null, probe: any }[]} */
	const result = JSON.parse(raw);
	return {
		outDir,
		views: result.map(({ width, png, probe }) => ({
			width,
			png,
			overflow: probe ? probe.scrollWidth > probe.width + 1 : false,
			pageWidth: probe?.scrollWidth ?? null,
			causes: probe?.overflow ?? [],
			start: probe?.start ?? [],
			fonts: probe?.fontsLoaded ?? [],
			layout: probe?.layout ?? [],
			outline: probe?.outline ?? []
		}))
	};
}
