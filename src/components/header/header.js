// @ts-check
/**
 * Verhalten des Seitenkopfs: Menü und Nutzermenü öffnen und schließen, dazu der klebende Kopf.
 * Folgt dem Skript von zeit.de (site.js, Navigation; 3948.js, klebender Kopf), ohne Tracking und
 * ohne Nachladen. Ohne Skript öffnet das CSS das Menü über das Sprungziel (:target), sofern
 * aria-hidden im Markup fehlt.
 *
 * Listener am Dokument (Event-Delegation); SSR-sicher, der Modulkörper fasst document nicht an.
 */

const BUTTON = '.z-header__button[aria-controls]';

/** Ein Menü öffnen oder schließen: aria-expanded am Knopf und aria-hidden am Menü gemeinsam. */
function setOpen(/** @type {Element} */ button, /** @type {boolean} */ open) {
	const menu = document.getElementById(button.getAttribute('aria-controls') ?? '');
	if (!menu) return;
	button.setAttribute('aria-expanded', String(open));
	// Menühöhe auf dem Handy: Fenster minus Kopf (CSS --nav-height, auf zeit.de vom Skript gesetzt).
	const bar = button.closest('.z-header');
	if (open && bar instanceof HTMLElement)
		bar.style.setProperty('--nav-height', `${Math.round(bar.getBoundingClientRect().bottom)}px`);
	menu.setAttribute('aria-hidden', String(!open));
	if (open) menu.scrollTop = 0;
	// Der durchsichtige Kopf wird auf dem Handy weiß, solange ein Menü offen ist (CSS: [data-open]).
	const header = button.closest('.z-header');
	if (header)
		header.setAttribute(
			'data-open',
			String(Boolean(header.querySelector('.z-header__button[aria-expanded="true"]')))
		);
	// Wie zeit.de: Die Seite dahinter scrollt nicht mit, solange ein Menü offen ist.
	document.documentElement.classList.toggle(
		'no-scroll',
		Boolean(document.querySelector(`${BUTTON}[aria-expanded="true"]`))
	);
}

/** Alle offenen Menüs eines Kopfes schließen, außer dem genannten Knopf. */
function closeAll(/** @type {ParentNode} */ scope, /** @type {Element | null} */ except = null) {
	for (const button of scope.querySelectorAll(`${BUTTON}[aria-expanded="true"]`))
		if (button !== except) setOpen(button, false);
}

/** Knopf zu einem Menü. */
const buttonFor = (/** @type {Element} */ menu) =>
	menu.id ? document.querySelector(`${BUTTON}[aria-controls="${CSS.escape(menu.id)}"]`) : null;

/** Seite mit #<Menü-id> geladen: Menü öffnen, Knopf fokussieren, Raute aus der Adresse nehmen. */
function openFromHash() {
	const id = decodeURIComponent(location.hash.slice(1));
	const menu = id && document.getElementById(id);
	const button = menu && buttonFor(menu);
	if (!(button instanceof HTMLElement)) return;
	button.focus();
	setOpen(button, true);
	history.replaceState(history.state, '', `${location.pathname}${location.search}`);
}

/**
 * Klebender Kopf wie 3948.js auf zeit.de: unterhalb des Kopfs data-sticky="true"; danach blendet
 * Hochscrollen ihn ein (data-go="in"), Runterscrollen aus (data-go="out"). Schwellen von dort:
 * Schritte unter 2 px zählen nicht, 5 px in eine Richtung schalten, Kopfhöhe + 10 px Abstand.
 */
