// @ts-check
// Vorlagen und Rezepte: Steckbrief, Liste, template als Markup oder Dokument, Seitengerüste der Vorlagen.
// Der Bauplan einer Vorlage steht in plan.js, die Seitenplanung aus einer Idee in build.js.
import { RECIPES, recipeForTemplate } from '../templates/recipes.js';
import { stemsOf } from './suggest.js';
import { componentIndex, layoutFacts, outline, skeletonLines } from './skeleton.js';
import { ZdsError, similar } from './errors.js';
import { nest } from './instantiate.js';
import { COMPONENTS, TEMPLATES } from './registry.js';
import { render } from './render.js';
import { iconSprite, usedIcons } from './icon-lookup.js';
import { templateState, withPlaceholders } from './plan.js';

/**
 * Steckbrief einer Vorlage, wie CLI, MCP und Kurzverzeichnis ihn zeigen.
 * @param {import('./types.js').TemplateDef} t
 */
const templateInfo = (t) => ({
	name: t.name,
	title: t.title,
	kind: t.kind ?? (t.uses.includes('page') ? 'page' : 'block'),
	category: t.category ?? '',
	status: t.status ?? 'draft',
	keywords: t.keywords ?? [],
	description: t.description,
	uses: t.uses,
	...(t.contract ? { contract: t.contract } : {})
});

/** Rezepte an (Vorgabe) oder aus: ZDS_RECIPES=off für Vergleichsläufe ohne Rezepte. */
export const recipesOn = () => process.env.ZDS_RECIPES !== 'off';

/** Alle Rezepte (Layout-Muster je Aufgabe), siehe src/templates/recipes.js. */
export const listRecipes = () => RECIPES;

/**
 * Rezept nach Namen oder nach Vorlage.
 * @param {string} name  Name des Rezepts oder einer Vorlage
 */
export function recipe(name) {
	const r = RECIPES.find((x) => x.name === name) ?? recipeForTemplate(name);
	if (!r)
		throw new ZdsError(
			'ERR_UNKNOWN_RECIPE',
			`Kein Rezept „${name}“.`,
			similar(
				String(name ?? ''),
				RECIPES.map((x) => x.name)
			)
		);
	return r;
}

/**
 * Rezept zu einer Idee, wenn keine Vorlage passt: das mit den meisten Schlüsselwörtern; Entwürfe nur,
 * wenn ihr Schlüsselwort ausdrücklich fällt.
 * @param {string} text
 */
function recipeForIdea(text, head = text) {
	// Nur ganze Wörter (gleicher Stamm), keine Wortteile: „Anmeldung“ ist keine „Meldung“, die
	// „Merkliste“ kein „Artikel“. Ein Treffer im Kopf der Idee zählt voll, einer dahinter halb, denn
	// dort stehen Teile („Liveticker: Ergebnisse …“ ist keine Suche). Ein Wort, das mehrere Rezepte
	// beanspruchen („themenseite“, „dossier“), zählt für jedes nur anteilig.
	// Ein Wort zählt auch als Bestimmungswort vor „Seite“ oder „Formular“ („Kontaktseite“,
	// „Kontaktformular“), nie als Grundwort hinten („Anmeldung“ ist keine „Meldung“).
	const compound = (/** @type {string} */ s) =>
		s.replace(/(\S{4,}?)(?:s)?(?:seite|seit|formular|ubersicht)\b/g, '$1');
	const all = stemsOf(text).join(' ');
	const lead = stemsOf(head).join(' ');
	const has = (/** @type {string} */ s, /** @type {string} */ k) =>
		[s, compound(s)].some((v) => ` ${v} `.includes(` ${stemsOf(k).join(' ')} `));
	/** @type {Map<string, number>} */
	const claims = new Map();
	for (const r of RECIPES)
		for (const k of new Set(r.keywords.map((k) => stemsOf(k).join(' '))))
			claims.set(k, (claims.get(k) ?? 0) + 1);
	const ranked = RECIPES.map((r) => ({
		r,
		hits: r.keywords
			.filter((k) => has(all, k))
			.reduce(
				(sum, k) => sum + (has(lead, k) ? 1 : 0.5) / (claims.get(stemsOf(k).join(' ')) ?? 1),
				0
			)
	}))
		.filter((x) => x.hits >= 1 || (x.hits > 0 && x.r.keywords.some((k) => has(lead, k))))
		.sort((a, b) => b.hits - a.hits);
	// Gleichstand zwischen Rezepten heißt: Die Idee sagt nicht, welches. Dann keins.
	if (ranked[1] && ranked[1].hits === ranked[0].hits) return undefined;
	return ranked[0]?.r;
}

/**
 * Rezept zum Bausatz: das der Start-Vorlage; ohne Vorlage bei einem Ablauf („kündigen“) form,
 * sonst nach den Wörtern der Idee.
 * @param {string} start @param {import('./suggest.js').PagePlan} plan @param {string} text
 */
export function recipeForKit(start, plan, text) {
	const own = recipeForTemplate(start);
	if (own) return own;
	if (start === 'page' && plan.flow.length) return RECIPES.find((r) => r.name === 'form');
	return recipeForIdea(text, plan.idea.head);
}

/**
 * Rezept knapp für Agenten: ohne Verwaltungsfelder.
 * @param {import('../templates/recipes.js').Recipe} r
 */
