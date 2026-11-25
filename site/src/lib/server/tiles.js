// @ts-check
import icons from '@zeitonline/zds/dist/icons.json';

/**
 * Kacheln für den Kopf einer Übersichtsseite: Ein Eintrag ist ein Icon aus dem Paket, wenn es
 * eines mit diesem Namen gibt — sonst steht der Text selbst in der Kachel. `farbe:<token>` zeigt
 * die Farbe eines Tokens als Fläche.
 * @param {string[]} names
 */
export const tiles = (names) =>
	names.slice(0, 4).map((name) => {
		if (name.startsWith('farbe:')) return { color: name.slice(6) };
		const icon = icons.icons.find((i) => i.name === name && i.spriteId);
		return icon ? { icon: icon.markup } : { text: name };
	});
