// @ts-check
/**
 * Live-Vorschau als MCP App (Prototyp, Erweiterung io.modelcontextprotocol/ui, Stand 2026-01-26).
 *
 * Zwei Werkzeuge und eine Oberfläche:
 * - zds_preview (für den Agenten): Bauplan, Komponente oder Entwurf bauen, prüfen, im Chat zeigen.
 *   Mit variants mehrere Fassungen (etwa aus zds_imagine) zum Durchklicken; „Damit weiterarbeiten“ schickt
 *   die Wahl als Nachricht in den Chat (ui/message).
 * - ui://zds/preview.html: die Oberfläche mit ZDS-CSS und Hausschriften, alles eingebettet, damit die
 *   Sandbox des Hosts keine fremden Herkünfte freigeben muss.
 *
 * Die Oberfläche baut die Seite in der Reihenfolge aus „Seiten bauen“ auf: Rahmen, Aufbau,
 * Abstände, Inhalte (wie die Aufbau-Animation der Component Factory).
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import * as api from '../core/api.js';
import { COMPONENTS, PACKAGE } from '../core/registry.js';

import { answerFor, answerMarkup, answerText } from './answer.js';
import { gapsCard, identifyCard, optionsCard, reviewCard, textsCard } from './cards.js';
import { exampleFill } from './sample-texts.js';
import { prototypeNote, prototypeOnly } from './prototype-only.js';
import { chartMarkup, CHART_TYPES } from '../core/chart.js';
import { CHART_PRESETS } from '../core/chart-presets.js';

export const UI_URI = 'ui://zds/preview.html';
export const UI_MIME = 'text/html;profile=mcp-app';

const dist = (/** @type {string} */ file) => new URL(`../../dist/${file}`, import.meta.url);
const read = (/** @type {string} */ file) => readFileSync(dist(file), 'utf8');

const INPUT = {
	type: 'object',
	properties: {
		ask: {
			type: 'string',
			description:
				'Frage der Person nach einem Baustein in ihren Worten, z. B. „Haben wir einen kleinen runden Button?“: zeigt eine Antwortkarte (ja / teilweise / nein, Bausteine gerendert, Zweck, Figma-Link). Allein, ohne template, slug oder html.'
		},
		template: {
			type: 'string',
			description:
				'Am schnellsten für eine Seite: Name der Vorlage (zds_template), dazu fill. Den Bauplan nicht abschreiben.'
		},
		fill: {
			type: 'object',
			description:
				'Mit template oder plan: Platzhalter → Text, z. B. {"[Titel]": "Der rote Punkt", "[Anriss]": ["erster", "zweiter"]}. Eine Liste füllt die Stellen der Reihe nach; Zahlen bleiben Zahlen.'
		},
		plan: {
			type: 'array',
			description:
				'Nur wenn sich der Aufbau ändert: Bauplan aus zds_template (plan true), geändert. Sonst template und fill. Wird vor dem Rendern geprüft (Befunde plan/…): Kinder nur in Stellen, die sie nehmen (allowed: children), Atome ohne Kinder.'
		},
		chart: {
			type: 'object',
			description:
				'Für Datengrafiken (Sitzverteilung, Anteile, Rangliste, Ergebnis) statt eigenem Markup: { type: "hemicycle" | "stacked" | "ranked", title, note, source, unit, majority, start, end, data: [{ name, value, highlight }] }. Der Server baut Geometrie und Markup aus Tokens; nur die Daten schreiben. Mit echten Zahlen fertig: { preset: "bundestag-21" } (auch bundestag-20), dazu nach Wunsch type und highlight: ["SPD"]. Für Fassungen je eine chart in variants.',
			properties: {
				preset: { type: 'string', enum: Object.keys(CHART_PRESETS) },
				type: { type: 'string', enum: CHART_TYPES },
				data: { type: 'array', items: { type: 'object' } }
			}
		},
		css: {
			type: 'string',
			description:
				'Mit variants aus html: CSS, das alle Fassungen teilen, nur einmal schreiben (ohne <style>). Wird jeder Fassung vorangestellt.'
		},
		slug: { type: 'string', description: 'Statt plan: eine Komponente, z. B. button' },
		values: { type: 'object', description: 'Eigenschaften der Komponente, wie bei zds_render' },
		children: {
			description: 'Inhalt für Behälter, wie bei zds_render',
			anyOf: [{ type: 'array' }, { type: 'object' }]
		},
		html: {
			type: 'string',
			description:
				'Statt plan oder slug: fertiges Markup, etwa ein Entwurf aus zds_imagine (mit data-zds-draft). Für echte Interaktion: <details> klappt auf, data-zds-show="x" an Knopf oder Radio zeigt das Geschwister mit data-zds-panel="x" (Tabs, Filter). Formulare prüfen beim Absenden wie echt (required, type="email", minlength, pattern) und zeigen den Fehlerzustand der Bausteine; eigener Fehlertext per data-zds-error am Feld. Gesendet wird nie.'
		},
		variants: {
			type: 'array',
			description:
				'Mehrere Fassungen zum Durchklicken, je { name, note, template + fill | plan | slug | html }; mit template/plan/slug oben genügt je Fassung fill bzw. values (ein Aufbau, mehrere Datensätze). Für Entwürfe aus zds_imagine: drei bis fünf deutlich verschiedene Ansätze, nicht Farbvarianten. Die Person wählt im Bild, ihre Wahl kommt als Nachricht zurück.',
			items: {
				type: 'object',
				properties: {
					name: { type: 'string', description: 'Kurzer Name, z. B. „Band“' },
					note: { type: 'string', description: 'Ein Satz: was diese Fassung anders macht' },
					template: { type: 'string' },
					state: { type: 'string', description: 'Zustand der Vorlage' },
					fill: { type: 'object' },
					chart: { type: 'object' },
					plan: { type: 'array' },
					slug: { type: 'string' },
					values: { type: 'object' },
					children: { anyOf: [{ type: 'array' }, { type: 'object' }] },
					html: { type: 'string' },
					links: { type: 'array', items: { type: 'object' } }
				}
			}
		},
		states: {
			type: 'boolean',
			description:
				'Mit slug: alle Varianten und Zustände der Komponente als Matrix (Ruhe, Hover, Fokus, Disabled …), umschaltbar hell und dunkel. Nimm das, wenn die Person nach Zuständen oder Varianten fragt, nicht variants. Mit template: alle Zustände einer Vorlage mit Vertrag als Fassungen (contact-form: leer, Fehler, wird gesendet, gesendet).'
		},
		contract: {
			type: 'string',
			description:
				'Mit plan: Name der Vorlage, deren Vertrag der geänderte Plan halten muss (Stellen, Anzahl, Reihenfolge), z. B. contact-form. Mit template gilt ihr Vertrag von selbst.'
		},
		state: {
			type: 'string',
			description:
				'Mit template: ein Zustand der Vorlage (contract.states aus zds_template), z. B. error. Auch je Fassung in variants.'
		},
		figma: {
			description:
				'Abgleich mit Figma in der Vorschau. Mit slug: true nimmt die Figma-Momentaufnahme des Bausteins (Varianten, Zustände, Werte). Für andere Frames ein Objekt { name, node, url, targets: [{ selector, label, values: { padding: [oben, rechts, unten, links], gap, radius, fontSize, fontWeight, height, background, color }, tokens: { background: "background-10", … }, image: "data:image/png;base64,…" (optional, aus get_screenshot) }] } mit Werten aus dem Figma-MCP (get_design_context, get_variable_defs). Mit Bild (oder aus der Momentaufnahme) zeigt die Vorschau Figma und Code nebeneinander und übereinander mit Schieberegler. Die Vorschau misst die Seite und zeigt die Abweichungen; die Person entscheidet je Wert, ob Figma oder Code gilt.',
			anyOf: [{ type: 'boolean' }, { type: 'object' }]
		},
		identify: {
			type: 'object',
			description:
				'Was ist das? Du hast auf einem Bild einen Baustein erkannt: { slug, variant } zeigt ihn als Karte mit Stand, Zweck und Figma.',
			properties: { slug: { type: 'string' }, variant: { type: 'string' } }
		},
		review: {
			type: 'object',
			description:
				'Passt ein Entwurf (Bild, Figma-Frame) zum System? { parts: Namen der Teile, die du siehst, values: [{ kind: space | fontsize | radius | color, value, where }] }. Zeigt: aus dem System, weicht ab (mit nächster Stufe), fehlt.',
			properties: {
				parts: { type: 'array', items: { type: 'string' } },
				values: { type: 'array', items: { type: 'object' } }
			}
		},
		texts: {
			type: 'array',
			description:
				'Texte prüfen: Beschriftungen gegen die Wording-Regeln der Bausteine lesen (zds_component), dann [{ where, now, better, why }] als Karte zeigen.',
			items: { type: 'object' }
		},
		options: {
			type: 'array',
			description:
				'Mehrere Wege zur Wahl als Karte statt als Liste im Text: [{ title, text, cost }]; dazu lead (was belegt ist) und note.',
			items: { type: 'object' }
		},
		lead: { type: 'string', description: 'Mit options: ein Satz davor, was im System belegt ist' },
		note: { type: 'string', description: 'Mit options: ein Satz darunter, etwa wer entscheidet' },
		gaps: {
			type: 'boolean',
			description: 'true: Rangliste der gemeldeten Lücken (zds-luecken.md), häufigste zuerst'
		},
		flow: {
			type: 'boolean',
			description:
				'Mit variants: die Fassungen sind Seiten einer Strecke (Prototyp). Je Seite links: [{ text: sichtbarer Text des Links oder Knopfs, to: Name der Zielseite }]; ein Klick darauf wechselt die Seite. Ein Absende-Knopf wechselt erst, wenn sein Formular die Prüfung besteht.'
		},
		draft: {
			type: 'string',
			description:
				'Name eines neuen Musters, das es im Designsystem nicht gibt (etwa „Liveblog-Zusammenfassung“), auch wenn es aus vorhandenen Bausteinen gebaut ist: Die Vorschau zeigt es mit dem Etikett „Entwurf“, die Prüfung meldet es als Entwurf.'
		},
		context: {
			description:
				'Wo das Element steht: "article" zeigt es oben im Artikeltext, in Breite und Abständen des Artikels; mit { page: "article", kicker, title } passend überschrieben. Für alles, was „im Artikel“, „über dem Text“ o. ä. stehen soll.',
			anyOf: [
				{ type: 'string', enum: ['article'] },
				{
					type: 'object',
					properties: {
						page: { type: 'string', enum: ['article'] },
						kicker: { type: 'string' },
						title: { type: 'string' }
					}
				}
			]
		},
		tool: {
			type: 'string',
			enum: ['check', 'a11y', 'stress', 'measure'],
			description:
				'Öffnet die Vorschau gleich mit einem Werkzeug, etwa a11y: Lesereihenfolge und gemessener Kontrast an jedem Text.'
		},
		overview: {
			type: 'boolean',
			description:
				'Mit variants: false startet in der Einzelansicht statt mit allen Fassungen nebeneinander (mit context automatisch).'
		},
		examples: {
			type: 'boolean',
			description:
				'Mit template oder plan: Platzhalter, die fill nicht füllt, bekommen erfundene, echt wirkende Beispieltexte (für Prototyp und Präsentation)'
		},
		width: {
			type: 'number',
			enum: [320, 768, 1280],
			description: 'Breite, in der Seiten zuerst erscheinen; 320 für Handy und App'
		},
		title: { type: 'string', description: 'Kurzer Titel über der Vorschau' }
	},
	required: []
};

