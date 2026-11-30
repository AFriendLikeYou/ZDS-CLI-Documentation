// @ts-check
/**
 * Prüft, ob die Dateien, die eine Seite einbindet (Stylesheets, Skripte, Icon-Sprite), neben ihr
 * liegen. Anlass: In 55 von 89 Agenten-Berichten stand, niemand habe geprüft, ob die Pfade am Ort der
 * Seite auflösen. Ohne dist/zds.css ist die Seite ungestylt, und das sieht `check` am Markup nicht.
 *
 * Geprüft werden nur relative Pfade und nur gegen den Ordner der Datei: Adressen mit Schema
 * (https:, data:), mit // und absolute Pfade (/…) hängen vom Server ab und bleiben unberührt.
 */
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

/** Tags mit Dateien, ohne die die Seite nicht aussieht oder nicht funktioniert. */
const SOURCES = [
	/<link\b[^>]*\brel=["']?stylesheet["']?[^>]*>/gi,
	/<script\b[^>]*\bsrc=[^>]*>/gi,
	/<use\b[^>]*\bhref=["'][^"'#][^"']*#[^>]*>/gi
];

/**
 * @param {string} html
 * @param {string} file  Pfad der geprüften Datei
 * @returns {{ rule: string, level: 'warn', line: number, message: string, suggestion: string }[]}
 */
export function missingAssets(html, file) {
	const base = dirname(resolve(file));
	/** @type {Map<string, number>} */
	const seen = new Map();
	for (const re of SOURCES)
		for (const m of html.matchAll(re)) {
			const ref = /\b(?:href|src)=["']([^"']+)["']/i.exec(m[0])?.[1] ?? '';
			const path = ref.split(/[?#]/)[0];
			if (!path || /^([a-z][a-z0-9+.-]*:|\/)/i.test(path) || seen.has(path)) continue;
			seen.set(path, html.slice(0, m.index).split('\n').length);
		}
	return [...seen.entries()]
		.filter(([path]) => !existsSync(resolve(base, decodeURIComponent(path))))
		.map(([path, line]) => ({
			rule: 'zds/asset-missing',
			level: /** @type {const} */ ('warn'),
			line,
			message: `Eingebundene Datei fehlt neben der Seite: ${path}`,
			suggestion: path.includes('@zeitonline/zds')
				? 'Die Seite neu schreiben lassen (zds render … --document --out ordner/seite.html): zds rechnet den Pfad zum Paket dann vom Ordner der Datei aus. Sonst den Pfad im <head> an den Ablageort anpassen; ohne die Dateien bleibt die Seite ungestylt.'
				: 'Datei ablegen oder den Pfad korrigieren.'
		}));
}
