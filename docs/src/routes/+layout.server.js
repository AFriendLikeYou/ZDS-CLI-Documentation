import { BRAND } from '$lib/server/brand.js';

// Navigation des Brandhubs — die Seiten gehören der Website, nicht dem Paket.
export const load = () => ({ brandNav: BRAND.map(({ slug, title }) => ({ slug, title })) });