/**
 * Bauplan so weit bauen, wie er gültig ist. Halbfertige Einträge (beim Mitschreiben) fallen weg,
 * statt die ganze Vorschau scheitern zu lassen.
 * @param {any[]} plan
 * @returns {any[]}
 */
export function tolerantPlan(plan) {
	/** @param {any} children */
	const cleanChildren = (children) => {
		if (Array.isArray(children)) return tolerantPlan(children);
		if (children && typeof children === 'object')
			return Object.fromEntries(
				Object.entries(children).map(([slot, list]) => [
					slot,
					Array.isArray(list) ? tolerantPlan(list) : []
				])
			);
		return undefined;
	};
	/** @type {any[]} */
	const out = [];
	for (const item of Array.isArray(plan) ? plan : []) {
		if (typeof item === 'string') {
			out.push(item);
			continue;
		}
		if (!item || typeof item.slug !== 'string') continue;
		const clean = {
			slug: item.slug,
			values: item.values && typeof item.values === 'object' ? item.values : {},
			...(item.children ? { children: cleanChildren(item.children) } : {})
		};
		try {
			api.render(clean.slug, clean.values, { children: clean.children });
			out.push(clean);
		} catch {
			// noch nicht fertig geschrieben oder ungültig: weglassen
		}
	}
	return out;
}

/**
 * Markup und Icons für die Vorschau.
 * @param {{ plan?: any[], slug?: string, values?: object, children?: any, html?: string }} args
 * @param {{ tolerant?: boolean }} [opts]
 */
export function previewMarkup(args, { tolerant = false } = {}) {
	let html = '';
	/** @type {ReturnType<typeof api.checkPlan>['findings']} */
	let planFindings = [];
	let plan =
		typeof args.template === 'string' && args.template
			? fillPlan(api.templatePlan(args.template, { state: args.state }), args.fill)
			: Array.isArray(args.plan) && args.fill
				? fillPlan(args.plan, args.fill)
				: args.plan;
	// Vorlage im Format v2: Der Bauplan muss ihren Vertrag halten (Stellen, Anzahl, Reihenfolge).
	// Mit eigenem plan nennt contract die Vorlage, deren Vertrag gilt.
	const contractName = typeof args.contract === 'string' ? args.contract : args.template;
	const contract =
		typeof contractName === 'string'
			? api.listTemplates().find((t) => t.name === contractName)?.contract
			: undefined;
	if (Array.isArray(plan)) {
		// Beispieltexte für alles, was noch Platzhalter ist (eigene Texte aus fill bleiben)
		if (args.examples === true) plan = fillPlan(plan, exampleFill(plan));
		plan = solidHeader(plan);
	}
	/**
	 * Bauplan vor dem Rendern prüfen (checkPlan): Befunde kommen zu denen der Vorschau. Gerendert wird
	 * trotzdem, ohne die Teile, an denen render abbräche; nur ein unbekannter Baustein bricht ab.
	 * @param {any[]} nodes @param {{ skip?: string[] }} [opts]
	 */
	const checked = (nodes, { skip = [] } = {}) => {
		const result = api.checkPlan(nodes);
		planFindings = result.findings.filter((f) => !skip.includes(f.rule));
		const unknown = planFindings.filter((f) => f.rule === 'plan/unknown-component');
		if (unknown.length)
			throw new api.ZdsError(
				'ERR_UNKNOWN_COMPONENT',
				unknown.map((f) => f.message).join(' '),
				unknown.map((f) => ({ name: f.slug, reason: f.suggestion }))
			);
		return result.ok ? nodes : api.renderablePlan(nodes);
	};
	if (args.chart && typeof args.chart === 'object') html = chartMarkup(args.chart);
	else if (typeof args.html === 'string') html = args.html;
	else if (Array.isArray(plan))
		html = api.renderPlan(tolerant ? tolerantPlan(plan) : checked(plan));
	else if (args.slug) {
		const node = { slug: args.slug, values: args.values ?? {}, children: args.children };
		// Eine einzelne Komponente zeigt ihre Vorgaben mit Absicht: kein Befund für fehlende Werte.
		const [item] = tolerant
			? tolerantPlan([node])
			: args.children
				? checked([node], { skip: ['plan/missing-value'] })
				: [node];
		if (item)
			html = api.render(item.slug, item.values ?? {}, {
				children: withSlides(item.children) ?? sampleSlides(item.slug, item.values)
			});
	} else if (!tolerant)
		throw new api.ZdsError(
			'ERR_NO_INPUT',
			'zds_preview braucht template mit fill, plan (Bauplan), slug (Komponente), html (Entwurf) oder variants.'
		);
	if (contract && Array.isArray(plan))
		planFindings = [
			...planFindings,
			.../** @type {any[]} */ (
				api.checkContract(contract, plan, { state: args.state, template: contractName })
			)
		];
	html = inContext(asDraft(html, args.draft), args.context);
	const names = [...new Set([...html.matchAll(/href="#svg-([\w-]+)"/g)].map((m) => m[1]))];
	return {
		html,
		sprite: names.length ? api.iconSprite({ names }) : '',
		// Im Format von api.check (rule, level, line, message, suggestion); line 1, der Pfad steht in message.
		planFindings: planFindings.map(({ rule, level, line, message, suggestion }) => ({
			rule,
			level,
			line,
			message,
			suggestion
		}))
	};
}

