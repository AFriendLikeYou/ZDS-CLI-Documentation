import { DOCS } from '$lib/server/data.js';
import { tiles } from '$lib/server/tiles.js';

// Übersicht des Bereichs: alle Leitfäden der Kategorie Accessibility, Reihenfolge wie im Paket.
export const load = () => ({
	tiles: tiles(['a11y', 'AA', 'Aa', '§']),
	docs: DOCS.filter((d) => d.category === 'Accessibility').map(({ slug, title, summary }) => ({
		slug,
		title,
		summary
	}))
});
