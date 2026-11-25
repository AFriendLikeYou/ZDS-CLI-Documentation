import { BRAND } from '$lib/server/brand.js';
import { tiles } from '$lib/server/tiles.js';

export const load = () => ({
	tiles: tiles(['Aa', 'farbe:--z-ds-color-accent-100', 'download']),
	pages: BRAND.map(({ slug, title, summary }) => ({ slug, title, summary }))
});
