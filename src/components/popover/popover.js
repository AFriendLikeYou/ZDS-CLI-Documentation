// @ts-check
/**
 * Verhalten des Popovers: Der Auslöser öffnet den Dialog, auf dem Handy als Blatt (showModal), ab
 * 48em als Sprechblase über dem Auslöser (show). Escape, Schließen und ein Klick daneben schließen
 * ihn; der Fokus geht an den Auslöser zurück. Das Skript von zeit.de lag nicht vor, das Verhalten
 * folgt dem Markup (dialog mit form method="dialog").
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

function open(/** @type {Element} */ root) {
	const { trigger, dialog } = parts(root);
	if (!dialog) return;
	if (dialog.open) dialog.close();
	if (window.matchMedia('(min-width: 48em)').matches) dialog.show();
	else dialog.showModal();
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
			if (dialog?.open) dialog.close();
			else open(root);
			return;
		}
		// Daneben geklickt: offene Sprechblasen schließen. Beim Blatt trifft der Klick den Dialog
		// selbst (den Hintergrund), nicht seinen Inhalt.
		for (const dialog of document.querySelectorAll('.z-popover__modal[open]'))
			if (!dialog.contains(target) || target === dialog)
				/** @type {HTMLDialogElement} */ (dialog).close();
	});
	document.addEventListener('keydown', (event) => {
		if (event.key !== 'Escape') return;
		for (const dialog of document.querySelectorAll('.z-popover__modal[open]'))
			/** @type {HTMLDialogElement} */ (dialog).close();
	});
	// close steigt nicht auf; in der Einfangphase hört das Dokument es trotzdem.
	document.addEventListener(
		'close',
		(event) => {
			const dialog = event.target;
			if (!(dialog instanceof Element) || !dialog.matches('.z-popover__modal')) return;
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
