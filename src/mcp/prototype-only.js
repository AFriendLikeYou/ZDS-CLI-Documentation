// @ts-check
// Die Vorschau im Chat ist ein Prototyp: Sie lädt nichts von außen und führt nirgends hin. Echte
// Bildadressen und Links aus den Angaben des Agenten werden deshalb vor dem Zeigen ersetzt.
import { gradientAt } from '../components/image-src.js';

/** Adresse, die aus dem Prototyp hinausführt: mit Schema (https:, mailto:, tel: …) oder //host. */
const REAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

/**
 * Markup für die Vorschau ohne echte Adressen:
 * - Bilder mit Adresse (alles außer data:) werden Farbverläufe, je Adresse derselbe, nacheinander
 *   verschiedene; srcset entfällt. Video, Audio, iframe und source verlieren ihre Quelle.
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
			if (!address || /^data:/i.test(address)) return all;
			if (!images.has(address)) images.set(address, gradientAt(images.size));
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
