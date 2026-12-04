// @ts-check
/**
 * Programmatische API — die gemeinsame Grundlage von CLI, MCP-Server, Build
 * und Doku-Site. Was hier nicht steht, kann keine Oberfläche anbieten.
 *
 *   import { component, render, check } from '@zeitonline/zds/api';
 */
import { COMMANDS, ERROR_CODES, GLOBAL_OPTIONS } from '../cli/commands.js';
import { HOOK_FILES, hookCommand, mergeHook, setupPromptText, skillText } from './guide.js';
import { agentFile, agentSpecs } from './agents.js';
import { ZdsError } from './errors.js';
import { nest } from './instantiate.js';
import { COMPONENTS, PACKAGE, TEMPLATES } from './registry.js';
import { grammar as grammarData } from './grammar.js';
import { scaffold } from './scaffold.js';

import { RULE_EXAMPLES } from './rule-examples.js';
import { existsSync, readFileSync } from 'node:fs';
import { gapSummary } from './gap.js';
export { ZdsError };
export { RULE_EXAMPLES, examplesFor } from './rule-examples.js';

export { entry, listComponents } from './entry.js';
export {
	render,
	slotNames,
	keptDefaults,
	keptDefaultsText,
	renderWarnings,
	warningLines,
	variantMatrix
} from './render.js';
export { zeitdeInfo, motion, zeitdeInventory, figmaOverview, figma } from './alignment.js';
export {
	component,
	behaviorDoc,
	behaviorNote,
	listShape,
	propsDoc,
	componentDoc,
	componentHistory
} from './component-doc.js';
export { listIcons, icon, iconGroups, iconSprite, iconsVersion } from './icon-lookup.js';
export { tokens, themeContract } from './tokens.js';
export {
	insertIntoPlan,
	keepInPlan,
	planContent,
	repeatInPlan,
	planWarnings,
	templatePlan,
	renderPlan,
	planLegend,
	planWithLegend,
	planTitle,
	longPlaceholder
} from './plan.js';
export { checkPlan, renderablePlan } from './plan-check.js';
export { childrenText } from './slot-rules.js';
export {
	recipesOn,
	listRecipes,
	recipe,
	recipeBrief,
	listTemplates,
	layoutDecisions,
	template,
	pageDocument
} from './templates.js';
export { build, buildPlan } from './build.js';
export { insertInto, setText } from './page-edit.js';
export { search, suggest } from './search.js';
export { GAP_CATEGORIES, GAP_CHANNEL, gapEntry, gapSummary, imagine } from './gap.js';
export {
	COMPOSITION_RULES,
	GRAMMAR_VERSION,
	ROLES,
	SPACING_RELATIONS,
	compositionRulesFor
} from './grammar.js';
export { checkContract, roleOf } from './contract.js';
export { FIGMA_LIBRARY, figmaProps, figmaScript, figmaSpec } from './figma-build.js';
export {
	CANVAS_ACTIONS,
	NOTE_COLORS,
	canvasNote,
	COMMENT_TYPES,
	FRAME_FILES,
	COMMENT_STATES,
	canvas,
	canvasChoose,
	canvasInsert,
	canvasVariants,
	canvasLayout,
	canvasMove,
	canvasRemove,
	canvasWorking,
	canvasFigma,
	canvasPage,
	canvasRender,
	canvasState,
	canvasText,
	planPaths,
	renderWithPaths
} from './canvas.js';
export {
	check,
	usage,
	inspect,
	inspectAsync,
	typeOf,
	hookCheck,
	inspectInto
} from './page-check.js';
export { listDocs, docs, guide, index, guideBrief } from './instructions.js';

/**
 * Vorlage für eine neue Komponente (schreibt nichts — das tut `zds new`).
 * @param {string} slug  Kleinbuchstaben mit Bindestrich, z. B. 'fact-box'
 * @param {{ name?: string, category?: string }} [opts]
 */
export function newComponent(slug, { name, category } = {}) {
	const s = String(slug ?? '').trim();
	if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(s))
		throw new ZdsError(
			'ERR_INVALID_SLUG',
			`„${s}“ geht nicht als Name: nur Kleinbuchstaben, Ziffern und Bindestriche, z. B. fact-box.`
		);
	if (COMPONENTS.has(s))
		throw new ZdsError(
			'ERR_COMPONENT_EXISTS',
			`Die Komponente „${s}“ gibt es schon. Bestehende ergänzen oder einen anderen Namen wählen.`
		);
	return {
		slug: s,
		dir: `src/components/${s}`,
		files: scaffold({ slug: s, name, category, date: new Date().toISOString().slice(0, 10) })
	};
}

