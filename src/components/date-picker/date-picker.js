// @ts-check
/**
 * Verhalten der Jahrgangswahl: Dialog öffnen und schließen, durch die Blöcke blättern, ein Jahr
 * vormerken und mit „Jahrgang übernehmen“ bestätigen. Das Skript von zeit.de lag nicht vor; das
 * Verhalten folgt dem Markup (form method="dialog", Knöpfe mit value).
 *
 * Bestätigt jemand ein Jahr, schreibt das Skript es in den Auslöser und meldet es mit dem Ereignis
 * „z-date-picker-change“ (detail.year) an der Wurzel. Wohin es dann geht (auf zeit.de die Seite
 * des Jahrgangs), entscheidet die Seite.
 *
 * Ein Listener am Dokument (Event-Delegation) bedient auch nachgeladene Jahrgangswahlen.
 * SSR-sicher: Der Modulkörper fasst weder document noch window an.
 */

const ROOT = '.z-date-picker';
const ACTIVE = 'z-text-button--active';

/** @param {Element} root */
const parts = (root) => ({
	trigger: /** @type {HTMLButtonElement | null} */ (
		root.querySelector(':scope > .z-date-picker__selector')
	),
	dialog: /** @type {HTMLDialogElement | null} */ (root.querySelector('.z-date-picker__modal')),
	years: /** @type {HTMLElement | null} */ (root.querySelector('.z-date-picker__years')),
	back: root.querySelector('.z-date-picker__go[value="back"]'),
	ahead: root.querySelector('.z-date-picker__go[value="ahead"]')
});

/** Das gewählte Jahr hervorheben: Klasse und aria-pressed gemeinsam. */
function mark(/** @type {Element} */ root, /** @type {string} */ year) {
	for (const button of root.querySelectorAll('.z-date-picker__year[value]')) {
		const on = button.getAttribute('value') === year;
		button.classList.toggle(ACTIVE, on);
		// zeit.de: .date-picker__year--active macht das vorgemerkte Jahr fett.
		button.classList.toggle('z-date-picker__year--active', on);
		button.setAttribute('aria-pressed', String(on));
	}
}

/** Pfeile sperren, wenn es in diese Richtung nichts mehr gibt. */
function updateArrows(/** @type {Element} */ root) {
	const { years, back, ahead } = parts(root);
	if (!years) return;
	const max = years.scrollWidth - years.clientWidth;
	back?.toggleAttribute('disabled', years.scrollLeft <= 1);
	ahead?.toggleAttribute('disabled', years.scrollLeft >= max - 1);
}

/** Den Block mit dem gewählten Jahr zeigen, ohne Animation. */
function showActive(/** @type {Element} */ root) {
	const { years } = parts(root);
	const batch = root
		.querySelector(`.${ACTIVE}.z-date-picker__year`)
		?.closest('.z-date-picker__years-batch');
	if (years && batch instanceof HTMLElement)
		years.scrollTo({ left: batch.offsetLeft - years.offsetLeft, behavior: 'instant' });
	updateArrows(root);
}

function open(/** @type {Element} */ root) {
	const { trigger, dialog } = parts(root);
	if (!dialog) return;
	// Die Vorschau rendert den Dialog mit open (nicht modal); showModal() ginge dann nicht.
	if (dialog.open) dialog.close();
	root.setAttribute('data-year', trigger?.getAttribute('value') ?? '');
	dialog.showModal();
	trigger?.setAttribute('aria-expanded', 'true');
	showActive(root);
}

/** Nach dem Schließen: übernehmen oder das vorgemerkte Jahr verwerfen. */
function closed(/** @type {Element} */ root) {
	const { trigger, dialog } = parts(root);
	if (!trigger || !dialog) return;
	trigger.setAttribute('aria-expanded', 'false');
	const before = root.getAttribute('data-year') ?? '';
	const chosen =
		root.querySelector(`.${ACTIVE}.z-date-picker__year`)?.getAttribute('value') ?? before;
	if (dialog.returnValue === 'select' && chosen !== before) {
		for (const selector of root.querySelectorAll('.z-date-picker__selector')) {
			selector.setAttribute('value', chosen);
			const label = [...selector.childNodes].find((n) => n.nodeType === 3 && n.textContent?.trim());
			if (label) label.textContent = `Jahrgang ${chosen} `;
		}
		root.dispatchEvent(
			new CustomEvent('z-date-picker-change', { bubbles: true, detail: { year: chosen } })
		);
	} else mark(root, before);
	dialog.returnValue = '';
	trigger.focus();
}

let wired = false;

/** Idempotent: ein zweiter Listener öffnete und schlösse im selben Klick. */
export function initDatePicker() {
	if (wired || typeof document === 'undefined') return;
	wired = true;
	document.addEventListener('click', (event) => {
		const target = event.target;
		if (!(target instanceof Element)) return;
		const root = target.closest(ROOT);
		if (!root) return;
		// Klick auf den Hintergrund (das Ziel ist der Dialog selbst, nicht sein Inhalt) schließt, wie
		// auf zeit.de; das Jahr gilt dann als nicht übernommen.
		if (target.matches('.z-date-picker__modal:modal'))
			return /** @type {HTMLDialogElement} */ (target).close();
		const button = target.closest('button');
		if (!button) return;
		const { trigger, dialog, years } = parts(root);
		if (button === trigger) open(root);
		else if (button.matches('.z-date-picker__header .z-date-picker__selector')) dialog?.close();
		else if (button.matches('.z-date-picker__year[value]')) mark(root, button.value);
		else if (button.matches('.z-date-picker__go') && years) {
			const direction = button.value === 'back' ? -1 : 1;
			const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
			years.scrollBy({
				left: direction * years.clientWidth,
				behavior: reduce ? 'instant' : 'smooth'
			});
		}
	});
	// close und scroll steigen nicht auf; in der Einfangphase hört das Dokument sie trotzdem.
	document.addEventListener(
		'close',
		(event) => {
			const dialog = event.target;
			if (dialog instanceof Element && dialog.matches('.z-date-picker__modal'))
				closed(/** @type {Element} */ (dialog.closest(ROOT)));
		},
		true
	);
	document.addEventListener(
		'scroll',
		(event) => {
			const years = event.target;
			if (years instanceof Element && years.matches('.z-date-picker__years'))
				updateArrows(/** @type {Element} */ (years.closest(ROOT)));
		},
		true
	);
}

initDatePicker();

// Schon geöffnet gerendert (Vorschau, Doku): den Block mit dem gewählten Jahr zeigen.
if (typeof document !== 'undefined') {
	const ready = () => {
		for (const dialog of document.querySelectorAll('.z-date-picker__modal[open]')) {
			const root = dialog.closest(ROOT);
			if (root) showActive(root);
		}
	};
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
	else ready();
}
