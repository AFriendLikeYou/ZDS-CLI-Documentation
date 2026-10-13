import iconData from '@zeitonline/zds/dist/icons.json';

// Nur Metadaten und Markup in die Seite — die SVGs selbst lädt der Browser als
// Dateien (/icons/…), so bleibt die Seite klein und die Bilder im Cache.
// Icons ohne Sprite-Symbol (die großen Spiele-Grafiken) bindet man als Datei ein.
export const load = () => ({
	version: iconData.version,
	groups: iconData.groups,
	icons: iconData.icons.map(({ svg, markup, ...meta }) => ({
		...meta,
		markup: meta.spriteId
			? markup
			: `<img src="@zeitonline/icons/svg/${meta.file}" alt="${meta.title}" width="${meta.size ?? ''}" height="${meta.size ?? ''}">`
	}))
});
