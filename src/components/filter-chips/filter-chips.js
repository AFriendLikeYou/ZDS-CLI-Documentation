// @ts-check
/**
 * Verhalten der Filter Chips: Beim Wählen eines Radios wandert --active mit, damit Aussehen und
 * Auswahl übereinstimmen. Ausblenden am Ende (--fadeout) nur, solange die Reihe scrollen kann.
 * Das Skript der Merkliste lag nicht vor; das Verhalten folgt dem Markup.
 * SSR-sicher: Der Modulkörper fasst document nur im Aufruf an.
 */

const ROOT = '.z-filter-chips';
const ACTIVE = 'z-filter-chips__chip--active';

function sync(/** @type {Element} */ root) {
	for (const chip of root.querySelectorAll('.z-filter-chips__chip'))
		chip.classList.toggle(ACTIVE, Boolean(chip.querySelector('input:checked')));
}

function fade(/** @type {Element} */ root) {
	const end = root.scrollLeft + root.clientWidth >= root.scrollWidth - 1;
	root.classList.toggle('z-filter-chips--fadeout', !end);
}

let wired = false;

export function initFilterChips() {
	if (wired || typeof document === 'undefined') return;
	wired = true;
	document.addEventListener('change', (event) => {
		const target = event.target;
		if (target instanceof Element && target.matches('.z-filter-chips__input')) {
			const root = target.closest(ROOT);
			if (root) sync(root);
		}
	});
	document.addEventListener(
		'scroll',
		(event) => {
			const target = event.target;
			if (target instanceof Element && target.matches(ROOT)) fade(target);
		},
		true
	);
	const ready = () => document.querySelectorAll(ROOT).forEach((root) => fade(root));
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
	else ready();
}

initFilterChips();
