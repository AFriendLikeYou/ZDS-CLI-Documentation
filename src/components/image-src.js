// @ts-check
// Bildquelle für imageSrc: geteilt von allen Bausteinen mit Inhaltsbild. Nur echte Quellen wie beim
// Themen-Filter im Header: http(s), absolute oder relative Pfade, data:image/…; kein javascript:.
import { escapeHtml } from '../core/instantiate.js';

/**
 * Sichere Quelle, fertig für ein Attribut (escaped, geschweifte Klammern kodiert, damit instantiate
 * darin keine Platzhalter füllt), sonst der Platzhalter. Leer, unsicher oder gleich der Vorgabe der
 * Eigenschaft: Platzhalter, damit jede Stelle (Layout) ihren eigenen behält.
 * @param {unknown} value  Wert von imageSrc
 * @param {string} fallback  Platzhalter dieser Stelle
 * @param {string} [preset]  Vorgabe von imageSrc
 */
export function imageSrc(value, fallback, preset) {
	const src = String(value ?? '').trim();
	const gradient = gradientSrc(src);
	if (gradient) return gradient;
	const safe =
		src &&
		src !== preset &&
		// Browser streichen Tabs und Zeilenumbrüche aus Adressen („java\tscript:“): gar nicht erst zulassen.
		!/[\s\u0000-\u001f\u007f]/.test(src) &&
		(/^(?:https?:\/\/|data:image\/)/i.test(src) || !/^[a-z][a-z0-9+.-]*:/i.test(src));
	return safe ? escapeHtml(src).replaceAll('{', '%7B').replaceAll('}', '%7D') : fallback;
}

/** Fertige Verläufe für `gradient:1` bis `gradient:6`: ruhige, dunkle Töne, auf denen heller Text lesbar bleibt. */
const GRADIENTS = [
	['#5a4b27', '#1f1a0d'],
	['#7a2a22', '#2a0d0a'],
	['#27485a', '#0d1920'],
	['#3d5a27', '#141f0d'],
	['#4b275a', '#1a0d20'],
	['#5a5a5a', '#1c1c1c']
];

/** Verlauf für `gradient` ohne Angabe: der helle Fliederton, den die Vorschau im Chat zuerst zeigte. */
const SOFT = ['#e3ddf3', '#a9bdee'];

/**
 * Farbverlauf statt Foto: `gradient`, `gradient:3` (fertiger Verlauf 1 bis 6) oder
 * `gradient:#7a2a22,#2a0d0a` (zwei Hex-Farben). Ergibt ein SVG als data:-Adresse, das jede Fläche
 * füllt und nichts von außen lädt. Alles andere: leer.
 * @param {string} value
 */
export function gradientSrc(value) {
	const m = /^gradient(?::(.*))?$/i.exec(value.trim());
	if (!m) return '';
	const arg = (m[1] ?? '').trim();
	const hex = arg.split(',').map((c) => c.trim());
	const colors =
		hex.length === 2 && hex.every((c) => /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(c))
			? hex
			: /^[1-9]\d*$/.test(arg)
				? GRADIENTS[Math.min(GRADIENTS.length, Number(arg)) - 1]
				: SOFT;
	return gradientSvg(colors[0], colors[1]);
}

/** Verlauf Nummer `index` (beliebige ganze Zahl, läuft um): für Stellen, die selbst einen brauchen. @param {number} index */
export const gradientAt = (index) => {
	const [from, to] = GRADIENTS[Math.abs(index) % GRADIENTS.length];
	return gradientSvg(from, to);
};

/** @param {string} from @param {string} to */
const gradientSvg = (from, to) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="100" height="100" fill="url(#g)"/></svg>`
	)}`;

/** Beschreibung der Eigenschaft, gleich für alle Bausteine. */
export const IMAGE_SRC_DESCRIPTION =
	'Adresse des Bildes: https://…, ein absoluter oder relativer Pfad (/bilder/foto.jpg, bilder/foto.jpg) oder data:image/…. Farbverlauf statt Foto: gradient (hell), gradient:1 bis gradient:6 (dunkel) oder gradient:#7a2a22,#2a0d0a. Bis sie gesetzt ist, steht das graue Platzhalterbild da; eine unsichere Adresse (javascript: und andere) ersetzt das Paket ebenfalls durch den Platzhalter. width und height bleiben, das Seitenverhältnis setzt das CSS.';