/**
 * Neues Muster, auch aus vorhandenen Bausteinen: in eine Hülle mit data-zds-draft (englischer Name in
 * Kleinbuchstaben mit Bindestrich und class z-<name>), damit Prüfung und Vorschau es als Entwurf führen.
 * @param {string} html @param {unknown} name
 */
function asDraft(html, name) {
	if (typeof name !== 'string' || !name.trim() || /data-zds-draft/.test(html)) return html;
	const slug =
		name
			.toLowerCase()
			.replace(/ä/g, 'ae')
			.replace(/ö/g, 'oe')
			.replace(/ü/g, 'ue')
			.replace(/ß/g, 'ss')
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '') || 'entwurf';
	return `<div class="z-${slug}" data-zds-draft="${slug}" aria-label="${name.replace(/"/g, '&quot;')}">${html}</div>`;
}

/**
 * Element an seinem Platz zeigen: context "article" setzt es oben in den Artikeltext einer Artikelseite
 * (Vorlage article, Kopf ohne Aufmacherbild, Beispieltexte für den Rest).
 * @param {string} html @param {unknown} context
 */
function inContext(html, context) {
	const ctx = typeof context === 'string' ? { page: context } : /** @type {any} */ (context);
	if (!ctx || ctx.page !== 'article' || /class="[^"]*\bz-page\b/.test(html)) return html;
	const walk = (/** @type {any} */ n) => {
		if (!n || typeof n !== 'object') return n;
		if (Array.isArray(n)) return n.filter((c) => c?.slug !== 'topicbox').map(walk);
		const out = { ...n, values: { ...(n.values ?? {}) } };
		if (out.slug === 'header') out.values.transparent = false;
		if (out.slug === 'article-header')
			Object.assign(out.values, {
				layout: 'default',
				image: false,
				date: 'Heute, 9:42 Uhr',
				...(ctx.kicker ? { kicker: String(ctx.kicker) } : {}),
				...(ctx.title ? { title: String(ctx.title) } : {})
			});
		if (out.children)
			out.children = Array.isArray(out.children)
				? walk(out.children)
				: Object.fromEntries(Object.entries(out.children).map(([k, v]) => [k, walk(v)]));
		return out;
	};
	let plan = walk(api.templatePlan('article'));
	plan = fillPlan(plan, exampleFill(plan));
	const page = api.renderPlan(plan);
	const body = '<div class="z-article__body">';
	const at = page.indexOf(body);
	return at < 0 ? html : page.slice(0, at + body.length) + html + page.slice(at + body.length);
}

/**
 * Ein durchsichtiger Seitenkopf liegt nur über einem großen Aufmacherbild (Artikelkopf fullwidth).
 * Fehlt das Bild, liefe der Inhalt darunter durch den Kopf: dann ist er normal.
 * @param {any[]} plan
 */
function solidHeader(plan) {
	const json = JSON.stringify(plan);
	if (!/"transparent":true/.test(json) || /"layout":"fullwidth"/.test(json)) return plan;
	const walk = (/** @type {any} */ n) => {
		if (Array.isArray(n)) return n.map(walk);
		if (!n || typeof n !== 'object') return n;
		const out = { ...n };
		if (out.slug === 'header' && out.values?.transparent)
			out.values = { ...out.values, transparent: false };
		if (out.children)
			out.children = Array.isArray(out.children)
				? out.children.map(walk)
				: Object.fromEntries(Object.entries(out.children).map(([k, v]) => [k, walk(v)]));
		return out;
	};
	return walk(plan);
}

/**
 * Dasselbe für Karussells weiter innen, etwa in einer Section: leere bekommen Beispiel-Folien.
 * @param {any} children
 * @returns {any}
 */
function withSlides(children) {
	if (Array.isArray(children))
		return children.map((n) =>
			n && typeof n === 'object' && typeof n.slug === 'string'
				? { ...n, children: withSlides(n.children) ?? sampleSlides(n.slug, n.values) }
				: n
		);
	if (children && typeof children === 'object' && !children.slug)
		return Object.fromEntries(Object.entries(children).map(([k, v]) => [k, withSlides(v)]));
	return children;
}

/**
 * Ein Karussell ohne Folien zeigt nur seine zwei Knöpfe, rechts in einer leeren Fläche. In der
 * Vorschau bekommt es deshalb Folien wie auf den Seiten-Vorlagen: die Folie, die dort in derselben
 * Variante steht, sonst die des Standard-Karussells. Mit eigenen Kindern bleibt alles, wie es ist.
 * @param {string} slug
 * @param {any} [values]
 * @returns {any[] | undefined}
 */
export function sampleSlides(slug, values) {
	if (slug !== 'carousel') return undefined;
	const { carousels } = api.layoutDecisions();
	const variant = String(values?.variant ?? 'default');
	const fact =
		carousels.find((c) => c.vars.includes(`variant=${variant}`)) ??
		carousels.find((c) => !c.vars.length);
	if (!fact) return undefined;
	const [slide, ...vars] = fact.slide.split(' ');
	const slideValues = Object.fromEntries(
		vars.map((v) => {
			const at = v.indexOf('=');
			return at < 0 ? [v, true] : [v.slice(0, at), v.slice(at + 1)];
		})
	);
	return Array.from({ length: Math.max(3, fact.count) }, () => ({
		slug: slide,
		values: slideValues
	}));
}

/**
 * Platzhalter einer Vorlage füllen, ohne dass der Agent den ganzen Bauplan abschreibt. fill ordnet
 * jedem Platzhalter (etwa „[Anriss]“) einen Text zu; eine Liste füllt die Stellen der Reihe nach,
 * in der Reihenfolge des Bauplans. Stellen ohne Text bleiben Platzhalter, zds_check meldet sie.
 * Steht ein Platzhalter allein in einem Wert und der Text ist eine Zahl oder true/false, wird der
 * Wert zur Zahl oder zum Wahrheitswert (etwa commentCount).
 * @param {any[]} plan
 * @param {Record<string, unknown>} [fill]
 */
