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
	const safe =
		src &&
		src !== preset &&
		// Browser streichen Tabs und Zeilenumbrüche aus Adressen („java\tscript:“): gar nicht erst zulassen.
		!/[\s\u0000-\u001f\u007f]/.test(src) &&
		(/^(?:https?:\/\/|data:image\/)/i.test(src) || !/^[a-z][a-z0-9+.-]*:/i.test(src));
	return safe ? escapeHtml(src).replaceAll('{', '%7B').replaceAll('}', '%7D') : fallback;
}

/** Beschreibung der Eigenschaft, gleich für alle Bausteine. */
export const IMAGE_SRC_DESCRIPTION =
	'Adresse des Bildes: https://…, ein absoluter oder relativer Pfad (/bilder/foto.jpg, bilder/foto.jpg) oder data:image/…. Bis sie gesetzt ist, steht das graue Platzhalterbild da; eine unsichere Adresse (javascript: und andere) ersetzt das Paket ebenfalls durch den Platzhalter. width und height bleiben, das Seitenverhältnis setzt das CSS.';
