// @ts-check
/**
 * Seite ansehen (`zds inspect`, MCP `zds_inspect`): öffnet fertiges HTML in Chrome ohne Fenster,
 * bei 360 und 1280 px, misst seitlichen Überlauf und nennt die Elemente, die ihn verursachen.
 * Dazu Bildschirmfotos. So sieht ein Agent, was `check` nicht sieht: ob die Seite passt.
 *
 * Braucht Chrome (oder Chromium); der Pfad lässt sich mit der Umgebungsvariable CHROME setzen.
 * Die Arbeit macht inspect-runner.js in einem eigenen Prozess, damit der Aufruf hier synchron
 * bleibt (der MCP-Server antwortet synchron).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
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
 *   width: number,
 *   png: string | null,
 *   overflow: boolean,
 *   pageWidth: number | null,
 *   causes: Wide[],
 *   start: Wide[],
 *   fonts: string[]
 * }} View
 */

/**
 * @param {{ html: string, baseDir: string, dist: string, widths?: number[], chrome: string }} input
 * @returns {{ outDir: string, views: View[] }}
 */
export function inspectPage({ html, baseDir, dist, widths = [360, 1280], chrome }) {
	const outDir = mkdtempSync(join(tmpdir(), 'zds-inspect-'));
	const raw = execFileSync(process.execPath, [RUNNER], {
		input: JSON.stringify({ html, baseDir, dist, widths, outDir, chrome }),
		encoding: 'utf8',
		timeout: 120000,
		maxBuffer: 10 * 1024 * 1024
	});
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
			fonts: probe?.fontsLoaded ?? []
		}))
	};
}
