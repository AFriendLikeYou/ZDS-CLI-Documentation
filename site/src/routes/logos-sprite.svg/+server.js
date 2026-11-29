import sprite from '@zeitonline/zds/dist/logos-sprite.svg?raw';

// Partnerlogos (Stellenmarkt, academics, HeyStudium) als eigenes Sprite, damit das der Icons klein bleibt.
export const prerender = true;

export function GET() {
	return new Response(sprite, { headers: { 'content-type': 'image/svg+xml' } });
}
