import { error } from '@sveltejs/kit';
import { COMPONENTS, TEMPLATES } from '$lib/server/data.js';

// EINE Route für alle Vorlagen: Eine neue Vorlage im Paket bekommt ihre Seite ohne neue Datei.
export const entries = () => TEMPLATES.map((t) => ({ name: t.name }));

export function load({ params }) {
	const template = TEMPLATES.find((t) => t.name === params.name);
	if (!template) error(404, `Keine Vorlage „${params.name}“.`);
	const name = (/** @type {string} */ slug) =>
		COMPONENTS.find((c) => c.slug === slug)?.name ?? slug;
	// Seiten, die diesen Block enthalten: Das Markup des Blocks steht (eingerückt) in der Seite.
	const flat = (/** @type {string} */ html) => html.replace(/\s+/g, ' ');
	const usedIn =
		template.kind === 'page'
			? []
			: TEMPLATES.filter(
					(t) => t.kind === 'page' && flat(t.html).includes(flat(template.html))
				).map(({ name, title }) => ({ name, title }));
	return {
		template,
		components: template.uses.map((slug) => ({ slug, name: name(slug) })),
		usedIn
	};
}
