import logosSprite from '@zeitonline/zds/dist/logos-sprite.svg?raw';
import iconsSprite from '@zeitonline/zds/dist/icons-sprite.svg?raw';

/** Logos aus den Sprites des Pakets: id und viewBox je <symbol id="svg-logo-…">. @param {string} svg */
const symbols = (svg) =>
	[...svg.matchAll(/<symbol\b([^>]*)>/g)]
		.map(([, attrs]) => ({
			id: attrs.match(/\bid="([^"]+)"/)?.[1] ?? '',
			viewBox: attrs.match(/\bviewBox="([^"]+)"/)?.[1] ?? '0 0 100 20'
		}))
		.filter((s) => s.id.startsWith('svg-logo-'));

const NAMES = {
	'svg-logo-zeit': 'ZEIT',
	'svg-logo-zeit-online-stellenmarkt': 'ZEIT ONLINE Stellenmarkt',
	'svg-logo-academics': 'academics',
	'svg-logo-heystudium': 'HeyStudium'
};

export const load = () => ({
	logos: [...symbols(iconsSprite), ...symbols(logosSprite)].map((s) => ({
		...s,
		name: NAMES[/** @type {keyof typeof NAMES} */ (s.id)] ?? s.id.replace('svg-logo-', ''),
		sprite: s.id === 'svg-logo-zeit' ? 'icons' : 'logos'
	}))
});
