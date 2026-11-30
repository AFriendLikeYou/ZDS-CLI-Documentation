// @ts-check
/**
 * Verhalten des Filter Menu: Der Knopf klappt die Liste auf und zu und hält aria-expanded aktuell.
 * Escape und ein Klick daneben schließen sie; nach Escape geht der Fokus an den Knopf zurück. Immer
 * nur eine Liste offen, wie auf zeit.de. Ohne Skript bleibt die Liste sichtbar (siehe CSS).
 *
 * Ein Listener am Dokument (Event-Delegation); SSR-sicher, der Modulkörper fasst document nicht an.
 */

const ROOT = '.z-filter-menu';
const OPEN = 'z-filter-menu--open';

function setOpen(/** @type {Element} */ root, /** @type {boolean} */ open) {
	root.classList.toggle(OPEN, open);
	root
		.querySelector(':scope > .z-filter-menu__button')
		?.setAttribute('aria-expanded', String(open));
}

const closeAll = (/** @type {Element | null} */ except) => {
	for (const root of document.querySelectorAll(`${ROOT}.${OPEN}`))
		if (root !== except) setOpen(root, false);
};

let wired = false;

export function initFilterMenu() {
	if (wired || typeof document === 'undefined') return;
	wired = true;
	// zeit.de setzt .js am <html>, sobald Skripte laufen; erst dann klappt die Liste zu.
	document.documentElement.classList.add('js');
	document.addEventListener('click', (event) => {
		const target = event.target;
		if (!(target instanceof Element)) return;
		const button = target.closest('.z-filter-menu__button');
		const root = button?.closest(ROOT);
		if (button && root) {
			closeAll(root);
			setOpen(root, !root.classList.contains(OPEN));
			return;
		}
		if (!target.closest(ROOT)) closeAll(null);
	});
	document.addEventListener('keydown', (event) => {
		if (event.key !== 'Escape') return;
		const open = document.querySelector(`${ROOT}.${OPEN}`);
		if (!open) return;
		closeAll(null);
		/** @type {HTMLElement | null} */ (open.querySelector('.z-filter-menu__button'))?.focus();
	});
}

initFilterMenu();
