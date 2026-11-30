// @ts-check
/**
 * Aufklappbarer Text: Auf- und Zuklappen macht die Checkbox ohne Skript (wrappable.css). Das Skript
 * entscheidet nur einmal beim Laden wie das Inline-Skript auf zeit.de, ob der Text lang genug zum
 * Zuklappen ist: Erst ab mehr als doppelt so hoch wie zugeklappt fällt z-wrappable--uninitialized
 * weg; kürzere Texte stehen ganz da, ohne „Mehr anzeigen“.
 * SSR-sicher: Der Modulkörper fasst document nur an, wenn es eines gibt.
 */

const WURZEL = '.z-wrappable.z-wrappable--uninitialized';

/**
 * Zugeklappte Höhe (9em) im Verhältnis zur ganzen Höhe; ab höchstens 0,5 zuklappen.
 * zeit.de liest die Schriftgröße am Inhalt, das Paket am Kind: Dort löst 9em auf, und der Text
 * Block hat eine eigene Schriftgröße.
 * @param {Element} wurzel
 */
export function initWrappable(wurzel) {
	const inhalt = /** @type {HTMLElement | null} */ (wurzel.querySelector('.z-wrappable__content'));
	const kind = inhalt?.firstElementChild;
	if (!inhalt || !kind) return;
	const style = getComputedStyle(kind);
	const ratio =
		(Number.parseInt(style.getPropertyValue('--grid-animate-height-min-em')) *
			Number.parseInt(style.getPropertyValue('font-size'))) /
		kind.scrollHeight;
	if (!(ratio <= 0.5)) return;
	wurzel.classList.add('z-wrappable--initializing');
	inhalt.style.setProperty('--grid-animate-height-min-fr', `${ratio}fr`);
	wurzel.classList.remove('z-wrappable--uninitialized');
	setTimeout(() => wurzel.classList.remove('z-wrappable--initializing'), 100);
}

function initAll() {
	for (const wurzel of document.querySelectorAll(WURZEL)) initWrappable(wurzel);
}

if (typeof document !== 'undefined') {
	// Wie im Akkordeon: zeit.de setzt .js am <html>, andere Seiten nicht.
	document.documentElement.classList.add('js');
	if (document.readyState === 'loading')
		document.addEventListener('DOMContentLoaded', () => setTimeout(initAll, 0), { once: true });
	else setTimeout(initAll, 0);
}
