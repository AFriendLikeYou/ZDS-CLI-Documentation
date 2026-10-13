import { error } from '@sveltejs/kit';
import iconData from '@zeitonline/zds/dist/icons.json';

// Jedes Icon als eigene Datei — für Kacheln, Download und „SVG kopieren“.
export const prerender = true;
export const entries = () => iconData.icons.map((i) => ({ file: i.file }));

export function GET({ params }) {
	const icon = iconData.icons.find((i) => i.file === params.file);
	if (!icon) error(404, `Kein Icon „${params.file}“.`);
	return new Response(`${icon.svg}\n`, { headers: { 'content-type': 'image/svg+xml' } });
}
