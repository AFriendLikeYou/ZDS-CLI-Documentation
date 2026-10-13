// @ts-check
/**
 * Bewegung aus CSS lesen: Welche Dauern und Kurven (Easings) stehen in transition-
 * und animation-Angaben? Pur (ohne Netz) — die Eingabe ist CSS-Text. Grundlage für
 * die Seite „Bewegung“ und den Vorschlag für Bewegungs-Tokens.
 */
import postcss from 'postcss';

const PROPS = /^(transition|animation)(-duration|-timing-function)?$/;
const EASING =
	/(cubic-bezier\([^)]*\)|ease-in-out|ease-in|ease-out|ease|linear|steps\([^)]*\)|step-start|step-end)/;
const TIME = /(?<![\w.-])(\d*\.?\d+)(ms|s)\b/;

/** '.2s' → 200, '150ms' → 150 */
const toMs = (/** @type {string} */ n, /** @type {string} */ unit) =>
	Math.round(unit === 's' ? parseFloat(n) * 1000 : parseFloat(n));
/** Kurven vergleichbar schreiben: ohne Leerzeichen, Zahlen mit führender Null (.22 → 0.22). */
const normEasing = (/** @type {string} */ e) =>
	e.replace(/\s+/g, '').replace(/(^|[(,])\./g, '$10.');

/**
 * Jede Teilangabe einer transition/animation als eigener Eintrag. Die erste Zeit
 * ist die Dauer, eine zweite wäre die Verzögerung. var(--x) wird aufgelöst, wenn
 * dieselbe Datei --x setzt (sonst gilt der Ersatzwert in var(); ohne ihn bleibt null).
 * @param {string} css
 */
export function motionDeclarations(css) {
	/** @type {{ selector: string, property: string, duration: number|null, easing: string|null, value: string }[]} */
	const out = [];
	const root = postcss.parse(css);
	/** @type {Map<string, string>} */
	const custom = new Map();
	root.walkDecls(/^--/, (decl) => {
		if (!custom.has(decl.prop)) custom.set(decl.prop, decl.value.trim());
	});
	const resolve = (/** @type {string} */ value) =>
		value.replace(
			/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*))?\)/g,
			(match, name, fallback) => custom.get(name) ?? fallback ?? match
		);
	root.walkDecls((decl) => {
		if (!PROPS.test(decl.prop)) return;
		const rule = /** @type {import('postcss').Rule} */ (decl.parent);
		const selector = rule?.selector ?? '';
		for (const part of resolve(decl.value).split(/,(?![^(]*\))/)) {
			const time = decl.prop.endsWith('timing-function') ? null : part.match(TIME);
			const easing = decl.prop.endsWith('duration') ? null : part.match(EASING);
			out.push({
				selector,
				property: decl.prop,
				duration: time ? toMs(time[1], time[2]) : null,
				easing: easing ? normEasing(easing[1]) : null,
				value: part.trim()
			});
		}
	});
	return out;
}

/**
 * Häufigkeit von Dauern und Kurven über viele Stylesheets. Identische Dateien
 * (zeit.de liefert base.css in mehreren Kopien aus) zählen einmal.
 * @param {Record<string, string>} files
 */
export function motionStats(files) {
	/** @type {Map<number, number>} */
	const durations = new Map();
	/** @type {Map<string, number>} */
	const easings = new Map();
	let declarations = 0;
	for (const css of new Set(Object.values(files)))
		for (const d of motionDeclarations(css)) {
			declarations++;
			if (d.duration !== null) durations.set(d.duration, (durations.get(d.duration) ?? 0) + 1);
			if (d.easing) easings.set(d.easing, (easings.get(d.easing) ?? 0) + 1);
		}
	const byCount = (/** @type {[any, number]} */ a, /** @type {[any, number]} */ b) =>
		b[1] - a[1] || (a[0] > b[0] ? 1 : -1);
	return {
		declarations,
		durations: [...durations].sort(byCount).map(([ms, count]) => ({ ms, count })),
		easings: [...easings].sort(byCount).map(([value, count]) => ({ value, count }))
	};
}
