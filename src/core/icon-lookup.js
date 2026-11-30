// @ts-check
// Icons aus dem Paket: Liste, einzelnes Icon, Gruppen und Sprite (mit Logos).
// Die reine Icon-Logik (Markup, Sprite bauen) bleibt in icons.js.
import { ZdsError, similar } from './errors.js';
import { shortenPath, buildSprite, ICON_GROUPS, iconMarkup } from './icons.js';
import { ICONS, LOGOS } from './registry.js';

/**
 * Icons aus @zeitonline/icons.
 * @param {{ group?: string, query?: string }} [opts]
 */
export function listIcons({ group, query } = {}) {
	const q = String(query ?? '')
		.toLowerCase()
		.trim();
	return ICONS.icons
		.filter((i) => !group || i.group === group)
		.filter((i) => !q || i.name.includes(q) || i.title.toLowerCase().includes(q))
		.map(({ svg, ...meta }) => meta);
}

/**
 * Ein Icon mit fertigem Markup (wie auf zeit.de) und der SVG-Datei.
 * @param {string} name
 * @param {{ group?: string, label?: string }} [opts]
 */
export function icon(name, { group, label } = {}) {
	const n = String(name ?? '')
		.toLowerCase()
		.trim();
	const hits = ICONS.icons.filter((i) => i.name === n && (!group || i.group === group));
	if (!hits.length)
		throw new ZdsError(
			'ERR_UNKNOWN_ICON',
			`Kein Icon „${name}“${group ? ` in ${group}` : ''}.`,
			similar(n, [...new Set(ICONS.icons.map((i) => i.name))])
		);
	const [hit] = hits;
	return {
		...hit,
		markup: iconMarkup(hit, { label }),
		alternatives: hits.slice(1).map((i) => i.group)
	};
}

export const iconGroups = () => ICON_GROUPS;

/**
 * Sprite-ids der Icons, die ein Markup per <use href="#svg-…"> nutzt, ohne Doppel, in der Reihenfolge
 * des ersten Auftretens. Nur href; check erkennt zusätzlich xlink:href.
 * @param {string} html @returns {string[]}  ids wie „svg-bookmark“
 */
export function usedIcons(html) {
	return [...new Set([...html.matchAll(/href="#(svg-[\w-]+)"/g)].map((m) => m[1]))];
}

/**
 * Icon-Sprite für die Seite. Mit names nur diese Icons (klein genug zum Einfügen), sonst alle.
 * @param {{ names?: string[] }} [opts]  Namen wie „bookmark“ oder Sprite-ids wie „svg-bookmark“
 */
export function iconSprite({ names } = {}) {
	// Voll: alle Icons und das ZEIT-Logo; Partnerlogos (academics, HeyStudium …) nur auf Nachfrage per names.
	if (!names?.length) return withLogo(buildSprite(ICONS.icons), ['svg-logo-zeit']);
	const ids = ICONS.icons.filter((i) => i.spriteId).map((i) => /** @type {string} */ (i.spriteId));
	const all = names.map((n) => (n.startsWith('svg-') ? n : `svg-${n}`));
	// Logos sind keine Icons aus @zeitonline/icons; sie kommen aus src/foundations dazu.
	const logos = all.filter((id) => id in LOGOS);
	const wanted = all.filter((id) => !(id in LOGOS));
	if (!wanted.length) return withLogo(buildSprite([]), logos);
	const unknown = wanted.find((id) => !ids.includes(id));
	if (unknown)
		throw new ZdsError(
			'ERR_UNKNOWN_ICON',
			`Kein Icon im Sprite: ${unknown.slice(4)}`,
			similar(
				unknown.slice(4),
				[...ids, ...Object.keys(LOGOS)].map((id) => id.slice(4))
			)
		);
	const sprite = buildSprite(ICONS.icons, { only: wanted });
	return logos.length ? withLogo(sprite, logos) : sprite;
}

/** Hängt Logos als Symbole an ein Sprite an, ohne Auswahl alle. @param {string} sprite @param {string[]} [ids] */
function withLogo(sprite, ids = Object.keys(LOGOS)) {
	const symbols = ids
		.map((id) => {
			const svg = LOGOS[id];
			const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1] ?? '0 0 224 34';
			const inner = svg
				.replace(/^[\s\S]*?<svg[^>]*>/, '')
				.replace(/<\/svg>\s*$/, '')
				.trim();
			// Pfade auf zwei Nachkommastellen (shortenPath): Das Logo allein hatte rund 40.000 Zeichen.
			const short = inner.replace(/\sd="([^"]+)"/g, (_, d) => ` d="${shortenPath(d)}"`);
			return `<symbol id="${id}" viewBox="${viewBox}">${short}</symbol>`;
		})
		.join('');
	return sprite.replace(/<\/svg>$/, `${symbols}</svg>`);
}
export const iconsVersion = () => ICONS.version;
