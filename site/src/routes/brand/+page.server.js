import { BRAND } from '$lib/server/brand.js';

export const load = () => ({ pages: BRAND.map(({ body, ...meta }) => meta) });
