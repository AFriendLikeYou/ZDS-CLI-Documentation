// @ts-check
/**
 * Umschalter „Erscheinungsbild“ (Automatisch / Hell / Dunkel) im Nutzermenü des Kopfs: Nur Gruppen
 * mit data-color-scheme-toggle. Folgt colorscheme.js von zeit.de: Klasse color-scheme-light oder
 * color-scheme-dark am <html> (leer = System, keine Klasse), gespeichert in localStorage unter
 * „color-scheme“, beim Laden wiederhergestellt; Ereignis „colorscheme“ am window. Trägt <html>
 * data-color-scheme="light|dark", gibt die Seite das Schema vor und der Umschalter tut nichts.
 * Zusätzlich zu zeit.de: aria-pressed am gewählten Knopf.
 *
 * Ein Listener am Dokument; SSR-sicher, der Modulkörper fasst document nicht an.
 */

const TOGGLE = '.z-button-group[data-color-scheme-toggle]';
const KEY = 'color-scheme';
const SCHEMES = ['light', 'dark'];

/** Gewählten Teil markieren: Klasse am <li> und aria-pressed am Knopf gemeinsam. */
function mark(/** @type {string} */ scheme) {
	for (const button of document.querySelectorAll(`${TOGGLE} button.z-button-group__button`)) {
		const on = /** @type {HTMLButtonElement} */ (button).value === scheme;
		button.setAttribute('aria-pressed', String(on));
		button.closest('.z-button-group__item')?.classList.toggle('z-button-group__item--active', on);
	}
}

const locked = () => SCHEMES.includes(document.documentElement.dataset.colorScheme ?? '');

/** Schema setzen; store: auch speichern (Klick), nicht beim Wiederherstellen. */
function set(/** @type {string} */ scheme, /** @type {boolean} */ store) {
	if (locked() || (scheme && !SCHEMES.includes(scheme))) return;
	const html = document.documentElement;
	for (const s of SCHEMES) html.classList.toggle(`color-scheme-${s}`, s === scheme);
	if (store)
		try {
			if (scheme) localStorage.setItem(KEY, scheme);
			else localStorage.removeItem(KEY);
		} catch {
			// ohne localStorage gilt die Wahl nur für diese Seite
		}
	mark(scheme);
}

let wired = false;

export function initButtonGroup() {
	if (wired || typeof document === 'undefined') return;
	wired = true;
	document.addEventListener('click', (event) => {
		const button = event.target instanceof Element ? event.target.closest('button') : null;
		if (!(button instanceof HTMLButtonElement) || !button.closest(TOGGLE) || locked()) return;
		set(button.value, true);
		window.dispatchEvent(new CustomEvent('colorscheme', { detail: button.value }));
	});
	// Andere Teile der Seite können das Schema über dasselbe Ereignis setzen (wie auf zeit.de).
	window.addEventListener('colorscheme', (event) => {
		const scheme = /** @type {CustomEvent} */ (event).detail;
		if (typeof scheme === 'string') set(scheme, false);
	});
	const ready = () => {
		let stored = null;
		try {
			stored = localStorage.getItem(KEY);
		} catch {
			// kein Speicher: Ausgangszustand aus dem Markup
		}
		if (locked()) return mark(document.documentElement.dataset.colorScheme ?? '');
		if (stored && SCHEMES.includes(stored)) set(stored, false);
		else if (document.querySelector(TOGGLE))
			mark(
				SCHEMES.find((s) => document.documentElement.classList.contains(`color-scheme-${s}`)) ?? ''
			);
	};
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
	else ready();
}

initButtonGroup();
