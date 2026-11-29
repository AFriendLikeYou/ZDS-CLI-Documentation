// @ts-check
// Hausschriften: Tablet Gothic, Franziska und Tiemann Schmal. Quelle der Dateien ist
// site/static/fonts; der Build legt sie mit fonts.css nach dist/, damit Vorschau, Prüfbilder und
// ganze Seiten aus dem Paket sie immer haben. Die Dateien sind lizenziert: nur für ZEIT-Projekte.

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Familie und Schnitt je Datei, so wie die Komponenten sie im CSS nennen. */
export const HOUSE_FONTS = [
	{ file: 'TabletGothic-Regular.woff2', family: 'TabletGothic', weight: '400' },
	{ file: 'TabletGothic-Bold.woff2', family: 'TabletGothic', weight: '700' },
	{ file: 'FranziskaWebPro.woff2', family: 'FranziskaWebPro', weight: '400' },
	// Nur ein Schnitt: als ganze Spanne erklärt, sonst fettet der Browser ihn künstlich.
	{ file: 'ZeitTiemann-Schmal.woff2', family: 'ZeitTiemannSchmal', weight: '400 700' }
];

export const HOUSE_FAMILIES = [...new Set(HOUSE_FONTS.map((f) => f.family))];

export const FONTS_SOURCE = fileURLToPath(new URL('../../site/static/fonts/', import.meta.url));

/** Ordner mit den Schriften: im installierten Paket dist/fonts, im Repo auch die Quelle. */
export const FONTS_DIR =
	[fileURLToPath(new URL('../../dist/fonts/', import.meta.url)), FONTS_SOURCE].find((dir) =>
		existsSync(join(dir, HOUSE_FONTS[0].file))
	) ?? FONTS_SOURCE;

/**
 * @font-face-Regeln für alle Hausschriften, die im Ordner liegen.
 * @param {(file: string) => string} url  Adresse der Datei, etwa file://…, fonts/… oder /zds-fonts/…
 * @param {string} [dir]
 */
export function houseFontFaces(url, dir = FONTS_DIR) {
	return HOUSE_FONTS.filter((f) => existsSync(join(dir, f.file))).map(
		(f) =>
			`@font-face { font-family: '${f.family}'; font-weight: ${f.weight}; font-style: normal; font-display: swap; src: url('${url(f.file)}') format('woff2'); }`
	);
}
