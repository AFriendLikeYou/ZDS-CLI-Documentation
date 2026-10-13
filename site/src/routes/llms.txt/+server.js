import text from '@zeitonline/zds/dist/llms-site.txt?raw';
import { BRAND } from '$lib/server/brand.js';

export const prerender = true;

// Paketteil (Designsystem) + Websiteteil (Brandhub) — getrennte Quellen, ein Verzeichnis.
export function GET() {
	const brand = [
		'## Brandhub',
		'',
		...BRAND.map((p) => `- [${p.title}](brand/${p.slug}.md): ${p.summary ?? ''}`),
		''
	].join('\n');
	return new Response(`${text.trimEnd()}\n\n${brand}`, {
		headers: { 'content-type': 'text/plain; charset=utf-8' }
	});
}
