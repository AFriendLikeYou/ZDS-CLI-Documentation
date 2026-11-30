// @ts-check
/**
 * Icons aus @zeitonline/icons — dieselben Dateien, aus denen zeit.de sein Sprite
 * baut (dort mit svgo verkleinert, Linienfarbe per CSS statt im SVG).
 *
 * Pur: Eingabe ist { 'core/18/bookmark.svg': '<svg …>' }, Ausgabe die Icon-Liste.
 * Den Dateizugriff erledigt der Aufrufer (Paket-Build, Website).
 */

/** Anzeige-Gruppen in der Reihenfolge der Übersicht. */
export const ICON_GROUPS = [
	{
		key: 'core/18',
		label: 'Kern / 18 px',
		note: 'Das Standardmaß — so groß setzt .z-icon jedes Icon.'
	},
	{ key: 'core/24', label: 'Kern / 24 px' },
	{ key: 'core/14', label: 'Kern / 14 px' },
	{ key: 'core/20', label: 'Kern / 20 px' },
	{ key: 'core/mixed', label: 'Kern / gemischt' },
	{ key: 'core/payment', label: 'Bezahlarten', note: 'Logos der Anbieter — nicht umfärben.' },
	{ key: 'games/18', label: 'Spiele / 18 px' },
	{ key: 'games/120', label: 'Spiele / 120 px', note: 'Große Spiel-Grafiken für Übersichten.' }
];

/**
 * @typedef {object} Icon
 * @property {string} id        'core/18/bookmark'
 * @property {string} name      'bookmark'
 * @property {string} group     'core/18'
 * @property {string} file      'core/18/bookmark.svg'
 * @property {string} title     Titel aus dem SVG, sonst aus dem Namen
 * @property {number|null} size Kantenlänge in px, wenn die Gruppe eine hat
 * @property {'linie'|'flaeche'} kind  Linien-Icon (stroke) oder Flächen-Icon
 * @property {boolean} recolorable  folgt der Textfarbe (currentColor) — sonst feste Farben
 * @property {string|null} spriteId  'svg-bookmark', wenn das Icon ins Sprite gehört
 * @property {string} svg       vollständiges SVG
 */

/** @param {string} name */
const titleFromName = (name) => name.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());

/**
 * @param {Record<string, string>} files  relativer Pfad unter svg/ → Inhalt
 * @returns {Icon[]}
 */
export function buildIcons(files) {
	const order = new Map(ICON_GROUPS.map((g, i) => [g.key, i]));
	return (
		Object.entries(files)
			.map(([file, svg]) => {
				const parts = file.replace(/\.svg$/, '').split('/');
				const name = parts.at(-1) ?? '';
				const group = parts.slice(0, -1).join('/');
				const size = Number(parts.at(-2));
				const title = svg.match(/<title>([^<]+)<\/title>/)?.[1]?.trim() ?? titleFromName(name);
				const kind = /stroke="currentColor"/.test(svg) ? 'linie' : 'flaeche';
				// Ins Sprite (wie auf zeit.de) gehören die Kern-Icons und die kleinen Spiele-Icons;
				// die 120er-Grafiken teilen sich die Namen mit den 18ern und bleiben Einzeldateien.
				const spriteId = group.startsWith('core/') || group === 'games/18' ? `svg-${name}` : null;
				return {
					id: `${group}/${name}`,
					name,
					group,
					file,
					title,
					size: Number.isFinite(size) ? size : null,
					kind: /** @type {'linie'|'flaeche'} */ (kind),
					recolorable:
						/currentColor/.test(svg) && !/(fill|stroke)="(black|white|#[0-9a-f]{3,8})"/i.test(svg),
					spriteId,
					svg: svg.trim()
				};
			})
			.sort(
				(a, b) =>
					(order.get(a.group) ?? 99) - (order.get(b.group) ?? 99) || a.name.localeCompare(b.name)
			)
			// Eine id darf im Sprite nur einmal vorkommen: Gibt es einen Namen in mehreren
			// Größen, gehört nur der erste (in Gruppen-Reihenfolge, also 18 px zuerst) hinein.
			.map((icon, _, all) =>
				icon.spriteId && all.find((other) => other.spriteId && other.name === icon.name) !== icon
					? { ...icon, spriteId: null }
					: icon
			)
	);
}

