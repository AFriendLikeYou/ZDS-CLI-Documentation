// @ts-check
/**
 * Verhalten der Toast Message: zeigen, ansagen, schließen. Das Markup kommt aus der
 * Definition (`npx zds render toast-message`); dieses Skript erzeugt keins — bis auf
 * die eine Live-Region, falls die Seite noch keine hat.
 *
 * Popover im Top-Layer werden von Screenreadern nicht verlässlich vorgelesen. Darum
 * sagt das Skript die Nachricht zusätzlich über .z-notification-live-region an.
 * SSR-sicher: Der Modulkörper fasst weder document noch window an.
 */

const WURZEL = '.z-notification';
const NACHRICHT = '.z-notification__message';
const SCHLIESSEN = '.z-notification__close-btn';
const COUNTDOWN = '.z-notification__close-btn--timer';
const LIVE_REGION = 'z-notification-live-region';
/** Wie im CSS: --z-notification-duration fällt dort auf 4s zurück. */
const STANDARD_DAUER_MS = 4000;

/** '4s' → 4000, '2500ms' → 2500, sonst null */
function alsMillisekunden(/** @type {string} */ wert) {
	const zahl = parseFloat(wert);
	if (Number.isNaN(zahl)) return null;
	return wert.trim().endsWith('ms') ? zahl : zahl * 1000;
}

/** @param {string} text */
function ansagen(text) {
	let region = document.querySelector(`.${LIVE_REGION}`);
	if (!region) {
		region = document.createElement('div');
		region.className = LIVE_REGION;
		region.setAttribute('aria-live', 'polite');
		document.body.append(region);
	}
	// Erst leeren, dann im nächsten Frame setzen: So wird auch dieselbe Nachricht
	// ein zweites Mal angesagt.
	region.textContent = '';
	const ziel = region;
	requestAnimationFrame(() => (ziel.textContent = text));
}

/** @type {WeakMap<Element, ReturnType<typeof setTimeout>>} */
const timer = new WeakMap();

/** @param {Element} el */
const istOffen = (el) => {
	try {
		return el.matches(':popover-open');
	} catch {
		return false; // Browser ohne Popover-Unterstützung
	}
};

/**
 * Meldung schließen. Wirkt nur auf gezeigte Meldungen — eine statische Vorschau
 * (etwa in der Doku) bleibt stehen.
 * @param {HTMLElement} el
 */
export function schliesseToastMessage(el) {
	clearTimeout(timer.get(el));
	if (!istOffen(el)) return;
	el.hidePopover();
	el.remove();
}

/**
 * Meldung zeigen: ins Dokument setzen, als Popover öffnen, ansagen und — mit
 * Countdown-Knopf — nach Ablauf wieder schließen.
 * @param {HTMLElement} el  Markup aus `zds render toast-message`
 * @param {{ dauer?: number }} [optionen]  Dauer in ms; sonst aus --z-notification-duration
 */
export function zeigeToastMessage(el, { dauer } = {}) {
	if (!el.isConnected) document.body.append(el);
	if (typeof el.showPopover === 'function' && !istOffen(el)) el.showPopover();
	ansagen(el.querySelector(NACHRICHT)?.textContent?.trim() ?? '');
	if (!el.querySelector(COUNTDOWN)) return;
	const ms =
		dauer ??
		alsMillisekunden(getComputedStyle(el).getPropertyValue('--z-notification-duration')) ??
		STANDARD_DAUER_MS;
	clearTimeout(timer.get(el));
	timer.set(
		el,
		setTimeout(() => schliesseToastMessage(el), ms)
	);
}

let verdrahtet = false;

/** Idempotent: ein Listener am Dokument bedient auch später eingefügte Meldungen. */
export function initToastMessage() {
	if (verdrahtet || typeof document === 'undefined') return;
	verdrahtet = true;
	document.addEventListener('click', (ereignis) => {
		const ziel = ereignis.target;
		if (!(ziel instanceof Element)) return;
		const wurzel = ziel.closest(SCHLIESSEN)?.closest(WURZEL);
		if (wurzel instanceof HTMLElement) schliesseToastMessage(wurzel);
	});
}

initToastMessage();
