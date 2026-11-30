// @ts-check
// Anleitung für Agenten: guide, Kurzfassung, Kurzverzeichnis (index) und die Leitfäden (docs).
// Die Texte entstehen in guide.js; Hook, Skill, Agenten und Manifest bleiben in api.js.
import { componentTokens } from './anatomy.js';
import { MARKUP_RULES } from './check.js';
import { guideText, indexText, mergeIndex } from './guide.js';
import { STYLE_RULES } from './style-check.js';
import { ZdsError, similar } from './errors.js';
import { COMPONENTS, DOCS, PACKAGE, TOKENS } from './registry.js';
import { listComponents } from './entry.js';
import { listTemplates } from './templates.js';

/** Leitfäden — redaktionelle Seiten, die nicht an einer Komponente hängen (wie `astryx docs`). */
export function listDocs() {
	return [...DOCS.values()].map(({ body, ...meta }) => meta);
}

/** @param {string} slug */
export function docs(slug) {
	const d = DOCS.get(String(slug ?? ''));
	if (!d)
		throw new ZdsError(
			'ERR_UNKNOWN_DOC',
			`Kein Leitfaden „${slug}“.`,
			similar(String(slug ?? ''), [...DOCS.keys()])
		);
	return d;
}

/**
 * Anleitung für KI-Assistenten (`zds guide`, dist/AGENTS.md).
 * @param {{ run?: string }} [opts]  run: Aufruf der CLI in diesem Projekt
 */
export function guide({ run = 'npx zds', directory = false } = {}) {
	return guideText({
		run,
		directory,
		name: PACKAGE.name,
		version: PACKAGE.version,
		components: usableComponents(),
		templates: listTemplates(),
		docs: listDocs(),
		rules: [
			...[...COMPONENTS.values()]
				.filter(({ def }) => def.status !== 'test')
				.flatMap(({ def }) => def.rules),
			...MARKUP_RULES
		],
		styleRules: STYLE_RULES,
		colorTokens: colorTokenUsage(),
		tokenCount: TOKENS.length
	});
}

/** Komponenten für Anleitung und Index: ohne Test-Komponenten, die nur den Aufbau zeigen. */
const usableComponents = () => listComponents().filter((c) => c.status !== 'test');

/**
 * Wofür die Komponenten jeden Farb-Token nutzen (Eigenschaften im CSS) — gelesen, nicht
 * eingetragen. So sieht ein Agent, dass text-100 Schrift färbt, ohne den Wert zu kennen.
 */
function colorTokenUsage() {
	/** @type {Map<string, Set<string>>} */
	const used = new Map();
	for (const { def, css } of COMPONENTS.values()) {
		if (def.status === 'test') continue;
		for (const group of componentTokens(css))
			for (const t of group.tokens)
				if (t.name.startsWith('--z-ds-color-'))
					for (const p of t.properties) used.set(t.name, (used.get(t.name) ?? new Set()).add(p));
	}
	return [...used]
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([name, props]) => ({ name, properties: [...props].sort() }));
}

/**
 * Kurzverzeichnis für die AGENTS.md eines Projekts (`zds index`); mit `existing` gleich in den
 * bisherigen Inhalt der Datei eingesetzt.
 * @param {{ run?: string, existing?: string }} [opts]
 */
export function index({ run = 'npx zds', existing } = {}) {
	const block = indexText({ run, components: usableComponents(), templates: listTemplates() });
	return existing === undefined ? block : mergeIndex(existing, block);
}

/**
 * Kurzfassung der Anleitung (`zds guide --detail brief`): Ablauf, Regeln, Bericht und Befehle,
 * ohne Verzeichnis der Bausteine.
 * @param {{ run?: string }} [opts]
 */
export function guideBrief({ run = 'npx zds' } = {}) {
	return guideText({
		run,
		name: PACKAGE.name,
		version: PACKAGE.version,
		components: usableComponents(),
		templates: listTemplates(),
		docs: listDocs(),
		rules: [],
		styleRules: [],
		tokenCount: TOKENS.length,
		brief: true
	});
}