/**
 * Hook für Claude Code (`zds hook`): Befehl und die Einstellungen, in die er eingesetzt wird.
 * @param {{ run?: string, settings?: Record<string, any> }} [opts]
 */
export function hook({ run = 'npx zds', settings = {} } = {}) {
	const command = hookCommand({ run });
	return { command, ...mergeHook(settings, command) };
}

/** Inhalt in das Gerüst eines Layout-Bausteins setzen; Markup entsteht in instantiate.js. */
export { nest };

/** Dateien, die check lesen kann (Hook und Ordner-Prüfung). */
export { HOOK_FILES };

/**
 * Die mitgelieferten Agenten (Kontroll-Agent, Vorschlags-Agent): Auftrag als Text und als Datei
 * für Claude Code (.claude/agents/<name>.md).
 * @param {{ run?: string }} [opts]
 */
export function agents({ run = 'npx zds' } = {}) {
	return agentSpecs({ run }).map((spec) => ({
		...spec,
		file: `${spec.name}.md`,
		content: agentFile(spec)
	}));
}

/** Skill-Datei (SKILL.md) als Text. @param {{ run?: string }} [opts] */
export const skill = ({ run = 'npx zds' } = {}) => skillText({ run });

/** Auftrag zum Kopieren, mit dem ein Assistent das Designsystem einrichtet (Startseite der Doku). */
export const setupPrompt = () => setupPromptText({ name: PACKAGE.name });

/**
 * Grammatik als Daten (dist/grammar.json, Feld grammar im Manifest): Rollen, Abstände nach Beziehung,
 * Kompositionsregeln, dazu die Verträge der Vorlagen im Format v2 und die Lücken mit Fallback
 * (Entwürfe ohne Figma-Vorlage, die das Paket bis zur Freigabe als Ersatz mitbringt).
 */
/** Lückenliste im Arbeitsordner (zds gap schreibt sie), leer, wenn es keine gibt. */
function gapListText() {
	try {
		return existsSync('zds-luecken.md') ? readFileSync('zds-luecken.md', 'utf8') : '';
	} catch {
		return '';
	}
}

/** Wie oft eine Lücke gemeldet wurde, nach Slug oder Name im Titel. @param {string} slug @param {string} name */
function reportedGaps(slug, name) {
	const hit = (/** @type {string} */ t) =>
		t.toLowerCase().includes(slug) || t.toLowerCase().includes(name.toLowerCase());
	return gapSummary(gapListText())
		.filter((g) => hit(g.element))
		.reduce((n, g) => n + g.count, 0);
}

export function grammar() {
	return {
		...grammarData(),
		contracts: [...TEMPLATES.values()]
			.filter((t) => t.contract)
			.map((t) => ({
				template: t.name,
				title: t.title,
				status: t.status ?? 'draft',
				...t.contract
			})),
		gaps: [...COMPONENTS.values()]
			.filter(({ def }) => def.proposal)
			.map(({ def }) => ({
				slug: def.slug,
				name: def.name,
				status: 'gap',
				reason: def.proposal?.reason,
				figma: def.proposal?.figma,
				fallback: `zds render ${def.slug} (Entwurf im Paket, nur Tokens; zds check meldet ihn als zds/proposal)`,
				reported: reportedGaps(def.slug, def.name)
			}))
			// Reihenfolge zum Bauen wie BELLAs „Build order“: am häufigsten gemeldet zuerst.
			.sort((a, b) => b.reported - a.reported || a.slug.localeCompare(b.slug)),
		openGaps: gapSummary(gapListText())
	};
}

export function manifest() {
	return {
		apiVersion: 1,
		name: 'zds',
		package: PACKAGE.name,
		version: PACKAGE.version,
		description:
			'CLI des ZEIT-Designsystems. Jede Ausgabe gibt es mit --json als { type, data }; Fehler als { error, code, suggestions }.',
		globalOptions: GLOBAL_OPTIONS,
		commands: COMMANDS,
		errorCodes: ERROR_CODES,
		grammar: grammar(),
		ruleExamples: RULE_EXAMPLES,
		responseTypes: [
			...new Set(
				COMMANDS.flatMap((c) => [
					c.responseType,
					.../** @type {any} */ (c.responseTypes ?? [])
				]).filter(Boolean)
			)
		]
	};
}

/** Komponenten, deren Klassen im Standard-Markup einer Komponente stecken (für Einbinden und add). */
export { requiredComponents } from './markdown.js';
