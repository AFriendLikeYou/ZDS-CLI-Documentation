import { BRAND } from '$lib/server/brand.js';
import { COMPONENTS, DOCS, VERSION } from '$lib/server/data.js';

// Nur, was die Menüs brauchen — das Manifest selbst bleibt auf dem Server.
export const load = () => ({
	version: VERSION,
	nav: {
		brand: BRAND.map(({ slug, title }) => ({ slug, title })),
		docs: DOCS.map(({ slug, title, category }) => ({ slug, title, category })),
		components: COMPONENTS.map(({ slug, name, category }) => ({ slug, name, category }))
	}
});