/**
 * Kürzt Zahlen in Pfaddaten auf zwei Nachkommastellen. Liest die Zahlen der Reihe nach wie ein
 * SVG-Parser („1.5.999“ sind 1.5 und .999; „5-.004“ sind 5 und -.004) und setzt nur dort ein
 * Leerzeichen, wo die gekürzte Zahl sonst an der davor kleben würde. Zahlen mit weniger Stellen und
 * solche mit führender Null vor einer Ziffer (verdichtete Bogen-Schalter) bleiben, wie sie sind.
 * @param {string} d
 */
export function shortenPath(d) {
	let previous = '';
	let end = -1;
	return d.replace(/[-+]?(?:\d+\.\d*|\.\d+|\d+)(?:e[-+]?\d+)?/gi, (token, offset) => {
		const touching = offset === end;
		end = offset + token.length;
		let out = token;
		if (/\.\d{3,}$/.test(token) && !/^[-+]?0\d/.test(token)) {
			const rounded = Math.round(Number(token) * 100) / 100;
			out = String(rounded).replace(/^(-?)0\./, '$1.');
			if (Object.is(rounded, -0) || rounded === 0) out = '0';
		}
		// Ohne Trenner davor: Eine Ziffer klebt immer, ein Punkt nur an einer Zahl ohne eigenen Punkt.
		const glued = touching && (/^\d/.test(out) || (out.startsWith('.') && !/[.e]/i.test(previous)));
		previous = out;
		return glued ? ` ${out}` : out;
	});
}

/**
 * Verwendung wie auf zeit.de: Symbol aus dem Sprite, Linien-Icons mit z-icon-stroke.
 * @param {Icon} icon
 * @param {{ label?: string }} [opts]  mit label: bedeutungstragend (role="img"), sonst schmückend
 */
export function iconMarkup(icon, { label } = {}) {
	if (!icon.spriteId) return icon.svg;
	const classes = ['svg-symbol', 'z-icon', icon.kind === 'linie' ? 'z-icon-stroke' : null]
		.filter(Boolean)
		.join(' ');
	const a11y = label
		? `role="img" aria-label="${label.replaceAll('"', '&quot;')}"`
		: 'aria-hidden="true"';
	return `<svg class="${classes}" ${a11y}><use href="#${icon.spriteId}"></use></svg>`;
}

/**
 * Sprite aller Sprite-Icons — ein verstecktes SVG mit <symbol id="svg-…">.
 * Linien-Icons verlieren ihre stroke-Attribute; Farbe und Stärke setzt .z-icon-stroke.
 * @param {Icon[]} icons
 */
export function buildSprite(icons, { only } = {}) {
	const symbols = icons
		.filter((i) => i.spriteId && (!only || only.includes(i.spriteId)))
		.map((i) => {
			const viewBox = i.svg.match(/viewBox="([^"]+)"/)?.[1] ?? '0 0 18 18';
			let inner = i.svg
				.replace(/^<svg[^>]*>/, '')
				.replace(/<\/svg>\s*$/, '')
				.trim();
			if (i.kind === 'linie') inner = inner.replace(/\s(stroke|stroke-width)="[^"]*"/g, '');
			// Pfade auf zwei Nachkommastellen: Das ZEIT-Logo hat rund 8.000 Zahlen mit drei Stellen; bei
			// 224 Einheiten Breite ist ein Hundertstel unsichtbar, das Sprite wird aber spürbar kleiner.
			inner = inner.replace(/\sd="([^"]+)"/g, (_, d) => ` d="${shortenPath(d)}"`);
			// ids innerhalb der Icons (Verläufe, Masken wie „Fill“) kommen in mehreren Icons vor. Im
			// Sprite stehen alle in einem Dokument: je Icon mit dessen Namen davor, samt Verweisen.
			for (const [, id] of inner.matchAll(/\sid="([^"]+)"/g)) {
				const esc = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
				const own = `${i.spriteId}-${id.replace(/\s+/g, '-')}`;
				inner = inner
					.replace(new RegExp(`(\\sid=")${esc}(")`, 'g'), `$1${own}$2`)
					.replace(new RegExp(`(url\\(#)${esc}(\\))`, 'g'), `$1${own}$2`)
					.replace(new RegExp(`((?:xlink:)?href="#)${esc}(")`, 'g'), `$1${own}$2`);
			}
			// Ohne Leerraum zwischen Tags: Das Sprite wandert oft durch Werkzeug-Ausgaben, die lange Texte kürzen.
			inner = inner.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ');
			return `<symbol id="${i.spriteId}" viewBox="${viewBox}">${inner}</symbol>`;
		});
	return `<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">${symbols.join('')}</svg>`;
}
