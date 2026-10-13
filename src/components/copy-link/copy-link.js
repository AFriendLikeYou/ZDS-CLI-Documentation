// @ts-check
/**
 * <zon-copy-link> — Web Component ohne Shadow DOM. Sie umschließt einen normalen
 * Button und den Inline-Hinweis; beide behalten ihr Aussehen aus dem Designsystem.
 * Das Tag fügt nur Verhalten hinzu: Adresse kopieren, Hinweis zeigen und ansagen.
 *
 * Attribute:  url   Adresse zum Kopieren (sonst die Adresse der Seite)
 * Ereignisse: zon-copy { url }  nach erfolgreichem Kopieren (bubbles, composed)
 *
 * SSR-sicher: Ohne customElements (Server) definiert die Datei nichts.
 */

const KOPIERT = 'z-copy-link--copied';
const SICHTBAR_MS = 2000;
// Auf dem Server gibt es kein HTMLElement — dann eine leere Basis, definiert wird unten ohnehin nichts.
const Basis =
	typeof HTMLElement === 'undefined'
		? /** @type {typeof HTMLElement} */ (/** @type {unknown} */ (class {}))
		: HTMLElement;

class ZonCopyLink extends Basis {
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	#timer;
	#klick = () => this.kopieren();

	connectedCallback() {
		this.querySelector('button')?.addEventListener('click', this.#klick);
	}

	disconnectedCallback() {
		this.querySelector('button')?.removeEventListener('click', this.#klick);
		clearTimeout(this.#timer);
	}

	async kopieren() {
		const url = this.getAttribute('url') || location.href;
		try {
			await navigator.clipboard.writeText(url);
		} catch {
			return; // Ohne Zwischenablage-Recht (z. B. eingebettet) kein falsches „kopiert“.
		}
		const hinweis = this.querySelector('.z-copy-link__hint');
		if (hinweis) {
			// Text neu setzen, damit role="status" auch beim zweiten Klick vorliest.
			const text = hinweis.textContent ?? '';
			hinweis.textContent = '';
			requestAnimationFrame(() => (hinweis.textContent = text));
		}
		this.classList.add(KOPIERT);
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => this.classList.remove(KOPIERT), SICHTBAR_MS);
		this.dispatchEvent(
			new CustomEvent('zon-copy', { bubbles: true, composed: true, detail: { url } })
		);
	}
}

if (typeof customElements !== 'undefined' && !customElements.get('zon-copy-link'))
	customElements.define('zon-copy-link', ZonCopyLink);
