// @ts-check
/**
 * Verhalten des Popovers: Der Auslöser öffnet den Dialog, auf dem Handy als Blatt (showModal), ab
 * 48em als Sprechblase über dem Auslöser (show). Escape, Schließen und ein Klick daneben schließen
 * ihn; der Fokus geht an den Auslöser zurück. Das Skript von zeit.de lag nicht vor, das Verhalten
 * folgt dem Markup (dialog mit form method="dialog"). Wie popover.js von zeit.de (3452.js):
 * Solange das Blatt offen ist, trägt <html> die Klasse no-scroll; wechselt die Fensterbreite über
 * 48em, schließt ein offenes Popover.
 *
 * Ein Listener am Dokument (Event-Delegation); SSR-sicher, der Modulkörper fasst document nicht an.
 */

const ROOT = '.z-popover';

const parts = (/** @type {Element} */ root) => ({
	trigger: /** @type {HTMLButtonElement | null} */ (
		root.querySelector(':scope > .z-popover__trigger')
	),
	dialog: /** @type {HTMLDialogElement | null} */ (root.querySelector(':scope > .z-popover__modal'))
});

/** @type {MediaQueryList | undefined} */
let wide;

/** Schließen und no-scroll lösen; close feuert erst später (und headless gar nicht). */
function close(/** @type {HTMLDialogElement} */ dialog) {
	dialog.close();
	unlock();
}

function unlock() {
	if (!document.querySelector('.z-popover__modal[open]:modal'))
		document.documentElement.classList.remove('no-scroll');
}

function open(/** @type {Element} */ root) {
	const { trigger, dialog } = parts(root);
	if (!dialog) return;
	if (dialog.open) close(dialog);
	if (!wide) {
		wide = window.matchMedia('(min-width: 48em)');
		wide.addEventListener('change', () => {
			for (const d of document.querySelectorAll('.z-popover__modal[open]'))
				close(/** @type {HTMLDialogElement} */ (d));
		});
	}
	if (wide.matches) dialog.show();
	else {
		document.documentElement.classList.add('no-scroll');
		dialog.showModal();
	}
	trigger?.setAttribute('aria-expanded', 'true');
	dialog.querySelector('a, button:not(.z-popover__close-button)')?.focus?.();
}

let wired = false;

export function initPopover() {
	if (wired || typeof document === 'undefined') return;
	wired = true;
	document.addEventListener('click', (event) => {
		const target = event.target;
		if (!(target instanceof Element)) return;
		const trigger = target.closest('.z-popover__trigger');
		const root = trigger?.closest(ROOT);
		if (trigger && root) {
			const { dialog } = parts(root);
			if (dialog?.open) close(dialog);
			else open(root);
			return;
		}
		// Daneben geklickt: offene Sprechblasen schließen. Beim Blatt trifft der Klick den Dialog
		// selbst (den Hintergrund), nicht seinen Inhalt.
		for (const dialog of document.querySelectorAll('.z-popover__modal[open]'))
			if (!dialog.contains(target) || target === dialog)
				close(/** @type {HTMLDialogElement} */ (dialog));
	});
	document.addEventListener('keydown', (event) => {
		if (event.key !== 'Escape') return;
		for (const dialog of document.querySelectorAll('.z-popover__modal[open]'))
			close(/** @type {HTMLDialogElement} */ (dialog));
	});
	// close steigt nicht auf; in der Einfangphase hört das Dokument es trotzdem.
	document.addEventListener(
		'close',
		(event) => {
			const dialog = event.target;
			if (!(dialog instanceof Element) || !dialog.matches('.z-popover__modal')) return;
			unlock();
			const root = dialog.closest(ROOT);
			const trigger = root && parts(root).trigger;
			if (!trigger) return;
			trigger.setAttribute('aria-expanded', 'false');
			if (
				!document.activeElement ||
				dialog.contains(document.activeElement) ||
				document.activeElement === document.body
			)
				trigger.focus();
		},
		true
	);
}

initPopover();
