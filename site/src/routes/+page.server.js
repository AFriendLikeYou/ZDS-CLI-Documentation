import { BRAND } from '$lib/server/brand.js';
import { COMPONENTS, DOCS, manifest } from '$lib/server/data.js';

export const load = () => ({
	counts: {
		brand: BRAND.length,
		a11y: DOCS.filter((d) => d.category === 'Accessibility').length,
		components: COMPONENTS.length
	},
	// Der Auftrag kommt aus dem Paket — er nennt nur Befehle, die diese Fassung wirklich hat.
	prompt: manifest.setupPrompt
});