export function fillPlan(plan, fill) {
	if (!fill || typeof fill !== 'object') return plan;
	const keys = Object.keys(fill)
		.filter(Boolean)
		.sort((a, b) => b.length - a.length);
	if (!keys.length) return plan;
	/** @type {Record<string, number>} */
	const seen = {};
	const next = (/** @type {string} */ k) => {
		const v = fill[k];
		const n = (seen[k] = (seen[k] ?? -1) + 1);
		return Array.isArray(v) ? v[n] : v;
	};
	const pattern = new RegExp(
		keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'),
		'g'
	);
	/** @returns {any} */
	const walk = (/** @type {any} */ x) => {
		if (typeof x === 'string') {
			if (keys.includes(x)) {
				const v = next(x);
				if (v === undefined || v === null) return x;
				return typeof v === 'number' || typeof v === 'boolean' ? v : String(v);
			}
			return x.replace(pattern, (m) => {
				const v = next(m);
				return v === undefined || v === null ? m : String(v);
			});
		}
		if (Array.isArray(x)) return x.map(walk);
		if (x && typeof x === 'object')
			return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v)]));
		return x;
	};
	return walk(plan);
}

/** Aussehen der Matrix in der Vorschau (Komponenten-Modus). */
const MATRIX_CSS = `
body.zds-stage{background:var(--z-ds-color-background-0);color:var(--z-ds-color-text-100)}
html.zds-on-card,html.zds-on-card body.zds-stage{background:transparent!important}
html:has(.zds-piece),body:has(.zds-piece){background:transparent!important}
/* Einzelne Komponente: mittig, oben und unten je 56 (Platz für den schwebenden Chip, 8 + 32 + 16), ohne eigene Außenabstände */
.zds-solo{display:flex;justify-content:center;align-items:center;box-sizing:border-box;padding:56px 24px}
.zds-solo>*{margin-block:0}
.zds-solo--fill>*{flex:1 1 auto;min-width:0}
.zds-solo{justify-content:safe center}
.zds-solo>:has(.z-carousel,[class*="scroll-container"]){flex:1 1 auto;min-width:0}
.zds-solo .z-notification{position:relative;inset:auto;margin:0 auto}
html{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}
[data-zds-panel][hidden]{display:none!important}
[data-zds-changed]{outline:2px solid #0d99ff;outline-offset:2px;border-radius:2px}
@media (prefers-reduced-motion:no-preference){[data-zds-changed]{animation:zds-changed 1.4s ease-out both}@keyframes zds-changed{0%,60%{outline-color:#0d99ff}100%{outline-color:transparent}}}
.z-notification[popover]:popover-open{top:calc(var(--zds-vp-top,0px) + var(--zds-vp-h,100vh) - var(--z-ds-space-16));bottom:auto;translate:0 -100%}
.z-notification--top[popover]:popover-open,.z-notification--top-right[popover]:popover-open{top:calc(var(--zds-vp-top,0px) + var(--z-ds-space-16));translate:none}
.zds-piece{box-sizing:border-box;max-width:720px;margin:16px auto 0;padding:24px;color:var(--z-ds-color-text-100)}
@media (max-width:760px){.zds-piece{margin:0;padding:16px}}
.zds-piece__tag{display:inline-block;margin:0 0 20px;padding:4px 10px;border-radius:999px;background:color-mix(in srgb,var(--z-ds-color-text-100) 7%,transparent);color:var(--z-ds-color-text-70);font:500 12px/16px ui-sans-serif,system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif}
.zds-piece--draft [data-zds-draft]{outline:none}
.zds-piece--draft [data-zds-draft]::before{content:none}
.zds-matrix{padding:56px 20px 40px;overflow-x:auto}
.zds-matrix table{border-collapse:separate;border-spacing:0;margin:0 auto}
.zds-matrix th{font:400 14px/20px ui-sans-serif,system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:var(--z-ds-color-text-55);text-align:left;padding:0 16px 16px 0;white-space:nowrap}
.zds-matrix tbody th{padding:0 16px 0 0;vertical-align:middle}
.zds-matrix td:has(>div,>section,>article,>details,>nav,>form,>ul,>figure,>aside){min-width:280px}
.zds-matrix td{padding:16px 16px 16px 0;border-top:1px solid var(--z-ds-color-border-70);vertical-align:middle}
.zds-matrix .zds-matrix__missing{font:400 14px/20px ui-sans-serif,system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:var(--z-ds-color-text-55);border:1px dashed var(--z-ds-color-border-100);border-radius:2px;padding:8px 12px;white-space:nowrap}
.zds-matrix--blocks{padding:56px 24px 56px;overflow:visible}
.zds-matrix__group+.zds-matrix__group{margin-top:40px;padding-top:32px;border-top:1px solid var(--z-ds-color-border-70)}
.zds-matrix__title{margin:0 0 24px;font:600 15px/20px ui-sans-serif,system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:var(--z-ds-color-text-100)}
.zds-matrix__grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));gap:32px 40px;align-items:start}
.zds-matrix__cell{margin:0;min-width:0}
.zds-matrix__cell figcaption{margin:0 0 12px;padding-bottom:8px;border-bottom:1px solid var(--z-ds-color-border-70);font:400 13px/18px ui-sans-serif,system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:var(--z-ds-color-text-55)}
.zds-matrix__note{max-width:560px;margin:16px auto 0;font:400 14px/20px ui-sans-serif,system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:var(--z-ds-color-text-55)}`;

/**
 * Varianten und Zustände einer Komponente als Tabelle: Zeilen sind die Varianten, Spalten die
 * Zustände aus der Definition (erzwungen über zds-forced-states.css). Fehlende Zustände stehen als
 * Lücke da, statt zu verschwinden.
 * @param {string} slug
 * @param {object} [values]
 */
