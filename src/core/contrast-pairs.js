// @ts-check
// Kontrastpaare der Rollen-Tokens, nach BELLAs contrast-pairs-Prüfung (github.com/emcdanie/bella):
// Welche Vordergrund-Rolle auf welcher Fläche stehen darf, mit Mindestkontrast nach WCAG 2.2.
// Text 4,5:1 (1.4.3), Bedienelemente und Fokus 3:1 (1.4.11). Geprüft hell und dunkel in
// test/contrast-pairs.test.js. Bekannte Unterschreitungen stehen in KNOWN_SHORTFALLS mit Grund:
// Sie bleiben sichtbar, und eine behobene fällt als veraltet auf.

/** @typedef {{ fg: string, bg: string, min: number, use: string }} ContrastPair */

const TEXT = 4.5;
const UI = 3;

/** @type {ContrastPair[]} */
export const CONTRAST_PAIRS = [
	...['text-100', 'text-70', 'text-55'].flatMap((fg) =>
		['background-0', 'background-10', 'background-20'].map((bg) => ({
			fg,
			bg,
			min: TEXT,
			use: 'Text nach Rang'
		}))
	),
	{ fg: 'accent-100', bg: 'background-0', min: TEXT, use: 'Kicker' },
	{ fg: 'accent-100', bg: 'background-10', min: TEXT, use: 'Kicker auf getönter Fläche' },
	{ fg: 'error-70', bg: 'background-0', min: TEXT, use: 'Fehlertext am Feld' },
	{ fg: 'focus-100', bg: 'background-0', min: UI, use: 'Fokusring' },
	{ fg: 'focus-100', bg: 'background-10', min: UI, use: 'Fokusring auf getönter Fläche' },
	{ fg: 'border-100', bg: 'background-0', min: UI, use: 'Rand von Eingabefeldern' },
	{ fg: 'border-hover', bg: 'background-0', min: UI, use: 'Rand bei Hover' }
];

/**
 * Bekannte Unterschreitungen, Stand 03.12.2026. Schlüssel: Modus fg/bg. Entscheidung offen:
 * Token anpassen oder Paar verbieten. Behoben → Eintrag löschen (der Test verlangt es).
 * @type {Record<string, string>}
 */
export const KNOWN_SHORTFALLS = {
	'light text-55/background-20': '4,11:1 – Datum und Zähler auf /20 zu blass',
	'dark accent-100/background-10': '3,82:1 – roter Kicker auf dunkler Tönung',
	'light border-100/background-0': '1,60:1 – Feldrand allein erkennt man nicht (1.4.11)',
	'dark border-100/background-0': '1,55:1 – Feldrand allein erkennt man nicht (1.4.11)'
};

/** Relative Leuchtdichte einer Hex-Farbe. @param {string} hex */
const luminance = (hex) => {
	const h = hex.replace('#', '');
	const [r, g, b] = [0, 2, 4]
		.map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
		.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Kontrast zweier Hex-Farben nach WCAG. @param {string} a @param {string} b */
export const contrastRatio = (a, b) => {
	const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
	return (x + 0.05) / (y + 0.05);
};
