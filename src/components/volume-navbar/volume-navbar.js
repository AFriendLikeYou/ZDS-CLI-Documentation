// @ts-check
/**
 * Ausgabenleiste: Die beiden Popover (Ausgaben, Inhalt) öffnet der Browser über popovertarget.
 * Das Skript setzt sie unter die Leiste (links unter die Ausgabe, rechts bündig mit „Inhalt“),
 * hält aria-expanded am Knopf aktuell und schließt sie beim Klick auf einen Link darin (etwa den
 * Sprung zu einem Ressort). Das Skript von zeit.de lag nicht vor.
 * Ein Listener am Dokument (toggle in der Einfangphase); SSR-sicher.
 */

const DROPDOWN = '.z-volume-navbar__dropdown';

function place(/** @type {HTMLElement} */ dropdown) {
	const bar = dropdown.closest('.z-volume-navbar');
	const button = bar?.querySelector(`[popovertarget="${dropdown.id}"]`);
	if (!bar || !button) return;
	const barBox = bar.getBoundingClientRect();
	const box = button.getBoundingClientRect();
	dropdown.style.setProperty('--z-volume-navbar-top', `${Math.round(barBox.bottom)}px`);
	const width = Math.min(360, window.innerWidth);
	const left = dropdown.matches('.z-volume-navbar__dropdown--right') ? box.right - width : box.left;
	dropdown.style.setProperty('--z-volume-navbar-left', `${Math.max(0, Math.round(left))}px`);
}

let wired = false;

export function initVolumeNavbar() {
	if (wired || typeof document === 'undefined') return;
	wired = true;
	document.addEventListener(
		'beforetoggle',
		(event) => {
			const dropdown = event.target;
			if (!(dropdown instanceof HTMLElement) || !dropdown.matches(DROPDOWN)) return;
			const open = /** @type {ToggleEvent} */ (event).newState === 'open';
			if (open) place(dropdown);
			dropdown
				.closest('.z-volume-navbar')
				?.querySelector(`[popovertarget="${dropdown.id}"]`)
				?.setAttribute('aria-expanded', String(open));
		},
		true
	);
	// Klick auf einen Link im Menü (etwa der Sprung zu einem Ressort auf derselben Seite): schließen.
	document.addEventListener('click', (event) => {
		const target = event.target;
		if (!(target instanceof Element)) return;
		const link = target.closest(`${DROPDOWN} a[href]`);
		const dropdown = link?.closest(DROPDOWN);
		if (dropdown instanceof HTMLElement && dropdown.matches(':popover-open'))
			dropdown.hidePopover();
	});
}

initVolumeNavbar();
