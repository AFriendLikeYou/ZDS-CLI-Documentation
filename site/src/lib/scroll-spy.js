// Markiert im Inhaltsverzeichnis („Auf dieser Seite“) den Abschnitt, der gerade gelesen wird.
// Als {@attach scrollSpy} an das <nav> mit den Sprunglinks hängen.

/** So weit unter dem oberen Rand gilt ein Abschnitt als erreicht (Seitenkopf plus haftende Leiste). */
const OFFSET = 150;

/** @param {HTMLElement} nav */
export function scrollSpy(nav) {
	let frame = 0;
	const update = () => {
		const links = /** @type {HTMLAnchorElement[]} */ ([...nav.querySelectorAll('a[href^="#"]')]);
		/** @type {HTMLAnchorElement | undefined} */
		let current;
		for (const link of links) {
			const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
			// Ausgeblendete Abschnitte (anderer Reiter) haben keine Fläche und zählen nicht.
			if (!target || !target.getClientRects().length) continue;
			if (target.getBoundingClientRect().top <= OFFSET) current = link;
			else if (!current) current = link;
		}
		// Am Seitenende reicht der letzte Abschnitt oft nicht bis zur Marke: dann gilt er trotzdem.
		const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
		if (atEnd) {
			current =
				links.findLast(
					(l) =>
						document.getElementById(decodeURIComponent(l.hash.slice(1)))?.getClientRects().length
				) ?? current;
		}
		for (const link of links) {
			if (link === current) link.setAttribute('aria-current', 'location');
			else link.removeAttribute('aria-current');
		}
	};
	const schedule = () => {
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(update);
	};
	schedule();
	window.addEventListener('scroll', schedule, { passive: true });
	window.addEventListener('resize', schedule);
	// Wechselt der Reiter, tauscht die Seite die Links aus: dann neu bestimmen.
	const observer = new MutationObserver(schedule);
	observer.observe(nav, { childList: true });
	return () => {
		cancelAnimationFrame(frame);
		window.removeEventListener('scroll', schedule);
		window.removeEventListener('resize', schedule);
		observer.disconnect();
	};
}
