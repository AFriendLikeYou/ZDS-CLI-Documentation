/**
 * Die einzige Datenquelle der Site: der Maschinen-Vertrag des Pakets. Die Site
 * bekommt nichts, was nicht auch ein Agent oder ein anderes Projekt bekommt.
 */
import manifest from '@zeitonline/zds/dist/manifest.json';
import { loadDef } from '@zeitonline/zds/defs';

export const VERSION = manifest.version;
export const COMPONENTS = manifest.components;
/**
 * Auf der Website ausgeblendet (Präsentation, 25.11.): wenig aussagekräftig oder nur Beispiel.
 * Sie bleiben im Paket, ihre Seiten sind per Link erreichbar, stehen aber in keiner Liste.
 */
const HIDDEN = new Set([
	'box',
	'modal',
	'card',
	'notice-box',
	'topic',
	'copy-link',
	'page-shortcut',
	'input'
]);
/** Komponenten, die die Website in Listen, Suche und Zählungen zeigt. */
export const LISTED = COMPONENTS.filter((c) => !HIDDEN.has(c.slug));
export const TEMPLATES = manifest.templates;
export const DOCS = manifest.docs ?? [];
/** Ebenen mit Regel, eingebettete Atome und Layout-Grundwerte aus dem Paket. */
export const LEVELS = manifest.levels ?? [];
export const EMBEDDED_ATOMS = manifest.embeddedAtoms ?? [];
export const LAYOUT = manifest.layout;
export { manifest };

/** @param {string} slug */
export const findComponent = (slug) => COMPONENTS.find((c) => c.slug === slug);

/**
 * derive (aus Werten berechnete Bausteine) ist eine Funktion und fehlt im JSON des Manifests.
 * Ohne sie stünden Platzhalter wie {issueLine} im Markup. Für alles, was hier auf dem Server
 * rendert, die Funktion aus der echten Definition des Pakets (@zeitonline/zds/defs) anhängen.
 * Nicht an Daten für den Browser hängen: Funktionen lassen sich nicht übertragen.
 */
const DERIVE = new Map(
	(
		await Promise.all(COMPONENTS.map(async (c) => [c.slug, (await loadDef(c.slug))?.derive]))
	).filter(([, d]) => d)
);
/** @template {{ slug: string }} T @param {T} c @returns {T & { derive?: Function }} */
export const renderable = (c) => (DERIVE.has(c.slug) ? { ...c, derive: DERIVE.get(c.slug) } : c);

/** Fehlende Zustände einer Komponente (im CSS nicht umgesetzt). */
export const missingStates = (c) => Object.values(c.states).filter((s) => !s.implemented);
