// @ts-check
/**
 * Ranking Accordion: immer nur ein Abschnitt offen, wie das Akkordeon-Skript von zeit.de im
 * Wrapper (.js-accordion). Auf- und Zuklappen selbst macht accordion.js; dieses Skript schließt
 * danach die anderen Abschnitte und holt den Bereich ins Bild, wenn er oben herausragt.
 * SSR-sicher: Der Modulkörper fasst document nur an, wenn es eines gibt.
 */

const BEREICH = '.z-ranking-accordion';
const ABSCHNITT = '.z-ranking-accordion__section';

/**
 * Alle anderen Abschnitte im Bereich schließen, wenn `offen` offen ist.
 * @param {Element} offen
 */
export function closeOthers(offen) {
	const bereich = offen.closest(BEREICH);
	if (!bereich || !offen.classList.contains('is-active')) return;
	for (const abschnitt of bereich.querySelectorAll(ABSCHNITT)) {
		if (abschnitt === offen || !abschnitt.classList.contains('is-active')) continue;
		abschnitt.classList.remove('is-active');
		abschnitt.querySelector('.z-accordion__button')?.setAttribute('aria-expanded', 'false');
	}
	if (bereich.getBoundingClientRect().top < 0) bereich.scrollIntoView();
}

let verdrahtet = false;

export function initRankingAccordion() {
	if (verdrahtet || typeof document === 'undefined') return;
	verdrahtet = true;
	document.addEventListener('click', (ereignis) => {
		const ziel = ereignis.target;
		if (!(ziel instanceof Element)) return;
		const abschnitt = ziel.closest('.z-accordion__button')?.closest(ABSCHNITT);
		// Erst nach accordion.js, dessen Listener ebenfalls am Dokument hängt; eine Mikroaufgabe liefe bei
		// echten Klicks schon zwischen den Listenern.
		if (abschnitt) setTimeout(() => closeOthers(abschnitt), 0);
	});
}

initRankingAccordion();