export function statesMarkup(slug, values = {}) {
	const m = api.variantMatrix(slug, values);
	const esc = (/** @type {string} */ t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
	const missing = m.missing ?? [];
	const head = m.columns.map((c) => c.label);
	const rows = m.rows
		.map(
			(r) =>
				`<tr><th scope="row">${esc(r.label)}</th>${r.cells.map((c) => `<td>${c}</td>`).join('')}</tr>`
		)
		.join('\n');
	const cellList = m.rows.flatMap((r) => r.cells);
	const cells = cellList.join('\n');
	const wide = cellList.some((c) =>
		/^\s*<(div|section|article|details|nav|form|ul|figure|aside)\b/.test(c)
	);
	const noteHtml = missing.length
		? `<p class="zds-matrix__note">Nicht umgesetzt: ${missing.map((x) => esc(`${x.label}${x.note ? ` (${x.note})` : ''}`)).join(' / ')}</p>`
		: '';
	return {
		// Breite Bausteine (Accordion, Teaser …) stehen je Zustand als eigener Block und brechen um;
		// kleine (Button, Tag) bleiben eine Tabelle, weil man sie dort auf einen Blick vergleicht.
		html: wide
			? `<div class="zds-matrix zds-matrix--blocks">${m.rows
					.map(
						(r) =>
							`<section class="zds-matrix__group">${m.rows.length > 1 ? `<h3 class="zds-matrix__title">${esc(r.label)}</h3>` : ''}<div class="zds-matrix__grid">${r.cells
								.map(
									(c, i) =>
										`<figure class="zds-matrix__cell"><figcaption>${esc(head[i] ?? '')}</figcaption>${c}</figure>`
								)
								.join('')}</div></section>`
					)
					.join('\n')}${noteHtml}</div>`
			: `<div class="zds-matrix"><table><thead><tr><th></th>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>${noteHtml}</div>`,
		cells,
		cellList,
		matrix: {
			columns: m.columns.map((c) => c.label),
			rows: m.rows.map((r) => r.label),
			missing: missing.map((x) => x.label)
		}
	};
}

/**
 * Benutzte Bausteine, aus dem Markup gezählt (wie zds_usage): darunter in der Vorschau angezeigt,
 * damit man sieht, was aus dem System kommt und was nicht. Knapp, nur was die Anzeige braucht.
 * @param {string} html
 */
export function usageSummary(html) {
	const u = api.usage(html);
	return {
		components: u.components.map((c) => ({
			slug: c.slug,
			name: c.name,
			count: c.count,
			total: c.total,
			parts: c.parts,
			variants: c.variants
		})),
		blocks: u.blocks,
		plain: u.plain,
		drafts: u.drafts.map((d) => ({ name: d.name, count: d.count })),
		gaps: u.gaps
	};
}

/**
 * Befunde an die Stelle im Markup heften: Das erste Element, das in der Zeile des Befunds beginnt
 * (sonst das letzte davor), bekommt data-zds-f mit den Nummern der Befunde. So kann die Vorschau
 * eine Nadel an das Element setzen, ohne Zeilen und DOM ineinander umzurechnen.
 * @param {string} html
 * @param {{ line?: number }[]} findings
 */
export function markFindings(html, findings) {
	if (!findings?.length) return html;
	const lines = html.split('\n');
	/** @type {Map<string, { line: number, index: number, ids: number[] }>} */
	const at = new Map();
	const open = /<([a-zA-Z][\w-]*)(?=[\s>/])/g;
	findings.forEach((f, i) => {
		const start = Math.min(Math.max(1, f.line ?? 1), lines.length) - 1;
		// Werte aus der Meldung (13px, #f5f0e6, „kennzahl“): Steht die Zeile voller Tags, gewinnt das Tag,
		// das den Wert trägt. Sonst das erste Tag der Zeile.
		const needles = [
			...String(f.message ?? '').matchAll(/#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?px\b|„([^“]+)“/g)
		].map((x) => (x[1] ?? x[0]).toLowerCase());
		for (let l = start; l >= 0; l--) {
			const matches = [...lines[l].matchAll(open)];
			if (!matches.length) continue;
			const tagText = (/** @type {RegExpMatchArray} */ x) =>
				lines[l].slice(x.index, lines[l].indexOf('>', x.index ?? 0) + 1).toLowerCase();
			const byValue =
				l === start && needles.length
					? matches.find((x) => needles.some((n) => tagText(x).includes(n)))
					: undefined;
			const m = byValue ?? (l === start ? matches[0] : matches.at(-1));
			if (!m || m.index === undefined) continue;
			const key = `${l}:${m.index}`;
			const hit = at.get(key) ?? { line: l, index: m.index + m[0].length, ids: [] };
			hit.ids.push(i);
			at.set(key, hit);
			return;
		}
	});
	// Von hinten einsetzen, damit die Stellen davor gültig bleiben
	for (const hit of [...at.values()].sort((a, b) => b.line - a.line || b.index - a.index)) {
		const s = lines[hit.line];
		lines[hit.line] =
			`${s.slice(0, hit.index)} data-zds-f="${hit.ids.join(' ')}"${s.slice(hit.index)}`;
	}
	return lines.join('\n');
}

/** Figma-Namen der Variablen („Text/100“) als Kurzname des Tokens (text-100). */
const figmaToken = (/** @type {string|undefined} */ t) =>
	t
		? String(t)
				.toLowerCase()
				.replace(/\s*\/\s*/g, '-')
				.replace(/\s+/g, '-')
		: undefined;

/**
 * Figma-Angaben für die Vorschau: aus der Momentaufnahme des Bausteins (figma: true mit slug) oder so,
 * wie der Agent sie aus dem Figma-MCP mitgibt. Gemessen und verglichen wird in der Vorschau.
 * @param {any} args
 */
export function figmaPreview(args) {
	const f = args.figma;
	if (!f) return null;
	if (f && typeof f === 'object' && Array.isArray(f.targets))
		return {
			source: 'mcp',
			name: String(f.name ?? 'Figma'),
			node: f.node ? String(f.node) : '',
			url: f.url ? String(f.url) : '',
			fetchedAt: '',
			targets: f.targets
				.filter((/** @type {any} */ t) => t && typeof t.selector === 'string')
				.map((/** @type {any} */ t) => ({
					selector: t.selector,
					label: String(t.label ?? t.selector),
					values: t.values && typeof t.values === 'object' ? t.values : {},
					tokens: t.tokens && typeof t.tokens === 'object' ? t.tokens : {},
					...(pictureFrom(t.image) ? { picture: pictureFrom(t.image) } : {})
				})),
			structure: []
		};
	if (!args.slug) return null;
	const e = COMPONENTS.get(args.slug);
	if (!e) return null;
	let info;
	try {
		info = api.figma(args.slug);
	} catch {
		return {
			source: 'none',
			name: e.def.name,
			node: '',
			url: '',
			fetchedAt: '',
			targets: [],
			structure: [],
			note: `${e.def.name} hat kein Figma-Gegenstück.`
		};
	}
	if (!info.diff)
		return {
			source: 'none',
			name: e.def.name,
			node: '',
			url: info.url ?? '',
			fetchedAt: '',
			targets: [],
			structure: [],
			note: 'Keine Figma-Momentaufnahme im Paket (npm run figma:pull).'
		};
	const values = /** @type {Record<string, any>} */ (args.values ?? {});
	const defaults = Object.fromEntries(
		Object.entries(e.def.props ?? {}).map(([k, p]) => [k, /** @type {any} */ (p).default])
	);
	const firstState = Object.keys(e.def.states ?? {})[0];
	const variant =
		info.diff.variants.find(
			(/** @type {any} */ v) =>
				v.code &&
				v.code.state === firstState &&
				Object.entries(v.code.values).every(([k, x]) => (values[k] ?? defaults[k]) === x)
		) ?? info.diff.variants.find((/** @type {any} */ v) => v.code && v.code.state === firstState);
	/** @type {any[]} */
	const targets = [];
	if (variant) {
		const fill = variant.fill;
		const label = variant.label;
		// Bild der Figma-Fassung für den Vergleich: das PNG aus figma:pull, sonst aus den Figma-Daten
		// nachgestellt (Größe, Innenabstand, Rundung, Farben, Schrift); die Vorschau zeigt es neben
		// oder über dem gerenderten Element.
		const snapVariant = info.snapshot?.variants?.find(
			(/** @type {any} */ v) => v.name === variant.name
		);
		let png = '';
		try {
			if (snapVariant?.image)
				png = `data:image/png;base64,${readFileSync(new URL(snapVariant.image, `file://${api.entry(args.slug).dir}/`)).toString('base64')}`;
		} catch {}
		const text = String(values.label ?? defaults.label ?? e.def.name);
		const picture = {
			kind: png ? 'png' : 'drawn',
			...(png ? { src: png } : {}),
			w: variant.w,
			h: variant.h,
			draw: {
				pad: variant.pad ?? [0, 0, 0, 0],
				gap: variant.gap ?? 0,
				radius: variant.radius ?? 0,
				bg: fill?.hex ?? 'transparent',
				color: label?.hex ?? '#252525',
				size: label?.size ?? 16,
				weight: label?.weight ?? 400,
				text
			}
		};
		targets.push({
			picture,
			selector: `.${e.def.root}`,
			label: `${e.def.name} · ${variant.name}`,
			values: {
				...(variant.pad ? { padding: variant.pad } : {}),
				...(variant.gap !== null && variant.gap !== undefined ? { gap: variant.gap } : {}),
				radius: variant.radius ?? 0,
				height: variant.h,
				...(fill?.hex ? { background: fill.hex } : {}),
				...(label?.hex ? { color: label.hex } : {}),
				...(label?.size ? { fontSize: label.size } : {}),
				...(label?.weight ? { fontWeight: label.weight } : {})
			},
			tokens: {
				...(fill?.token ? { background: figmaToken(fill.token) } : {}),
				...(label?.token ? { color: figmaToken(label.token) } : {})
			}
		});
	}
	const label = (/** @type {string} */ s) =>
		({
			'nur-figma': 'nur in Figma',
			'nur-code': 'nur im Code',
			fehlt: 'fehlt',
			abweichend: 'weicht ab',
			weder: 'weder noch'
		})[s] ?? s;
	const structure = [
		...info.diff.states
			.filter((/** @type {any} */ s) => s.status === 'nur-figma' || s.status === 'weder')
			.map((/** @type {any} */ s) => ({
				kind: 'state',
				label: `Zustand ${s.label}`,
				figma: s.figma ? 'vorhanden' : 'fehlt',
				code: s.implemented ? 'umgesetzt' : 'fehlt',
				status: label(s.status)
			})),
		...info.diff.props
			.filter((/** @type {any} */ p) => ['fehlt', 'abweichend', 'nur-figma'].includes(p.status))
			.map((/** @type {any} */ p) => ({
				kind: 'prop',
				// Emoji und Pfeile aus Figma-Namen („↪️ Trail Icon“) lesen sich im Bedienfeld wie Symbole
				label: String(p.figma ?? p.code)
					.replace(/[\u2190-\u21ff\u2b00-\u2bff\ufe0f]|[\u{1f000}-\u{1faff}]/gu, '')
					.trim(),
				figma: p.status === 'fehlt' ? 'fehlt' : 'vorhanden',
				code: p.code ? 'vorhanden' : 'fehlt',
				status: label(p.status),
				note:
					p.note ??
					(p.options ?? [])
						.filter((/** @type {any} */ o) => o.status !== 'ok')
						.map((/** @type {any} */ o) => `${o.figma ?? o.code}: ${label(o.status)}`)
						.join(', ')
			}))
	];
	return {
		source: 'snapshot',
		name: info.snapshot?.set?.name ? `${e.def.name} (${info.snapshot.set.name})` : e.def.name,
		node: info.snapshot?.set?.id ?? '',
		url: info.url ?? '',
		fetchedAt: info.snapshot?.fetchedAt ?? '',
		targets,
		structure
	};
}

/**
 * Bild aus dem Figma-MCP (get_screenshot), als data:-Adresse mitgegeben. Nur Bilder, höchstens 600 KB.
 * @param {unknown} src
 */
function pictureFrom(src) {
	if (typeof src !== 'string') return null;
	if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(src) || src.length > 800000)
		return null;
	return { kind: 'mcp', src };
}

/** Werkzeuge der Vorschau, im Format von server.js (run liefert text und data). */
export const PREVIEW_TOOLS = [
	{
		name: 'zds_preview',
		title: 'Vorschau im Chat',
		description:
			'Zeigt im Chat, was entsteht: Seite (template + fill, oder plan), Komponente (slug; states: Varianten × Zustände), Fassungen (variants) oder Prototyp (flow). Prüft selbst wie zds_check, zeigt 320/768/1280 px: zds_render, zds_check und zds_inspect sind dafür nicht nötig. Für Prototypen: width 320, examples (Beispieltexte), im html <details> und data-zds-show/-panel/-count. Wege zur Wahl: options.',
		inputSchema: INPUT,
		_meta: { ui: { resourceUri: UI_URI } },
		run: (/** @type {any} */ args) => {
			// Auskunftskarten: erkannt, abgeglichen, Texte, Lücken (cards.js)
			const card = args.identify
				? identifyCard({ ...args.identify, title: args.title })
				: args.review
					? reviewCard({ ...args.review, title: args.title })
					: Array.isArray(args.texts)
						? textsCard(args.texts, { title: args.title })
						: Array.isArray(args.options)
							? optionsCard(args.options, { title: args.title, lead: args.lead, note: args.note })
							: args.gaps === true
								? gapsCard(
										existsSync('zds-luecken.md') ? readFileSync('zds-luecken.md', 'utf8') : '',
										{
											title: args.title
										}
									)
								: null;
			if (card) {
				const names = [
					...new Set([...card.data.html.matchAll(/href="#svg-([\w-]+)"/g)].map((m) => m[1]))
				];
				return {
					text: card.text,
					data: {
						...card.data,
						html: card.data.html ? prototypeOnly(card.data.html).html : '',
						sprite: names.length ? api.iconSprite({ names }) : ''
					}
				};
			}
			if (typeof args.ask === 'string' && args.ask.trim()) {
				const a = answerFor(args.ask.trim());
				// Gibt es nichts Passendes, ist das eine Auskunft in Worten: keine Karte, nur Text für Claude
				if (a.verdict === 'nein')
					return {
						text: [
							`Keine Karte gezeigt: ${a.headline}`,
							a.items.length ? `Am nächsten: ${a.items.map((i) => i.name).join(', ')}.` : '',
							'Der Person in ein, zwei Sätzen Alltagssprache sagen, dass es das noch nicht gibt, was am nächsten kommt, und anbieten, die Lücke zu melden (zds_gap).'
						]
							.filter(Boolean)
							.join('\n'),
						data: {
							title: args.title ?? 'Antwort',
							html: '',
							findings: [],
							ok: true,
							answer: { verdict: a.verdict, count: a.items.length, textOnly: true }
						}
					};
				const html = answerMarkup(a);
				const names = [...new Set([...html.matchAll(/href="#svg-([\w-]+)"/g)].map((m) => m[1]))];
				return {
					text: answerText(a),
					data: {
						title: args.title ?? 'Antwort',
						html: prototypeOnly(html).html,
						sprite: names.length ? api.iconSprite({ names }) : '',
						findings: [],
						ok: true,
						answer: { verdict: a.verdict, count: a.items.length }
					}
				};
			}
			if (args.slug && args.states) {
				const { html, cells, cellList, matrix } = statesMarkup(args.slug, args.values ?? {});
				const names = [...new Set([...cells.matchAll(/href="#svg-([\w-]+)"/g)].map((m) => m[1]))];
				// Jede Zelle für sich prüfen: Fünf Primary-Knöpfe nebeneinander sind hier Absicht, kein Befund
				const seen = new Set();
				// Zelle für Zelle, nicht Zeile für Zeile: Bausteine mit mehreren Zeilen Markup galten sonst als kaputt
				const findings = cellList
					.flatMap((c) => api.check(c).findings ?? [])
					.filter((f) => !seen.has(f.rule + f.message) && seen.add(f.rule + f.message));
				const result = { ok: !findings.some((f) => f.level === 'error') };
				return {
					text: [
						`Vorschau gezeigt: ${args.title ?? args.slug}, ${matrix.rows.length} Varianten × ${matrix.columns.length} Zustände (${matrix.columns.join(', ')}).`,
						matrix.missing.length ? `Nicht umgesetzt: ${matrix.missing.join(', ')}.` : '',
						findings.length ? `zds_check: ${findings.length} Befunde.` : 'zds_check: keine Befunde.'
					]
						.filter(Boolean)
						.join('\n'),
					data: {
						title: args.title ?? args.slug,
						html: prototypeOnly(html).html,
						sprite: names.length ? api.iconSprite({ names }) : '',
						findings,
						ok: result.ok,
						matrix,
						usage: usageSummary(cells)
					}
				};
			}
			// Vorlage mit Zuständen (Vertrag v2): states true zeigt jeden Zustand als Fassung.
			const stateList =
				args.template && args.states === true && !Array.isArray(args.variants)
					? api.listTemplates().find((t) => t.name === args.template)?.contract
					: undefined;
			if (stateList?.states?.length)
				args = {
					...args,
					variants: stateList.states.map((/** @type {string} */ state) => ({
						name: stateList.stateInfo?.[state]?.label ?? state,
						note: stateList.stateInfo?.[state]?.note ?? '',
						state
					}))
				};
			// Fassungen ohne eigenen Aufbau übernehmen template/plan/slug von oben und bringen nur ihre Daten
			// (fill, values) mit: ein Aufbau, mehrere Datensätze (Idee aus A2UI: Daten getrennt von Struktur)
			const structure = (/** @type {any} */ v) =>
				v && (v.template || v.plan || v.slug || typeof v.html === 'string' || v.chart);
			const list = (
				Array.isArray(args.variants) && args.variants.length ? args.variants : [args]
			).map((/** @type {any} */ v) =>
				v === args
					? v
					: structure(v)
						? { ...v, draft: v.draft ?? args.draft, context: v.context ?? args.context }
						: {
								draft: args.draft,
								context: args.context,
								...v,
								template: args.template,
								plan: args.plan,
								slug: args.slug,
								examples: v.examples ?? args.examples,
								fill: { ...(args.fill ?? {}), ...(v.fill ?? {}) },
								values: { ...(args.values ?? {}), ...(v.values ?? {}) },
								children: v.children ?? args.children
							}
			);
			// Gemeinsames CSS der Fassungen einmal geschrieben, jeder html-Fassung vorangestellt
			const shared =
				typeof args.css === 'string' && args.css.trim()
					? `<style>${args.css.replace(/<\/?style[^>]*>/gi, '')}</style>`
					: '';
			const variants = list.map((/** @type {any} */ v, /** @type {number} */ i) => {
				const built = previewMarkup(
					shared && typeof v.html === 'string' && !v.chart ? { ...v, html: shared + v.html } : v
				);
				const result = api.check(built.html);
				// Prototyp: keine echten Bildadressen und Links (prototype-only.js).
				const shown = prototypeOnly(built.html);
				const { html } = shown;
				const { sprite, planFindings } = built;
				// Befunde zum Bauplan hinter denen des Markups: Sie haben keine Stelle im Markup, die Nummern
				// der Nadeln (markFindings) bleiben so gleich.
				const findings = [...(result.findings ?? []), ...planFindings];
				return {
					replaced: prototypeNote(shown),
					name: String(v.name ?? (list.length > 1 ? `Fassung ${i + 1}` : '')),
					note: String(v.note ?? ''),
					links: (Array.isArray(v.links) ? v.links : [])
						.filter((/** @type {any} */ l) => l && l.text && l.to)
						.map((/** @type {any} */ l) => ({ text: String(l.text), to: String(l.to) })),
					html: markFindings(html, result.findings ?? []),
					sprite,
					findings,
					ok: result.ok && !planFindings.some((f) => f.level === 'error'),
					usage: usageSummary(html)
				};
			});
			const summary = (/** @type {any} */ v) => {
				const count = (/** @type {string} */ level) =>
					v.findings.filter((/** @type {any} */ f) => f.level === level).length;
				// Befunde zum Bauplan zuerst: Sie betreffen den Aufbau, und der Agent ändert den Plan, nicht das Markup.
				const isPlan = (/** @type {any} */ f) => String(f.rule).startsWith('plan/');
				return v.findings.length
					? `zds_check: ${count('error')} Fehler, ${count('warn')} Hinweise. ${[
							...v.findings.filter(isPlan),
							...v.findings.filter((/** @type {any} */ f) => !isPlan(f))
						]
							.slice(0, 5)
							.map((/** @type {any} */ f) =>
								isPlan(f)
									? `${f.rule}: ${f.message} → ${f.suggestion}`
									: `${f.rule} (Zeile ${f.line}): ${f.message}`
							)
							.join(' · ')}`
					: 'zds_check: keine Befunde.';
			};
			// Einzelteile ohne Seitenrahmen (Datengrafik, Entwurf als html): mit Luft und in Lesebreite, nicht randlos
			for (const v of variants)
				if (
					!/class="[^"]*\bz-page\b/.test(v.html) &&
					(args.chart || list.some((/** @type {any} */ x) => x.chart || x.html))
				)
					// Ein Entwurf als eigene Karte: Etikett statt gestrichelter Linie im zweiten Rahmen
					v.html = /data-zds-draft/.test(v.html)
						? `<div class="zds-piece zds-piece--draft"><p class="zds-piece__tag">Entwurf / nicht im Designsystem</p>${v.html}</div>`
						: `<div class="zds-piece">${v.html}</div>`;
			// Nur Komponenten (je ein slug, auch als Fassungen): mittig auf der Bühne, nicht als Seite oben links
			// Mit context steht die Komponente in einer Seite: dann keine Bühne für Einzelteile
			const solo =
				!args.context &&
				list.every(
					(/** @type {any} */ v) => !!v.slug && !v.template && !v.plan && !v.html && !v.chart
				);
			if (solo)
				variants.forEach((v, i) => {
					// Blockbausteine (preview: fill, etwa das Karussell) behalten die volle Breite
					const fill = COMPONENTS.get(list[i].slug)?.def.preview === 'fill';
					v.html = `<div class="zds-solo${fill ? ' zds-solo--fill' : ''}">${v.html}</div>`;
				});
			const [first] = variants;
			const figma = variants.length === 1 ? figmaPreview(args) : null;
			return {
				text: [
					`Vorschau gezeigt${args.title ? `: ${args.title}` : ''}.`,
					...(variants.length > 1
						? [
								args.flow === true
									? `Strecke aus ${variants.length} Seiten: ${variants.map((v) => `${v.name}${v.links.length ? ` (${v.links.map((/** @type {any} */ l) => `„${l.text}“ → ${l.to}`).join(', ')})` : ''}`).join(' / ')}. Die Person klickt sich in der Vorschau durch.`
									: `${variants.length} Fassungen zum Durchklicken. Die Person wählt mit „Damit weiterarbeiten“; ihre Wahl kommt als Nachricht.`,
								...variants.map((v, i) => `${i + 1} ${v.name}: ${summary(v)}`)
							]
						: [summary(first)]),
					first.replaced,
					list.some((/** @type {any} */ v) => v.chart)
						? 'Datengrafik vom Server gebaut (Entwurf data-chart, nur Tokens). Ändern: dieselbe chart mit anderen Daten oder type.'
						: '',
					// Damit der Agent nicht noch einmal rendert, prüft und Bilder macht
					'Geprüft und bei 320, 768 und 1280 px gezeigt; zds_render, zds_check und zds_inspect sind dafür nicht nötig. Eine Datei nur auf Wunsch: zds_render mit demselben template und fill (oder plan) und file.',
					figma
						? figma.targets.length
							? `Figma-Abgleich (${figma.name}${figma.fetchedAt ? `, Stand ${figma.fetchedAt}` : ''}): ${figma.targets.length} ${figma.targets.length === 1 ? 'Element' : 'Elemente'} zum Messen${figma.structure.length ? `, ${figma.structure.length} Unterschiede im Aufbau (${figma.structure.map((/** @type {any} */ x) => `${x.label}: ${x.status}`).join('; ')})` : ''}. Die Person sieht die Abweichungen in der Vorschau und schickt ihre Entscheidung als Nachricht.`
							: `Figma-Abgleich nicht möglich: ${figma.note ?? 'keine Werte'}`
						: '',
					'In der Vorschau: Befunde am Element, Maße, Stresstest (lange Wörter, Höchstlängen, ohne Bilder, leere Listen, Text 200 %). Was die Person dort an Claude schickt, kommt als Nachricht.'
				]
					.filter(Boolean)
					.join('\n'),
				data: {
					title: args.title ?? '',
					html: first.html,
					sprite: first.sprite,
					findings: first.findings,
					ok: first.ok,
					usage: first.usage,
					...(solo ? { single: true } : {}),
					...(figma ? { figma } : {}),
					...(variants.length > 1 ? { variants } : {}),
					...(args.flow === true && variants.length > 1 ? { flow: true } : {}),
					...([320, 768, 1280].includes(args.width) ? { width: args.width } : {}),
					// Element in einer Seite: einzeln starten und gleich dorthin rollen, nicht die Seitenköpfe nebeneinander
					...(args.context || args.overview === false ? { overview: false } : {}),
					...(['check', 'a11y', 'stress', 'measure'].includes(args.tool)
						? { tool: args.tool }
						: {}),
					...(args.context ? { anchor: '[data-zds-draft]' } : {})
				}
			};
		}
	},
	// Nur für die Oberfläche (Idee aus A2UI: Aktionen gehen direkt an den Server): Die Karte lädt damit
	// etwa „Varianten“ ohne Umweg über das Modell. Das Modell sieht das Werkzeug nicht (visibility app).
	{
		name: 'zds_preview_app',
		title: 'Vorschau (nur Oberfläche)',
		description:
			'Nur für die Vorschau-Oberfläche: lädt eine Ansicht direkt in die Karte, ohne Umweg über das Modell. Eingaben wie zds_preview.',
		inputSchema: INPUT,
		_meta: { ui: { resourceUri: UI_URI, visibility: ['app'] } },
		run: (/** @type {any} */ args) => PREVIEW_TOOLS[0].run(args)
	}
];

