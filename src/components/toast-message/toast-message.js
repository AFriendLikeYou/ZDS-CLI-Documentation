// @ts-check
/**
 * Verhalten der Toast Message: zeigen, ansagen, schließen. Das Markup kommt aus der
 * Definition (`npx zds render toast-message`); dieses Skript erzeugt keins — bis auf
 * die eine Live-Region, falls die Seite noch keine hat.
 *
 * Popover im Top-Layer werden von Screenreadern nicht verlässlich vorgelesen. Darum
 * sagt das Skript die Nachricht zusätzlich über .z-notification-live-region an.
 * Wie auf zeit.de (2080.js): Fehler (z-notification--error) über eine eigene Region mit
 * role="alert" und aria-live="assertive"; je Position höchstens drei Meldungen, die älteste geht,
 * die übrigen rücken um ihre Höhe + 8 px vom Rand weg.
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

const DRINGEND = `${LIVE_REGION}--assertive`;
/** Höchstens so viele Meldungen je Position (zeit.de). */
const STAPEL_MAX = 3;

/** @param {string} text @param {boolean} [dringend]  Fehler: role="alert", assertive */
function ansagen(text, dringend = false) {
	let region = document.querySelector(
		dringend ? `.${DRINGEND}` : `.${LIVE_REGION}:not(.${DRINGEND})`
	);
	if (!region) {
		region = document.createElement('div');
		region.className = dringend ? `${LIVE_REGION} ${DRINGEND}` : LIVE_REGION;
		region.setAttribute('aria-live', dringend ? 'assertive' : 'polite');
		if (dringend) {
			region.setAttribute('role', 'alert');
			region.setAttribute('aria-atomic', 'true');
		}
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
/** Restzeit und Startpunkt je Meldung, damit der Countdown pausieren kann (WCAG 2.2.1). */
/** @type {WeakMap<Element, { rest: number, seit: number }>} */
const uhr = new WeakMap();
/** Gezeigte Meldungen in der Reihenfolge des Zeigens. */
/** @type {HTMLElement[]} */
const stapel = [];
const position = (/** @type {Element} */ el) =>
	['top-right', 'top', 'bottom'].find((p) => el.classList.contains(`z-notification--${p}`)) ??
	'bottom';

/** Ältere Meldungen derselben Position vom Rand wegrücken; die neueste bleibt am Rand. */
function stapeln(/** @type {string} */ pos) {
	let abstand = 0;
	for (const el of stapel.filter((e) => position(e) === pos).reverse()) {
		const richtung = pos === 'bottom' ? -1 : 1;
		el.style.translate = abstand ? `0 ${richtung * abstand}px` : '';
		abstand += el.getBoundingClientRect().height + 8;
	}
}

/** Wo der Fokus vor der Meldung war; dorthin geht er beim Schließen zurück. */
/** @type {WeakMap<Element, Element | null>} */
const vorher = new WeakMap();

function starte(/** @type {HTMLElement} */ el, /** @type {number} */ ms) {
	clearTimeout(timer.get(el));
	uhr.set(el, { rest: ms, seit: Date.now() });
	timer.set(
		el,
		setTimeout(() => closeToastMessage(el), ms)
	);
}

function pausiere(/** @type {HTMLElement} */ el) {
	const stand = uhr.get(el);
	if (!stand || el.classList.contains('z-notification--paused')) return;
	clearTimeout(timer.get(el));
	stand.rest = Math.max(0, stand.rest - (Date.now() - stand.seit));
	el.classList.add('z-notification--paused');
}

function weiter(/** @type {HTMLElement} */ el) {
	const stand = uhr.get(el);
	if (!stand || !el.classList.contains('z-notification--paused')) return;
	if (el.matches(':hover') || el.contains(document.activeElement)) return;
	el.classList.remove('z-notification--paused');
	starte(el, stand.rest);
}

/** @param {Element} el */
const isOpen = (el) => {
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
export function closeToastMessage(el) {
	clearTimeout(timer.get(el));
	if (!isOpen(el)) return;
	const fokusDrin = el.contains(document.activeElement);
	el.hidePopover();
	el.remove();
	const index = stapel.indexOf(el);
	if (index >= 0) stapel.splice(index, 1);
	stapeln(position(el));
	const zurueck = vorher.get(el);
	if (fokusDrin && zurueck instanceof HTMLElement && zurueck.isConnected) zurueck.focus();
}

/**
 * Meldung zeigen: ins Dokument setzen, als Popover öffnen, ansagen und — mit
 * Countdown-Knopf — nach Ablauf wieder schließen.
 * @param {HTMLElement} el  Markup aus `zds render toast-message`
 * @param {{ duration?: number }} [optionen]  Dauer in ms; sonst aus --z-notification-duration
 */
export function showToastMessage(el, { duration } = {}) {
	const aktiv = document.activeElement;
	if (aktiv && !el.contains(aktiv)) vorher.set(el, aktiv);
	if (!el.isConnected) document.body.append(el);
	if (typeof el.showPopover === 'function' && !isOpen(el)) el.showPopover();
	// Von anderer Seite geschlossene Meldungen zählen nicht mehr mit.
	for (const alt of stapel.filter((e) => !isOpen(e))) stapel.splice(stapel.indexOf(alt), 1);
	if (!stapel.includes(el)) stapel.push(el);
	const pos = position(el);
	const gleiche = stapel.filter((e) => position(e) === pos);
	if (gleiche.length > STAPEL_MAX) closeToastMessage(gleiche[0]);
	stapeln(pos);
	ansagen(
		el.querySelector(NACHRICHT)?.textContent?.trim() ?? '',
		el.classList.contains('z-notification--error')
	);
	if (!el.querySelector(COUNTDOWN)) return;
	const ms =
		duration ??
		alsMillisekunden(getComputedStyle(el).getPropertyValue('--z-notification-duration')) ??
		STANDARD_DAUER_MS;
	starte(el, ms);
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
		if (wurzel instanceof HTMLElement) closeToastMessage(wurzel);
	});
	// Zeigen oder Fokus halten den Countdown an; danach läuft die Restzeit weiter.
	const wurzelVon = (/** @type {EventTarget | null} */ z) =>
		z instanceof Element ? /** @type {HTMLElement | null} */ (z.closest(WURZEL)) : null;
	for (const typ of ['pointerover', 'focusin'])
		document.addEventListener(typ, (e) => {
			const w = wurzelVon(e.target);
			if (w) pausiere(w);
		});
	for (const typ of ['pointerout', 'focusout'])
		document.addEventListener(typ, (e) => {
			const w = wurzelVon(e.target);
			if (w) setTimeout(() => weiter(w), 0);
		});
}

initToastMessage();
