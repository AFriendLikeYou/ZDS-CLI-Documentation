import sprite from '@zeitonline/zds/dist/icons-sprite.svg?raw';

// Das Sprite wie auf zeit.de: ein verstecktes SVG mit allen <symbol id="svg-…">.
export const prerender = true;

export function GET() {
	return new Response(sprite, { headers: { 'content-type': 'image/svg+xml' } });
}
