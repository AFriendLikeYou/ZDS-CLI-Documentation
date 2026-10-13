import { error } from '@sveltejs/kit';
import { COMPONENTS, findComponent } from '$lib/server/data.js';
import { renderGuidance } from '$lib/server/markdown.js';

// EINE Route für alle Komponenten: Eine neue Komponente im Paket bekommt ihre
// Seite, ohne dass hier eine Datei entsteht.
export const entries = () => COMPONENTS.map((c) => ({ slug: c.slug }));

export function load({ params }) {
	const component = findComponent(params.slug);
	if (!component) error(404, `Keine Komponente „${params.slug}“.`);
	// Rohes CSS, Markdown-Doku und Redaktionstext braucht der Browser nicht.
	const { css, doc, guidance, ...rest } = component;
	return { component: rest, guidanceHtml: renderGuidance(guidance) };
}
