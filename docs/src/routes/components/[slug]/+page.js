import { error } from '@sveltejs/kit';
import { COMPONENTS, findComponent } from '$lib/data.js';

// EINE Route für alle Komponenten: Eine neue Komponente im Paket bekommt ihre
// Seite, ohne dass hier eine Datei entsteht.
export const entries = () => COMPONENTS.map((c) => ({ slug: c.slug }));

export function load({ params }) {
	const component = findComponent(params.slug);
	if (!component) error(404, `Keine Komponente „${params.slug}“.`);
	return { component };
}
