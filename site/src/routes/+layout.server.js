import { BRAND } from '$lib/server/brand.js';
import { COMPONENTS, DOCS, VERSION } from '$lib/server/data.js';

const A11Y = 'Accessibility';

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
	// Komponenten als eine Liste, alphabetisch.
	components: COMPONENTS.map(({ slug, name }) => ({ slug, name })).sort((a, b) =>
		a.name.localeCompare(b.name, 'de')
	)
};

export const load = () => ({ version: VERSION, nav });
