// @ts-check
/**
 * Fuß des Artikels: „Drucken“ öffnet den Druckdialog, „Link kopieren“ legt die Adresse in die
 * Zwischenablage und meldet es kurz (sichtbar am Knopf, für Screenreader im Status daneben). Die
 * Skripte von zeit.de (js-print-menu, js-copy-inline) lagen nicht vor. Ein Listener am Dokument; SSR-sicher.
 */

let wired = false;

export function initArticleFooter() {
	if (wired || typeof document === 'undefined') return;
	wired = true;
	document.addEventListener('click', (event) => {
		const target = event.target;
		if (!(target instanceof Element)) return;
		if (target.closest('.z-article-footer__print')) return window.print();
		const copy = target.closest('.z-article-footer__copy');
		if (!copy) return;
		const label = copy.querySelector('.z-article-footer__copy-label');
		const status = copy.nextElementSibling;
		navigator.clipboard?.writeText(copy.getAttribute('data-url') || location.href).then(() => {
			if (label) label.textContent = 'Link kopiert';
			if (status) status.textContent = 'Link kopiert';
			setTimeout(() => {
				if (label) label.textContent = 'Link kopieren';
				if (status) status.textContent = '';
			}, 2000);
		});
	});
}

initArticleFooter();
