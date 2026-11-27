// @ts-check
/**
 * Verhalten des Aufklappers: Zustand umschalten und ARIA nachführen. Die Bewegung
 * steht vollständig in accordion.css (grid-template-rows 0fr → 1fr).
 *
 * Ein Listener am Dokument (Event-Delegation) bedient auch nachgeladene Auslöser.
 * SSR-sicher: Der Modulkörper fasst weder document noch window an.
 * Ohne dieses Skript bleibt der Aufklapper zu — wer Inhalte ohne JavaScript
 * erreichbar braucht, rendert is-active + aria-expanded="true" mit.
 */

/** Zustandsklasse der Produktion. */
export const OPEN_CLASS = 'is-active';
const AUSLOESER = '.z-accordion__button';
const WURZEL = '.z-accordion';

let laufendeNummer = 0;

/** @param {Element} wurzel */
export function isOpen(wurzel) {
	return wurzel.classList.contains(OPEN_CLASS);
}

/**
 * Klasse UND aria-expanded in einem Schritt — getrennt gepflegt laufen sie auseinander.
 * @param {Element} wurzel
 * @param {boolean} offen
 */
export function setOpen(wurzel, offen) {
	wurzel.classList.toggle(OPEN_CLASS, offen);
	wurzel.querySelector(AUSLOESER)?.setAttribute('aria-expanded', String(offen));
}

/**
 * aria-controls ↔ id verbinden, nur wo das Markup sie nicht mitbringt.
 * @param {Element} wurzel
 */
export function wireAria(wurzel) {
	const knopf = wurzel.querySelector(AUSLOESER);
	const inhalt = wurzel.querySelector('.z-accordion__content');
	if (!knopf || !inhalt) return;
	if (!knopf.hasAttribute('aria-expanded'))
		knopf.setAttribute('aria-expanded', String(isOpen(wurzel)));
	if (!knopf.getAttribute('aria-controls')) {
		const id = inhalt.id || `z-accordion-panel-${++laufendeNummer}`;
		inhalt.id = id;
		knopf.setAttribute('aria-controls', id);
	}
}

let verdrahtet = false;

/** Idempotent: ein zweiter Listener schlösse den Aufklapper im selben Klick wieder. */
export function initAccordion() {
	if (verdrahtet || typeof document === 'undefined') return;
	verdrahtet = true;
	// zeit.de setzt .js am <html>, sobald Skripte laufen; erst dann klappt der Inhalt zu. Ohne Skript
	// bleibt er offen und lesbar. Auf anderen Seiten setzt das niemand, also hier.
	document.documentElement.classList.add('js');
	document.addEventListener('click', (ereignis) => {
		const ziel = ereignis.target;
		if (!(ziel instanceof Element)) return;
		const knopf = ziel.closest(AUSLOESER);
		const wurzel = knopf?.closest(WURZEL);
		if (!knopf || !wurzel) return;
		wireAria(wurzel);
		setOpen(wurzel, !isOpen(wurzel));
	});
}

initAccordion();