/** Hausschriften als data:-URLs, damit die Sandbox keine Schrift-Herkunft freigeben muss. */
function inlineFonts() {
	return read('fonts.css').replace(/url\('fonts\/([\w.-]+\.woff2)'\)/g, (_, file) => {
		const b64 = readFileSync(dist(`fonts/${file}`)).toString('base64');
		return `url(data:font/woff2;base64,${b64})`;
	});
}

/**
 * Verhalten der Bausteine als Liste von Modul-Quelltexten. behaviors.js lädt sie über relative
 * Pfade, die es in der Sandbox nicht gibt; die Module importieren nichts, also gehen sie einzeln.
 */
function behaviors() {
	return [...read('behaviors.js').matchAll(/import '\.\/(components\/[\w-]+\/[\w-]+\.js)'/g)].map(
		(m) => read(m[1])
	);
}

let cached = '';
let cachedKey = '';
/** Änderungszeiten der Quellen: Nach einem Umbau liefert der laufende Server die neue Oberfläche. */
function sourcesKey() {
	return [
		new URL('./preview-ui.html', import.meta.url),
		new URL('./preview-stage.js', import.meta.url),
		dist('zds.css'),
		dist('stage-themes.css')
	]
		.map((f) => {
			try {
				return statSync(f).mtimeMs;
			} catch {
				return 0;
			}
		})
		.join(':');
}
/** Die Oberfläche (ui://zds/preview.html) mit eingebettetem CSS. */
/**
 * Daten für das Bedienfeld „Bearbeiten“: Stufen und Farben aus dem Theme-Vertrag, dazu je
 * Wurzelklasse eines ZDS-Bausteins seine Varianten (Auswahl-Eigenschaften mit Klasse).
 */
