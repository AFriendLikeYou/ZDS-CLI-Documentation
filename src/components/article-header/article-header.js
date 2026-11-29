// @ts-check
/**
 * Aufklappbare Kästen im Artikelkopf (zeit.de .js-showable): „Zusammenfassen“ öffnet die
 * KI-Zusammenfassung, der Info-Knopf am Datum das erste Erscheinen. Knopf mit aria-controls und
 * aria-expanded, Kasten mit aria-hidden; das Kreuz im Kasten schließt ihn und gibt den Fokus an den
 * Knopf zurück. Das Skript von zeit.de lag nicht vor.
 * Ein Listener am Dokument; SSR-sicher, der Modulkörper fasst document nicht an.
 */

const SCOPE = '.z-article-header';

function toggle(/** @type {string} */ id, /** @type {boolean} */ open) {
	const panel = document.getElementById(id);
	if (!panel) return;
	if (open) panel.removeAttribute('aria-hidden');
	else panel.setAttribute('aria-hidden', 'true');
	for (const button of document.querySelectorAll(`[aria-controls="${id}"][aria-expanded]`))
		button.setAttribute('aria-expanded', String(open));
}

let wired = false;

export function initArticleHeader() {
	if (wired || typeof document === 'undefined') return;
	wired = true;
	document.addEventListener('click', (event) => {
		const target = event.target;
		if (!(target instanceof Element)) return;
		const button = target.closest(`${SCOPE} button[aria-controls]`);
		const id = button?.getAttribute('aria-controls');
		if (!button || !id || !document.getElementById(id)?.matches('.z-article-header__showable'))
			return;
		if (button.matches('.z-article-header__close')) {
			toggle(id, false);
			/** @type {HTMLElement | null} */ (
				document.querySelector(`[aria-controls="${id}"][aria-expanded]`)
			)?.focus();
		} else toggle(id, button.getAttribute('aria-expanded') !== 'true');
	});
}

initArticleHeader();
