/**
 * Die einzige Datenquelle der Site: der Maschinen-Vertrag des Pakets. Die Site
 * bekommt nichts, was nicht auch ein Agent oder ein anderes Projekt bekommt.
 */
import manifest from '@zeitonline/zds/dist/manifest.json';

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
	'hinweis-box',
	'topic',
	'copy-link',
	'page-shortcut',
	'input'
]);
/** Komponenten, die die Website in Listen, Suche und Zählungen zeigt. */
export const LISTED = COMPONENTS.filter((c) => !HIDDEN.has(c.slug));
export const TEMPLATES = manifest.templates;
export const DOCS = manifest.docs ?? [];
export { manifest };

/** @param {string} slug */
export const findComponent = (slug) => COMPONENTS.find((c) => c.slug === slug);

/** Fehlende Zustände einer Komponente (im CSS nicht umgesetzt). */
export const missingStates = (c) => Object.values(c.states).filter((s) => !s.implemented);
