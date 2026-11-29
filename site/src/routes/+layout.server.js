import { BRAND } from '$lib/server/brand.js';
import { DOCS, LISTED, TEMPLATES, VERSION } from '$lib/server/data.js';

const A11Y = 'Accessibility';
/**
 * Reihenfolge der Komponenten-Gruppen: Layout zuerst (ordnet an, zeigt selbst nichts), dann vom
 * Seitenrahmen nach innen. Gruppen, die hier fehlen, kommen alphabetisch dahinter.
 */
const GROUP_ORDER = [
	'Layout',
	'Navigation',
	'Inhalt',
	'Aktionen',
	'Formular',
	'Rückmeldung',
	'Medien'
];
const rank = (/** @type {string} */ g) => {
	const i = GROUP_ORDER.indexOf(g);
	return i === -1 ? GROUP_ORDER.length : i;
};

// Nur, was die Menüs brauchen; das Manifest selbst bleibt auf dem Server.
const nav = {
	brand: BRAND.map(({ slug, title }) => ({ slug, title })),
	// Accessibility ist ein eigener Bereich mit eigener Leiste.
	a11y: DOCS.filter((d) => d.category === A11Y).map(({ slug, title }) => ({ slug, title })),
	// Leitfäden des Design-Systems nach Bereich, Reihenfolge wie im Paket.
	docGroups: Object.entries(
		Object.groupBy(
			DOCS.filter((d) => d.category !== A11Y),
			(d) => d.category
		)
	).map(([title, items = []]) => ({
		title,
		items: items.map(({ slug, title }) => ({ slug, title }))
	})),
	// Komponenten nach Zweck gruppiert (Kategorie aus dem Paket), in der Gruppe alphabetisch.
	componentGroups: Object.entries(Object.groupBy(LISTED, (c) => c.category))
		.sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b, 'de'))
		.map(([title, items = []]) => ({
			title,
			items: items
				.map(({ slug, name }) => ({ slug, name }))
				.sort((a, b) => a.name.localeCompare(b.name, 'de'))
		})),
	// Vorlagen wie bei Astryx: ganze Seiten und Blocks (Kombinationen weniger Komponenten).
	templates: {
		pages: TEMPLATES.filter((t) => t.kind === 'page').map(({ name, title }) => ({ name, title })),
		blocks: TEMPLATES.filter((t) => t.kind !== 'page').map(({ name, title }) => ({ name, title }))
	}
};

export const load = () => ({ version: VERSION, nav });
