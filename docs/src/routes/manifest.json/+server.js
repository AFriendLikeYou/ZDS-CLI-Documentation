import { json } from '@sveltejs/kit';
import { manifest } from '$lib/data.js';

export const prerender = true;

export function GET() {
	return json(manifest);
}
