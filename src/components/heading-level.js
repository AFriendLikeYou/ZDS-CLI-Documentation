// @ts-check
// Überschriftenebene für alle Bausteine mit Überschrift (Gutachten Bausteine, R2): überall dieselbe
// Eigenschaft headingLevel mit denselben Werten. Das Aussehen hängt an den Klassen, nie an h2/h3;
// die Ebene ändert also nur das Element. Ausgenommen sind Bausteine, deren Überschrift die h1 der
// Seite ist (Seitenköpfe).

/** Die Werte von headingLevel, gleich in allen Bausteinen. */
export const HEADING_LEVELS = /** @type {const} */ (['h2', 'h3', 'h4']);

/** Eine Ebene tiefer, für Überschriften unter der Überschrift des Bausteins. @param {string} level */
export const nextLevel = (level) => `h${Math.min(Number(level.slice(1)) + 1, 6)}`;

/**
 * Eigenschaft headingLevel. Im Markup steht `{headingLevel}` als Element-Name
 * (`<{headingLevel} class="…">…</{headingLevel}>`).
 * @param {'h2'|'h3'|'h4'} level  Vorgabe, die heutige Ebene
 * @param {string} description  wofür die Ebene gilt und welche meist passt
 * @param {(level: string) => Record<string, string>} [more]  weitere Platzhalter je Ebene
 *   (etwa die Ebene der Einträge darunter)
 * @returns {import('../core/types.js').EnumProp}
 */
export function headingLevel(level, description, more = () => ({})) {
	return {
		type: 'enum',
		default: level,
		description: `${description} Ändert nur das Element, nicht das Aussehen.`,
		options: Object.fromEntries(
			HEADING_LEVELS.map((h) => [
				h,
				{ label: h.toUpperCase(), vars: { headingLevel: h, ...more(h) } }
			])
		)
	};
}
