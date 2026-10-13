import { BRAND } from '$lib/server/brand.js';
import { COMPONENTS, DOCS } from '$lib/server/data.js';

export const load = () => ({
	counts: { brand: BRAND.length, docs: DOCS.length, components: COMPONENTS.length }
});
