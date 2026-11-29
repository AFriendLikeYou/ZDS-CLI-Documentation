// @ts-check
/**
 * Verhalten des Seitenkopfs: Menü und Nutzermenü öffnen und schließen. Das Skript von zeit.de lag
 * nicht vor; es folgt dem Markup: Knopf mit aria-controls, Menü mit aria-hidden. Ohne Skript öffnet
 * das CSS das Menü über das Sprungziel (:target), sofern aria-hidden im Markup fehlt.
 *
 * Ein Listener am Dokument (Event-Delegation); SSR-sicher, der Modulkörper fasst document nicht an.
 */

const BUTTON = '.z-header__button[aria-controls]';

/** Ein Menü öffnen oder schließen: aria-expanded am Knopf und aria-hidden am Menü gemeinsam. */
function setOpen(/** @type {Element} */ button, /** @type {boolean} */ open) {
	const menu = document.getElementById(button.getAttribute('aria-controls') ?? '');
	if (!menu) return;
	button.setAttribute('aria-expanded', String(open));
	// Menühöhe auf dem Handy: Fenster minus Kopf (CSS --nav-height, auf zeit.de vom Skript gesetzt).
	const bar = button.closest('.z-header');
	if (open && bar instanceof HTMLElement)
		bar.style.setProperty('--nav-height', `${Math.round(bar.getBoundingClientRect().bottom)}px`);
	menu.setAttribute('aria-hidden', String(!open));
	// Der durchsichtige Kopf wird auf dem Handy weiß, solange ein Menü offen ist (CSS: [data-open]).
	const header = button.closest('.z-header');
	if (header)
		header.setAttribute(
			'data-open',
			String(Boolean(header.querySelector('.z-header__button[aria-expanded="true"]')))
		);
}

/** Alle offenen Menüs eines Kopfes schließen, außer dem genannten Knopf. */
function closeAll(/** @type {ParentNode} */ scope, /** @type {Element | null} */ except = null) {
	for (const button of scope.querySelectorAll(`${BUTTON}[aria-expanded="true"]`))
		if (button !== except) setOpen(button, false);
}

let wired = false;

export function initHeader() {
	if (wired || typeof document === 'undefined') return;
	wired = true;
	document.addEventListener('click', (event) => {
		const target = event.target;
		if (!(target instanceof Element)) return;
		const button = target.closest(BUTTON);
		if (button) {
			event.preventDefault();
			const header = button.closest('.z-header') ?? document;
			const open = button.getAttribute('aria-expanded') !== 'true';
			closeAll(header, button);
			setOpen(button, open);
			return;
		}
		// Klick außerhalb eines offenen Menüs schließt es.
		if (!target.closest('.z-header__content')) closeAll(document);
	});
	document.addEventListener('keydown', (event) => {
		if (event.key !== 'Escape') return;
		const open = document.querySelector(`${BUTTON}[aria-expanded="true"]`);
		if (!open) return;
		closeAll(document);
		if (open instanceof HTMLElement) open.focus();
	});
}

initHeader();