export function editData() {
	const contract = api.themeContract();
	/** @type {Record<string, [string, string, string]>} */
	const colors = {};
	for (const g of contract.groups)
		if (['Fläche', 'Text', 'Farbe', 'Linie', 'Grafik'].includes(g.purpose))
			for (const t of g.tokens) colors[t.short] = [t.light, t.dark, t.use ?? ''];
	/** @type {Record<string, { slug: string, variants: { prop: string, options: { key: string, label: string, class?: string }[] }[] }>} */
	const roots = {};
	for (const { def } of COMPONENTS.values()) {
		if (!def.root || def.status === 'test') continue;
		const variants = Object.entries(def.props ?? {})
			.filter(([, p]) => p.type === 'enum' && Object.values(p.options ?? {}).some((o) => o.class))
			.map(([prop, p]) => ({
				prop,
				options: Object.entries(p.options).map(([key, o]) => ({
					key,
					label: o.label ?? key,
					...(o.class ? { class: o.class } : {})
				}))
			}));
		roots[def.root] = { slug: def.slug, variants };
	}
	// Für Maße und Figma-Abgleich: alle Stufen und Farben, gegen die die Vorschau misst
	const shortOf = (/** @type {string} */ purpose, /** @type {RegExp} */ re) =>
		contract.groups
			.filter((g) => g.purpose === purpose)
			.flatMap((g) => g.tokens.map((t) => t.short.replace(re, '')));
	const tokens = {
		space: shortOf('Abstand', /^space-/),
		radius: shortOf('Rundung', /^border-radius-/),
		fontsize: shortOf('Schriftgröße', /^fontsize-/),
		colors: contract.groups
			.filter((g) =>
				['Fläche', 'Text', 'Farbe', 'Linie', 'Status', 'Fokus', 'Grafik'].includes(g.purpose)
			)
			.flatMap((g) => g.tokens.map((t) => t.short))
	};
	// Höchstlängen auf zeit.de je Textrolle (Inhaltsmaße der Bausteine), für den Stresstest
	/** @type {Record<string, number>} */
	const lengths = {};
	for (const { def } of COMPONENTS.values())
		for (const [k, p] of Object.entries(def.props ?? {})) {
			const max = /** @type {any} */ (p).length?.max;
			const role = /kicker/i.test(k)
				? 'kicker'
				: /title/i.test(k)
					? 'title'
					: /summary|text/i.test(k)
						? 'summary'
						: '';
			if (max && role) lengths[role] = Math.max(lengths[role] ?? 0, max);
		}
	return { steps: contract.steps, colors, roots, tokens, lengths };
}

