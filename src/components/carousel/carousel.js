// @ts-check
/**
 * Blättern im Karussell: Die Knöpfe schieben um eine Folie weiter, und der Zustand am Anfang und
 * am Ende (Knöpfe gesperrt, Verlauf weg) folgt dem Scrollen, auch beim Wischen.
 * SSR-sicher: Der Modulkörper fasst document erst an, wenn es ihn gibt.
 */
const WURZEL = '.z-carousel';
const REIHE = '.z-carousel__scroll-container';

/** @param {Element} wurzel */
export function updateEdges(wurzel) {
	const reihe = wurzel.querySelector(REIHE);
	if (!(reihe instanceof HTMLElement)) return;
	const amAnfang = reihe.scrollLeft <= 1;
	const amEnde = reihe.scrollLeft + reihe.clientWidth >= reihe.scrollWidth - 1;
	wurzel.classList.toggle('z-carousel--at-start', amAnfang);
	wurzel.classList.toggle('z-carousel--at-end', amEnde);
	const zurueck = wurzel.querySelector('.z-carousel__direction-button--previous');
	const weiter = wurzel.querySelector('.z-carousel__direction-button--next');
	if (zurueck instanceof HTMLButtonElement) zurueck.disabled = amAnfang;
	if (weiter instanceof HTMLButtonElement) weiter.disabled = amEnde;
	// Galerie: Zähler „1/N“ nach der Folie, die gerade den meisten Platz einnimmt.
	const zaehler = wurzel.querySelector('.z-carousel__meter');
	if (zaehler && reihe.clientWidth) {
		const anzahl = reihe.children.length;
		const aktuell = Math.min(anzahl, Math.round(reihe.scrollLeft / reihe.clientWidth) + 1);
		// Wie in Figma (Slider / Carousel Controls): „1/16“ ohne Leerzeichen.
		const text = `${aktuell}/${anzahl}`;
		if (zaehler.textContent !== text) zaehler.textContent = text;
	}
}

/** @param {Element} wurzel @param {1 | -1} richtung */
export function step(wurzel, richtung) {
	const reihe = wurzel.querySelector(REIHE);
	const folie = reihe?.firstElementChild;
	if (!(reihe instanceof HTMLElement) || !(folie instanceof HTMLElement)) return;
	const abstand = parseFloat(getComputedStyle(reihe).columnGap) || 0;
	reihe.scrollBy({ left: richtung * (folie.offsetWidth + abstand) });
}

let verdrahtet = false;

export function initCarousel() {
	if (verdrahtet || typeof document === 'undefined') return;
	verdrahtet = true;
	const alle = () => document.querySelectorAll(WURZEL).forEach(updateEdges);
	document.addEventListener('click', (ereignis) => {
		const ziel = ereignis.target instanceof Element ? ereignis.target : null;
		const knopf = ziel?.closest('.z-carousel__direction-button');
		const wurzel = knopf?.closest(WURZEL);
		if (!knopf || !wurzel) return;
		step(wurzel, knopf.classList.contains('z-carousel__direction-button--previous') ? -1 : 1);
	});
	// scroll steigt nicht auf; im Einfangen kommt jedes Scrollen einer Reihe hier an.
	document.addEventListener(
		'scroll',
		(ereignis) => {
			const reihe = ereignis.target instanceof Element ? ereignis.target : null;
			const wurzel = reihe?.matches(REIHE) ? reihe.closest(WURZEL) : null;
			if (wurzel) updateEdges(wurzel);
		},
		true
	);
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', alle);
	else alle();
	addEventListener('resize', alle);
}

initCarousel();
