import motion from '@zeitonline/zds/dist/motion.json';

/** Selektor auf die letzte Klasse kürzen: Kontext wie `.js` oder Kind-Elemente wie `circle` zählen hier nicht. */
const shortSelector = (/** @type {string} */ s) => {
	const first = s.split(',')[0].trim();
	return first.match(/\.[\w-]+/g)?.at(-1) ?? first;
};

export const load = () => ({
	...motion,
	// Je Komponente und Wert nur eine Zeile — mehrere Eigenschaften mit gleicher Bewegung zusammengefasst.
	components: Object.values(
		Object.groupBy(
			motion.components,
			(c) => `${c.component}|${shortSelector(c.selector)}|${c.duration}|${c.easing}`
		)
	).map((list) => ({ ...list[0], selector: shortSelector(list[0].selector) }))
});
