/**
 * Die einzige Datenquelle der Site: der Maschinen-Vertrag des Pakets. Die Site
 * bekommt nichts, was nicht auch ein Agent oder ein anderes Projekt bekommt.
 */
import manifest from '@zeitonline/zds/dist/manifest.json';

export const VERSION = manifest.version;
export const COMPONENTS = manifest.components;
export const TEMPLATES = manifest.templates;
export const DOCS = manifest.docs ?? [];
export { manifest };

/** @param {string} slug */
export const findComponent = (slug) => COMPONENTS.find((c) => c.slug === slug);

/** Komponenten nach Kategorie, Reihenfolge wie im Manifest. */
export function byCategory() {
	/** @type {Record<string, typeof COMPONENTS>} */
	const groups = {};
	for (const c of COMPONENTS) (groups[c.category] ??= []).push(c);
	return groups;
}

/** Fehlende Zustände einer Komponente (im CSS nicht umgesetzt). */
export const missingStates = (c) => Object.values(c.states).filter((s) => !s.implemented);
