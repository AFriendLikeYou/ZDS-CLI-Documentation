<!--
  Bühne in fester Breite — zeigt die Komponente so, wie sie auf einem schmalen Bildschirm aussieht.

  Ein eigenes Fenster (iframe) ist nötig, weil Regeln wie „ab 768 px“ auf die Fensterbreite
  schauen, nicht auf die Breite der Bühne. Styles und Icon-Sprite werden aus der Seite
  übernommen: Das Fenster zeigt also dieselben Dateien wie die Bühne daneben, nichts ist kopiert.
  Verhalten per Skript (z. B. Aufklappen beim Accordion) läuft hier nicht mit.
-->
<script>
	/**
	 * @type {{
	 *   markup: string,   // fertiges HTML aus instantiateState
	 *   width: number,    // Fensterbreite in px
	 *   theme: string,    // 'light' | 'dark'
	 *   fill?: boolean,   // Komponente füllt die Breite
	 *   frame?: boolean,  // Komponente ist fest am Fensterrand positioniert
	 *   title: string     // Name des Fensters für Screenreader
	 * }}
	 */
	let { markup, width, theme, fill = false, frame = false, title } = $props();

	let height = $state(200);

	/** @param {HTMLIFrameElement} iframe */
	function stage(iframe) {
		const classes = ['stage', `zds-stage--${theme}`, fill && 'stage--fill', frame && 'stage--frame']
			.filter(Boolean)
			.join(' ');
		const html = markup;
		/** @type {ResizeObserver | undefined} */
		let observer;
		/** @type {MutationObserver | undefined} */
		let spriteWatch;

		const paint = () => {
			const doc = iframe.contentDocument;
			if (!doc?.body) return;
			if (!doc.head.childElementCount) {
				doc.documentElement.lang = 'de';
				for (const node of document.head.querySelectorAll('style, link[rel="stylesheet"]'))
					doc.head.append(node.cloneNode(true));
			}
			// Klassen am Wurzelelement mitnehmen: Manche Regeln hängen daran (z. B. `.js` beim Accordion).
			doc.documentElement.className = document.documentElement.className;
			// Markup aus der Paket-Definition (vertrauenswürdig); Texteingaben maskiert instantiate selbst.
			doc.body.innerHTML = `<div class="${classes}">${html}</div>`;
			// Das Sprite hängt das Layout erst nach dem Laden ein; kommt es später, hier nachreichen.
			const addSprite = () => {
				const sprite = document.getElementById('zds-icon-sprite');
				if (!sprite || doc.getElementById('zds-icon-sprite')) return !!sprite;
				doc.body.append(sprite.cloneNode(true));
				return true;
			};
			spriteWatch?.disconnect();
			if (!addSprite()) {
				spriteWatch = new MutationObserver(() => addSprite() && spriteWatch?.disconnect());
				spriteWatch.observe(document.body, { childList: true });
			}

			const box = /** @type {HTMLElement} */ (doc.body.firstElementChild);
			observer?.disconnect();
			observer = new ResizeObserver(() => (height = Math.ceil(box.getBoundingClientRect().height)));
			observer.observe(box);
		};

		// Das leere Startdokument wird beim Laden ersetzt — danach noch einmal zeichnen.
		iframe.addEventListener('load', paint);
		paint();
		return () => {
			iframe.removeEventListener('load', paint);
			observer?.disconnect();
			spriteWatch?.disconnect();
		};
	}
</script>

<div class="stage-frame">
	<iframe
		class="stage-frame__window"
		{title}
		srcdoc="<!doctype html><html><head></head><body></body></html>"
		style:width="{width}px"
		style:height="{height}px"
		{@attach stage}
	></iframe>
	<p class="stage-frame__label">{width} px breit</p>
</div>

<style>
	.stage-frame {
		padding: 16px 16px 8px;
		border-bottom: 1px solid var(--site-border);
		background: var(--site-surface);
		overflow-x: auto;
	}
	.stage-frame__window {
		display: block;
		/* Breite und Höhe meinen das Fenster selbst, der Rahmen kommt außen dazu. */
		box-sizing: content-box;
		margin: 0 auto;
		border: 1px solid var(--site-border);
		border-radius: 6px;
		background: var(--site-bg);
		transition: width 240ms var(--site-ease);
	}
	.stage-frame__label {
		margin: 8px 0 0;
		font-size: var(--site-type-s);
		text-align: center;
		color: var(--site-muted);
	}
	@media (prefers-reduced-motion: reduce) {
		.stage-frame__window {
			transition: none;
		}
	}
</style>
