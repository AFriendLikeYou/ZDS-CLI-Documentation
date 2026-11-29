// @ts-check
/**
 * „Nach oben“ im Seitenfuß: springt an den Anfang der Seite (ohne Animation, wie zeit.de) und setzt
 * den Fokus auf den Hauptinhalt, damit Tastatur und Screenreader mitkommen.
 * Ein Listener am Dokument; SSR-sicher, der Modulkörper fasst document nicht an.
 */

let wired = false;

export function initFooter() {
	if (wired || typeof document === 'undefined') return;
	wired = true;
	document.addEventListener('click', (event) => {
		const target = event.target;
		if (!(target instanceof Element) || !target.closest('.z-footer__top')) return;
		window.scroll({ top: 0, behavior: 'instant' });
		const main = document.querySelector('main');
		if (main instanceof HTMLElement) {
			if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
			main.focus({ preventScroll: true });
		}
	});
}

initFooter();