export const recipeBrief = (r) => ({
	recipe: r.name,
	title: r.title,
	...(r.status === 'draft' ? { status: 'Entwurf: erst nachfragen' } : {}),
	...(r.source ? { source: r.source } : {}),
	when: r.when,
	...(r.notWhen ? { notWhen: r.notWhen } : {}),
	slots: r.slots,
	...(r.states ? { states: r.states } : {}),
	...(r.never ? { never: r.never } : {}),
	checks: r.checks,
	why: r.why
});

/** @param {{ kind?: 'page' | 'block' }} [opts] */
export function listTemplates({ kind } = {}) {
	return [...TEMPLATES.values()].map(templateInfo).filter((t) => !kind || t.kind === kind);
}

/**
 * Gerüste aller Vorlagen und die Entscheidungen daraus, einmal je Prozess: Die Vorlagen ändern sich
 * zur Laufzeit nicht.
 * @type {{ index: Map<string, any>, outlines: Map<string, import('./skeleton.js').SkeletonNode[]>, facts: import('./skeleton.js').LayoutFacts } | null}
 */
let skeletonData = null;
export function skeletons() {
	if (skeletonData) return skeletonData;
	const index = componentIndex([...COMPONENTS.values()].map((e) => e.def));
	const all = listTemplates();
	const outlines = new Map(all.map((t) => [t.name, outline(template(t.name).html, index)]));
	const facts = layoutFacts(all.map((t) => ({ ...t, nodes: outlines.get(t.name) ?? [] })));
	skeletonData = { index, outlines, facts };
	return skeletonData;
}

/**
 * Entscheidungen, die build für Seiten ohne Vorlage aus den Seiten-Vorlagen liest (Rahmen,
 * Aufmacher, Behälter je Zahl, Section-Varianten je Inhalt, Karussells, was am Ende steht).
 */
export const layoutDecisions = () => skeletons().facts;

/**
 * @param {string} name
 * @param {{ document?: boolean, skeleton?: boolean, state?: string }} [opts]  skeleton: dazu das Gerüst als
 *   Zeilen (Bausteine mit Varianten, Stellen, Zähler; höchstens etwa 35 Zeilen); state: Zustand einer
 *   Vorlage mit Vertrag (contract.states), ohne Angabe der erste
 */
export function template(name, { document: asDocument = false, skeleton = false, state } = {}) {
	const t = TEMPLATES.get(String(name ?? ''));
	if (!t)
		throw new ZdsError(
			'ERR_UNKNOWN_TEMPLATE',
			`Kein Template „${name}“.`,
			COMPONENTS.has(String(name ?? ''))
				? [
						{
							name: `zds build "<Idee>" --plan --out plan.json`,
							reason: `${name} ist ein Baustein, keine Vorlage (einzeln: zds render ${name}); den Bauplan für eine Seite ohne Vorlage gibt build`
						}
					]
				: similar(String(name ?? ''), [...TEMPLATES.keys()])
		);
	// block(name): eine andere Vorlage (meist ein Block) einsetzen, damit es jede Kombination nur einmal gibt.
	const html = t.build(
		{
			render: (slug, values) => render(slug, withPlaceholders(slug, values)),
			nest,
			block: (/** @type {string} */ other) => template(other).html
		},
		{ state: templateState(t, state) }
	);
	const rec = recipesOn() ? recipeForTemplate(t.name) : undefined;
	return {
		...templateInfo(t),
		...(rec ? { recipe: recipeBrief(rec) } : {}),
		html,
		// Die häufigste Stolperfalle beim Umbauen einer Vorlage steht gleich dabei.
		notes: html.includes('<h1 class="z-header__area')
			? [
					'Die h1 dieser Seite ist das Logo im Seitenkopf. Kommt ein sichtbarer Seitentitel dazu (page-header, article-header), den Seitenkopf mit logoHeading=false rendern: im Markup <h1 class="z-header__area z-header__area--logo"> … </h1> zu <div> machen.'
				]
			: [],
		...(asDocument ? { document: pageDocument(html, { title: t.title }) } : {}),
		...(skeleton ? { skeleton: skeletonLines(skeletons().outlines.get(t.name) ?? []) } : {})
	};
}

/**
 * Ganzes HTML-Dokument um ein Markup: <head> mit Hausschriften, Tokens und Stylesheet, das Skript für das Verhalten
 * und ein Sprite mit genau den Icons, die das Markup nutzt. Agenten setzen das sonst von Hand
 * zusammen und vergessen ein Teil oder schneiden das Sprite ab. Das Sprite steht am Ende von <body>,
 * damit der Skip Link das Erste bleibt.
 * @param {string} html @param {{ title?: string, base?: string }} [opts]  base: Pfad zu dist/, relativ zur Seite
 */
export function pageDocument(
	html,
	{ title = '[Seitentitel]', base = 'node_modules/@zeitonline/zds/dist' } = {}
) {
	const names = usedIcons(html).map((id) => id.slice(4));
	return [
		'<!doctype html>',
		'<html lang="de">',
		'<head>',
		'\t<meta charset="utf-8">',
		'\t<meta name="viewport" content="width=device-width, initial-scale=1">',
		`\t<title>${title}</title>`,
		`\t<link rel="stylesheet" href="${base}/fonts.css">`,
		`\t<link rel="stylesheet" href="${base}/tokens.css">`,
		`\t<link rel="stylesheet" href="${base}/zds.css">`,
		`\t<script type="module" src="${base}/behaviors.js"></script>`,
		'</head>',
		'<body>',
		html,
		names.length ? iconSprite({ names }) : '',
		'</body>',
		'</html>'
	]
		.filter((l) => l !== '')
		.join('\n');
}
