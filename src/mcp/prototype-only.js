// @ts-check
// Die Vorschau im Chat ist ein Prototyp: Sie lädt nichts von außen und führt nirgends hin. Echte
// Bildadressen und Links aus den Angaben des Agenten werden deshalb vor dem Zeigen ersetzt.
import { gradientSrc } from '../components/image-src.js';

/** Festgelegtes Ersatzbild für alles: der helle Fliederverlauf (wie `gradient`). */
const FALLBACK = gradientSrc('gradient');

/** Platzhalterbild des Pakets: SVG mit grauer Fläche (#d8d8d8) und Beschriftung. */
const PLACEHOLDER = /^data:image\/svg\+xml,.*fill%3D%22%23d8d8d8%22.*%3Ctext/i;

/** Adresse, die aus dem Prototyp hinausführt: mit Schema (https:, mailto:, tel: …) oder //host. */
const REAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

/**
 * Markup für die Vorschau ohne echte Adressen:
 * - Bilder mit Adresse (alles außer data:) werden Farbverläufe, je Adresse derselbe, nacheinander
 *   alle im festgelegten hellen Fliederverlauf; srcset entfällt. Video, Audio, iframe und source verlieren ihre Quelle.
 * - Links, die hinausführen (https://…, //…, mailto:, tel:), zeigen auf „#“. Sprungmarken und die
 *   neutralen Pfade der Vorlagen (/adresse-1) bleiben.
 * @param {string} html
 * @returns {{ html: string, images: number, links: number }}
 */
export function prototypeOnly(html) {
	/** @type {Map<string, string>} */
	const images = new Map();
	let links = 0;
	const out = html
		.replace(/(<img\b[^>]*?\ssrc=")([^"]*)(")/gi, (all, before, src, after) => {
			const address = src.trim();
			// Graues Platzhalterbild des Pakets („Bild“, „Cover“): in der Vorschau das festgelegte Ersatzbild
			if (PLACEHOLDER.test(address)) return `${before}${FALLBACK}${after}`;
			if (!address || /^data:/i.test(address)) return all;
			images.set(address, FALLBACK);
			return `${before}${images.get(address)}${after}`;
		})
		.replace(/(<(?:img|source)\b[^>]*?)\ssrcset="(?!data:)[^"]*"/gi, '$1')
		.replace(/(<(?:video|audio|iframe|source|embed)\b[^>]*?)\ssrc="(?!data:)[^"]*"/gi, '$1')
		.replace(/(<(?:a|area)\b[^>]*?\shref=")([^"]*)(")/gi, (all, before, href, after) => {
			if (!REAL.test(href.trim())) return all;
			links++;
			return `${before}#${after}`;
		});
	return { html: out, images: images.size, links };
}

/**
 * Ein Satz für den Agenten, wenn er Bildadressen gesetzt hat; sonst leer. Links ersetzt die Vorschau
 * still: Die Bausteine und Vorlagen bringen selbst Beispiel-Links mit, die nicht der Agent gesetzt hat.
 * @param {{ images: number }} replaced
 */
export function prototypeNote({ images }) {
	if (!images) return '';
	return `Prototyp ohne echte Adressen: ${images} ${images === 1 ? 'Bildadresse' : 'Bildadressen'} als Farbverlauf gezeigt, Links führen nirgends hin. Künftig keine echten Bildadressen oder Links setzen: imageSrc "gradient" (oder "gradient:1" bis "gradient:6"), href weglassen oder "#".`;
}
