// @ts-check
/**
 * Folgen-Knopf (.z-follow-button, auch in teaser layout=cellFollow, author-header und
 * centerpage-header): Klick schaltet aria-pressed, die Klasse z-follow-button--followed und den
 * Text zwischen der Beschriftung und „Gefolgt“, wie das Skript von zeit.de (2080.js) nach der
 * Antwort des Servers. Das Paket fragt keinen Server und zeigt keinen Anmeldehinweis: Es meldet
 * den Wechsel mit dem Ereignis „z-follow-change“ (detail.following) am Knopf; die Anbindung (und
 * bei einem Fehler das Zurücksetzen über setFollowing) übernimmt die Seite.
 *
 * Ein Listener am Dokument; SSR-sicher, der Modulkörper fasst document nicht an.
 */

const FOLLOWED = 'z-follow-button--followed';
const FOLLOWING_TEXT = 'Gefolgt';

/**
 * Zustand setzen, ohne Ereignis. Die ursprüngliche Beschriftung merkt sich der Knopf in
 * data-label (zeit.de nimmt aria-label, das im Markup des Pakets fehlt).
 * @param {HTMLElement} button
 * @param {boolean} following
 */
export function setFollowing(button, following) {
	if (!button.dataset.label)
		button.dataset.label =
			button.getAttribute('aria-pressed') === 'true'
				? (button.getAttribute('aria-label') ?? 'Folgen')
				: (button.textContent?.trim() ?? '');
	button.classList.toggle(FOLLOWED, following);
	button.setAttribute('aria-pressed', String(following));
	button.textContent = following ? FOLLOWING_TEXT : button.dataset.label;
}

let wired = false;

export function initFollowButton() {
	if (wired || typeof document === 'undefined') return;
	wired = true;
	document.addEventListener('click', (event) => {
		const button =
			event.target instanceof Element ? event.target.closest('.z-follow-button') : null;
		if (!(button instanceof HTMLElement)) return;
		const following = button.getAttribute('aria-pressed') !== 'true';
		setFollowing(button, following);
		button.dispatchEvent(
			new CustomEvent('z-follow-change', { bubbles: true, detail: { following } })
		);
	});
}

initFollowButton();
