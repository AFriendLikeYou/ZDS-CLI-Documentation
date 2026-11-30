import { LAYOUT, LISTED } from '$lib/server/data.js';

// Werte und Quellen aus dem Paket (src/foundations/layout.js, manifest.layout); hier nichts erfinden.
export const load = () => ({
	layout: LAYOUT,
	components: LISTED.filter((c) => c.level === 'layout')
		.map(({ slug, name, summary }) => ({ slug, name, summary }))
		.sort((a, b) => a.name.localeCompare(b.name, 'de'))
});