export function previewApp() {
	const key = sourcesKey();
	if (cached && key === cachedKey) return cached;
	cachedKey = key;
	const ui = readFileSync(new URL('./preview-ui.html', import.meta.url), 'utf8');
	const zdsCss = [
		inlineFonts(),
		read('tokens.css'),
		read('zds.css'),
		read('stage-themes.css'),
		read('zds-forced-states.css'),
		MATRIX_CSS
	].join('\n');
	// Als JSON eingebettet: so kann kein </style> oder </script> im CSS die Seite zerbrechen.
	cached = ui
		.replace(/\/\*ZDS_CSS\*\/\s*(?:''|"")/, () => JSON.stringify(zdsCss).replace(/</g, '\\u003c'))
		.replace(/\/\*ZDS_BEHAVIORS\*\/\s*(?:''|""|\[\])/, () =>
			JSON.stringify(behaviors()).replace(/</g, '\\u003c')
		)
		.replace(/\/\*ZDS_STAGE\*\/\s*(?:''|"")/, () =>
			JSON.stringify(readFileSync(new URL('./preview-stage.js', import.meta.url), 'utf8')).replace(
				/</g,
				'\\u003c'
			)
		)
		.replace(/\/\*ZDS_VERSION\*\/\s*(?:''|"")/, () => JSON.stringify(PACKAGE.version ?? ''))
		.replace(/\/\*ZDS_EDIT\*\/\s*\{\}/, () => JSON.stringify(editData()).replace(/</g, '\\u003c'));
	return cached;
}

/** Resource-Eintrag für resources/list und resources/read. */
export const PREVIEW_RESOURCE = {
	uri: UI_URI,
	name: 'ZDS-Vorschau (MCP App)',
	mimeType: UI_MIME,
	text: previewApp,
	_meta: { ui: { prefersBorder: true } }
};
