import { json } from '@sveltejs/kit';
// Die schlanke Fassung: Agenten lesen jedes Byte. Die volle Datei nutzt nur die Website selbst.
import slim from '@zeitonline/zds/dist/manifest.slim.json';

export const prerender = true;

export function GET() {
	return json(slim);
}
