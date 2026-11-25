import { error } from '@sveltejs/kit';
import { COMPONENTS, findComponent } from '$lib/server/data.js';

export const prerender = true;
export const entries = () => COMPONENTS.map((c) => ({ slug: c.slug }));

/** Jede Seite auch als Markdown — dieselbe Fassung, die `zds component` ausgibt. */
export function GET({ params }) {
	const component = findComponent(params.slug);
	if (!component) error(404, `Keine Komponente „${params.slug}“.`);
	return new Response(component.doc, {
		headers: { 'content-type': 'text/markdown; charset=utf-8' }
	});
}