function initSticky() {
	const header = document.querySelector('.z-header.z-header--sticky');
	if (!(header instanceof HTMLElement)) return;
	const height = header.getBoundingClientRect().height;
	const topics = header.querySelector('.z-header__liveblogs-topics');
	header.style.setProperty(
		'--nav-topic-height',
		`${topics ? topics.getBoundingClientRect().height : 0}px`
	);
	// zeit.de nimmt den Versatz von .page__content (Werbung darüber); hier die Lage des Kopfs selbst.
	const offset = header.getBoundingClientRect().top + window.scrollY;
	const visibleAt = height + 10 + offset;
	header.dataset.sticky = 'false';
	document.documentElement.style.scrollPaddingTop = `${height}px`;
	let previous = window.scrollY;
	let length = 0;
	const move = (/** @type {'in' | 'out'} */ go) => {
		if (header.dataset.sticky === 'false') delete header.dataset.go;
		else header.dataset.go = go;
	};
	const onScroll = () => {
		const y = window.scrollY;
		const sticky = header.dataset.sticky !== 'false';
		const below = y > visibleAt;
		if (!sticky && below) {
			header.dataset.sticky = 'true';
			length = 0;
			previous = y;
			return;
		}
		if (sticky && !below) header.dataset.sticky = 'false';
		const delta = y - previous;
		if (Math.abs(delta) > 2) {
			if (delta > 0 === length < 0) length = 0;
			length += delta;
			if (delta < 0 && length <= -5) move('in');
			else if (delta > 0 && length >= 5) move('out');
		}
		previous = y;
	};
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let timer;
	document.addEventListener('scroll', () => {
		clearTimeout(timer);
		timer = setTimeout(onScroll, 32);
	});
	// Paket, Abweichung von zeit.de: Bekommt ein Element im ausgeblendeten Kopf den Fokus (Tab),
	// blendet der Kopf sich ein; ein versteckter fokussierter Kopf wäre nicht bedienbar (WCAG 2.4.11).
	header.addEventListener('focusin', () => {
		if (header.dataset.sticky === 'true' && header.dataset.go !== 'in') header.dataset.go = 'in';
	});
}

let wired = false;

export function initHeader() {
	if (wired || typeof document === 'undefined') return;
	wired = true;
	document.addEventListener('click', (event) => {
		const target = event.target;
		if (!(target instanceof Element)) return;
		const button = target.closest(BUTTON);
		if (button) {
			event.preventDefault();
			const header = button.closest('.z-header') ?? document;
			const open = button.getAttribute('aria-expanded') !== 'true';
			closeAll(header, button);
			setOpen(button, open);
			return;
		}
		// Klick außerhalb eines offenen Menüs schließt es.
		if (!target.closest('.z-header__content')) closeAll(document);
	});
	document.addEventListener('keydown', (event) => {
		const target = event.target;
		// zeit.de: Enter und Leertaste auf Links im Kopf (Knopf und Menü) lösen click aus. Der
		// Menü-Knopf ist ein <a role="button">: ohne das scrollte die Leertaste die Seite.
		if (
			(event.key === ' ' || event.key === 'Enter') &&
			!(event.altKey || event.shiftKey || event.ctrlKey || event.metaKey) &&
			target instanceof HTMLAnchorElement &&
			target.closest('.z-header__button, .z-header__content')
		) {
			event.preventDefault();
			target.click();
			return;
		}
		if (event.key !== 'Escape') return;
		const open = document.querySelector(`${BUTTON}[aria-expanded="true"]`);
		if (!open) return;
		closeAll(document);
		if (open instanceof HTMLElement) open.focus();
	});
	// Fokus verlässt das offene Menü (Tab): Menü schließt, wie auf zeit.de. Geht der Fokus an den
	// eigenen Knopf (Klick darauf), entscheidet dessen click; ohne neues Ziel (Fenster verlassen,
	// Klick ins Leere) bleibt es offen, den Klick daneben fängt der click-Listener.
	document.addEventListener('focusout', (event) => {
		const menu = event.target instanceof Element && event.target.closest('.z-header__content');
		const next = event.relatedTarget;
		if (!menu || menu.getAttribute('aria-hidden') !== 'false' || !(next instanceof Node)) return;
		const button = buttonFor(menu);
		if (button && !menu.contains(next) && next !== button) setOpen(button, false);
	});
	const ready = () => {
		openFromHash();
		initSticky();
	};
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
	else ready();
}

initHeader();
