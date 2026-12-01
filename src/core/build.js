// @ts-check
// Seite planen: build (Idee → Start, Teile, Rezept), repeatHint und buildPlan (Idee → Bauplan).
// Die Bausteine der Planung stehen in build-parts.js, Baupläne von Vorlagen in plan.js.
import { generic, rankPages } from './suggest.js';
import { formFields as formSkeleton, flowControl, skeletonPlan, countOf } from './skeleton.js';
import { COMPONENTS, TEMPLATES } from './registry.js';
import {
	eachPlanNode,
	repeatInPlan,
	templatePlan,
	withListPlaceholders,
	withPlaceholders
} from './plan.js';
import { listTemplates, recipeBrief, recipeForKit, recipesOn } from './templates.js';
import {
	carriesWords,
	componentCandidate,
	EXTRAS,
	fallbackReason,
	formLine,
	FOUNDATION,
	kitSkeleton,
	namesPart,
	partWords,
	PLAYBOOK,
	resolveParts,
	startByNear,
	startByParts
} from './build-parts.js';
/** @typedef {import('./build-parts.js').PartResult} PartResult */
/** @typedef {import('./plan.js').PlanItem} PlanItem */
/** @typedef {{ slug: string, count: number, have: number }} RepeatHint  Anzahl im Teil, Vorkommen in der Vorlage */

/**
 * Bausatz für eine Seite (wie Astryx' build): genau ein Startpunkt, bis zu zwei Alternativen, bis
 * zu fünf Blocks und sechs Komponenten, je Teil der Idee das Ergebnis der Vorauswahl. Ohne Idee
 * der Ablauf mit den Regeln. Fest und ohne KI, aus denselben Daten wie suggest.
 *
 * Der Startpunkt kommt aus rankPages (suggest.js): Lage im Satz, Feld und Seltenheit der Wörter,
 * dazu die Absicht (`intent`: ganze Seite, ein Teil oder eine Änderung). `start.fit` ist die
 * Passung von 0 bis 1; unter FIT_MIN ist keine Vorlage eine klare Wahl und der Start der
 * Seitenrahmen (`basis: 'fallback'`), denn ein falscher Rahmen ist schlimmer als keiner.
 * `start.reason` sagt in einem Satz, warum. Die Teile werden im Zusammenhang der Start-Vorlage
 * gesucht: Was sie enthält, zählt mehr; ohne Formular ist „Name“ Inhalt, kein Eingabefeld.
 * @param {string} [idea]  was gebaut werden soll; Teile durch Zeilen, Kommas oder Semikolons getrennt
 */
export function build(idea) {
	const text = String(idea ?? '').trim();
	if (!text) return { type: 'playbook', ...PLAYBOOK };
	const templates = listTemplates();
	const pages = templates.filter((t) => t.kind === 'page');
	const blocks = templates.filter((t) => t.kind === 'block');
	const entries = [...COMPONENTS.values()];
	const command = (/** @type {string} */ name) => `zds template ${name}`;

	// Ein Katalog je build: Die Läufe von resolveParts (nach den Teilen, nach der nächsten Vorlage, für
	// den Start) teilen sich die Vorauswahl ohne Seitenbezug (pure), die nur vom Teil abhängt.
	const catalog = { pages, blocks, entries };
	// Seite: die ganze Idee gegen die Seiten-Vorlagen.
	const plan = rankPages(text, pages, { blocks, entries });
	// Passt eine Vorlage nach den Wörtern nur ungefähr, entscheiden die Teile: Die Vorlage, die die
	// gefundenen Bausteine enthält, schlägt die, die nur ein Wort teilt („Abo verwalten“ mit Hinweis,
	// Schaltern und Kündigen ist ein Konto, keine Bestellung).
	const byParts =
		plan.intent === 'page' && plan.start?.basis === 'closest'
			? startByParts(plan, resolveParts(plan, undefined, catalog), pages)
			: plan.intent === 'page' && !plan.start && plan.near.length
				? startByNear(plan, catalog)
				: null;
	const chosen = byParts ?? plan.start;
	const startTemplate = chosen ? pages.find((p) => p.name === chosen.name) : undefined;
	const start = chosen
		? {
				name: chosen.name,
				title: startTemplate?.title ?? chosen.name,
				basis: chosen.basis,
				fit: chosen.fit,
				reason: chosen.reason,
				command: command(chosen.name),
				description: startTemplate?.description ?? ''
			}
		: {
				name: 'page',
				title: 'Seitenrahmen',
				basis: 'fallback',
				fit: plan.fit,
				reason: fallbackReason(plan),
				command:
					'zds render page, darin zds render page-header und je Abschnitt zds render section',
				description:
					'Keine Seiten-Vorlage passt. Mit dem Rahmen beginnen und die Abschnitte aus Blocks füllen.'
			};
	// Kennt keine Vorlage die Art der Seite, sind Treffer über einzelne Wörter keine Alternative.
	const alternatives = (plan.unknown.length && !chosen ? [] : plan.ranked)
		.filter((h) => h.name !== start.name)
		.slice(0, 2)
		.map((h) => ({ name: h.name, title: h.title, command: command(h.name) }));

	const perPart = resolveParts(plan, startTemplate, catalog);
	// Teile, die nur ein Stück des Kopfs der Vorlage nennen („Titel“, „Autorin“, „Vorspann“), trägt
	// dieser Kopf: keine anderen Kandidaten (page-header, author-header, centerpage-header), keine Lücke. Lücken der
	// Redaktion treffen hier nur über ein Wort („Autor:innen“ beim Search Counter).
	for (const p of perPart) {
		if (p.result === 'rahmen' || !(start.basis === 'direct' || plan.intent === 'edit')) continue;
		const host = (startTemplate?.uses ?? []).find((/** @type {string} */ s) =>
			namesPart(s, p.part)
		);
		if (host) Object.assign(p, { result: 'vorlage', candidates: [], knownGaps: [], host });
	}
	// Ablauf ohne Vorlage (Rezept form): Kurze Teile meinen Felder, Hinweis oder Aktion. Der Baustein
	// kommt aus dem Wortschatz der Formulare und steht vorn; was die Suche sonst fand, bleibt dahinter,
	// soweit es ein Formular-Baustein ist.
	if (start.name === 'page' && plan.flow.length) {
		// Ein Teil, der mehrere Felder aufzählt („Name und E-Mail“, „Einwilligung …, Knopf … und Link
		// zurück“), zerfällt in seine Stücke, wenn jedes für sich ein Formular-Baustein ist (Runde 8).
		for (let i = perPart.length - 1; i >= 0; i--) {
			const p = perPart[i];
			if (p.result === 'rahmen') continue;
			const chunks = p.part
				.split(/\s*,\s*|\s+(?:und|sowie)\s+/)
				// „Formular mit Name“ nennt das Feld Name, nicht ein Feld „Formular mit Name“.
				.map((s) => s.trim().replace(/^(?:ein\s+|das\s+)?formular\s+(?:mit|für)\s+/i, ''))
				.filter(Boolean);
			if (chunks.length < 2 || !chunks.every((c) => flowControl(c))) continue;
			perPart.splice(i, 1, ...chunks.map((c) => ({ ...p, part: c, query: c })));
		}
		for (const p of perPart) {
			const control = p.result === 'rahmen' ? null : flowControl(p.part);
			if (!control) continue;
			if (!control.slug) {
				Object.assign(p, {
					result: 'keine',
					candidates: [],
					knownGaps: [{ source: 'form', text: control.note }],
					flowNote: control.note
				});
				continue;
			}
			const entry = COMPONENTS.get(control.slug);
			if (!entry) continue;
			const rest = p.candidates.filter(
				(c) =>
					c.slug !== control.slug &&
					c.kind === 'component' &&
					COMPONENTS.get(c.slug)?.def.category === entry.def.category
			);
			const same = p.candidates.find((c) => c.slug === control.slug);
			Object.assign(p, {
				result: 'formular',
				candidates: [same ?? componentCandidate(control.slug), ...rest],
				flowNote: control.note
			});
		}
	}
	/** @param {(c: any) => boolean} pick @param {number} max */
	const collect = (pick, max) => {
		/** @type {Map<string, any>} */
		const best = new Map();
		for (const p of perPart)
			for (const c of p.candidates.filter(pick))
				if (!best.has(c.slug) || best.get(c.slug).score < c.score)
					best.set(c.slug, { ...c, forPart: p.part });
		return [...best.values()].sort((a, b) => b.score - a.score).slice(0, max);
	};
	const foundBlocks = collect((c) => c.kind === 'block', 5).map((c) => ({
		name: c.slug,
		title: c.name,
		forPart: c.forPart,
		command: command(c.slug)
	}));
	const components = collect((c) => c.kind === 'component' && !FOUNDATION.includes(c.slug), 6).map(
		(c) => ({
			slug: c.slug,
			name: c.name,
			status: c.status,
			forPart: c.forPart,
			command: `zds component ${c.slug} --detail brief`
		})
	);
	// Was die Start-Vorlage selbst beschreibt (Seitenkopf, Bild, Autorin), ist keine Lücke: Es steckt
	// schon drin. Nur wenn die Vorauswahl nichts fand und die Redaktion keine Lücke dazu benennt.
	const startPage = pages.find((p) => p.name === start.name);
	for (const p of perPart) {
		if (p.result !== 'keine' || p.knownGaps.length || !startPage) continue;
		const words = partWords(p.part);
		if (words.length && carriesWords(startPage, words)) p.result = 'vorlage';
	}
	const gaps = perPart
		.filter((p) => p.result === 'keine')
		.map((p) => ({ part: p.part, known: p.knownGaps.map((g) => g.text) }));
	// Vorschläge: was die Start-Vorlage (eine an zeit.de gemessene Seite) enthält, die Idee aber nicht
	// nennt. Nur als Frage an die Person, nie stillschweigend einbauen.
	const covered = new Set([
		...components.map((c) => c.slug),
		...perPart.flatMap((p) => p.candidates.slice(0, 1).map((c) => c.slug))
	]);
	const ideas = (startTemplate?.uses ?? [])
		.filter((slug) => EXTRAS.includes(slug) && !covered.has(slug))
		.slice(0, 4)
		.map((slug) => ({
			slug,
			name: COMPONENTS.get(slug)?.def.name ?? slug,
			reason: `steht auf der Vorlage „${start.title}“ (wie auf zeit.de), in der Idee nicht genannt`
		}));
	const thin = plan.ranked.length + foundBlocks.length + components.length < 3;
	const recipe = recipesOn() && recipeForKit(start.name, plan, text);
	// Plan der Start-Vorlage für repeatHint: höchstens einmal je build, und nur wenn ein Teil ihn braucht.
	/** @type {PlanItem[] | undefined} */
	let startPlan;
	const planOfStart = () => (startPlan ??= templatePlan(start.name));
	return {
		type: 'kit',
		query: text,
		intent: plan.intent,
		start,
		alternatives,
		blocks: foundBlocks,
		components,
		parts: perPart.map((p) => {
			const fields = formSkeleton(p.part);
			const repeat = repeatHint(p, start, planOfStart);
			return {
				part: p.part,
				// Nennt der Teil Felder, ist er ein Formular: Die Felder stehen fertig geordnet dabei, damit
				// niemand aus dem einen Kandidaten („input“) den Rest erraten muss (Runde 6, 30.11.2026).
				...(fields.length ? { form: formLine(fields) } : {}),
				.../** @type {any} */ (p.flowNote ? { note: /** @type {any} */ (p).flowNote } : {}),
				// Der Hinweis als Text für Mensch und Agent, daneben dieselbe Angabe als Daten für buildPlan.
				...(repeat ? { repeat: repeatText(repeat), repeatData: repeat } : {}),
				result: p.result,
				top: p.candidates[0]
					? `${p.candidates[0].kind === 'component' ? '' : `${p.candidates[0].kind} `}${p.candidates[0].slug}`
					: null
			};
		}),
		gaps,
		ideas,
		foundation: FOUNDATION.filter((f) => f !== 'icon'),
		hint: thin
			? 'Wenig gefunden. Das ist eine Wortsuche, keine Deutung: andere Wörter versuchen (zds list, zds template --list) oder die Teile einzeln beschreiben.'
			: null,
		skeleton: kitSkeleton({
			intent: plan.intent,
			head: plan.idea.head,
			query: text,
			start,
			perPart
		}),
		...(recipe ? { recipe: recipeBrief(/** @type {any} */ (recipe)) } : {}),
		next: recipe
			? 'Bauplan dazu: dieselbe Idee mit --plan --out plan.json. Mit dem Startpunkt beginnen und das Rezept einhalten (Stellen in dieser Reihenfolge, Bausteine unter „never“ nicht verwenden), Blocks in Abschnitte setzen, Lücken nennen statt nachbauen; dann zds check und zds inspect.'
			: 'Bauplan dazu: dieselbe Idee mit --plan --out plan.json. Mit dem Startpunkt beginnen, Blocks in Abschnitte setzen, Lücken nennen statt nachbauen; dann zds check und zds inspect.'
	};
}

/**
 * Nennt ein Teil eine Anzahl („neun Beiträge“, „sechs Bilder“) und hat die Vorlage den Baustein in
 * anderer Zahl, sagt der Bausatz, wie man sie ändert. Runde 7: Die Vorlage hatte acht Teaser,
 * verlangt waren neun, und der Hinweis fehlte.
 * @param {PartResult} p @param {{ name: string, basis?: string }} start
 * @param {() => PlanItem[]} planOfStart  Plan der Start-Vorlage (einmal je build berechnet)
 * @returns {RepeatHint | null}
 */
function repeatHint(p, start, planOfStart) {
	const n = countOf(p.part);
	const top = p.candidates[0];
	if (!n || n < 2 || !top || !TEMPLATES.get(start.name) || start.name === 'page') return null;
	const slug = top.slug === 'teaser-list' ? 'teaser' : top.kind === 'component' ? top.slug : '';
	if (!slug) return null;
	let have = 0;
	eachPlanNode(planOfStart(), (x) => {
		if (x.slug === slug) have++;
	});
	// „Kasten … mit vier Links“ zählt die Einträge im Kasten, nicht die Kästen: Kopieren nur, wenn der
	// Teil mit der Zahl beginnt.
	if (have <= 1 && countOf(p.part.trim().split(/\s+/)[0]) !== n) return null;
	return { slug, count: n, have };
}

/**
 * Hinweis zu repeatHint als Text. Die Vorlage hat mehrere Listen; gezählt wird nur, ob der Baustein
 * wiederholt vorkommt: Dann setzt --repeat die Anzahl, sonst wird der Knoten im Plan kopiert.
 * @param {RepeatHint} r
 */
function repeatText({ slug, count, have }) {
	return have > 1
		? `andere Anzahl als in der Vorlage: beim Plan --repeat ${slug}=${count} (erste Liste; ${slug}@2 die zweite)`
		: `${count}-mal: den Knoten ${slug} im Plan ${have ? 'kopieren' : 'einfügen und kopieren'}`;
}

/**
 * Bauplan zum Bausatz: bei einer passenden Vorlage deren Plan, sonst das vorgeschlagene Gerüst als
 * Plan mit Platzhaltern. So gibt es auch für den Seitenrahmen einen Plan zum Füllen.
 * @param {string} text
 * @returns {{ plan: any[], from: string } | null}
 */
/** Wörter, mit denen eine Idee eine kleine Seite verlangt: nur das Genannte, nicht die ganze Vorlage. */
const SMALL_PAGE =
	/(?:^|[^a-zäöüß])(?:nur|klein(?:e[rnms]?)?|kompakt(?:e[rnms]?)?|schlank(?:e[rnms]?)?|reduziert(?:e[rnms]?)?|minimal(?:e[rnms]?)?)(?=$|[^a-zäöüß])/i;

export function buildPlan(text) {
	const kit = /** @type {any} */ (build(text));
	if (kit.type !== 'kit' || !kit.skeleton) return null;
	if (kit.skeleton.basis !== 'proposal') {
		// Plan der Vorlage, schon mit dem, was der Bausatz je Teil sagt: genannte Anzahl gesetzt, Teile, die
		// die Vorlage nicht hat („ergänzen“), als eigener Abschnitt am Ende des Inhalts. Runde 8: Der
		// Plan enthielt nur die Vorlage, drei genannte Teile fehlten.
		const plan = templatePlan(kit.start.name);
		/** @type {string[]} */
		const done = [];
		const actions = new Map(
			(kit.skeleton.notes ?? []).map((/** @type {any} */ n) => [n.part, n.action])
		);
		const page = plan.find((n) => n.slug === 'page');
		const inhalt = page?.children?.Inhalt;
		for (const p of kit.parts) {
			// Nur der Fall „andere Anzahl als in der Vorlage“ (mehrere gleiche Einträge) lässt sich setzen.
			const repeat = p.repeatData?.have > 1 ? p.repeatData : null;
			if (repeat) {
				try {
					if (repeatInPlan(plan, repeat.slug, repeat.count))
						done.push(`${repeat.slug} × ${repeat.count}`);
				} catch {
					// Lässt sich die Liste nicht bestimmen, bleibt der Hinweis am Teil.
				}
			}
			const slug = p.top && !/\s/.test(p.top) ? p.top : '';
			if (slug && inhalt && actions.get(p.part) === 'add' && COMPONENTS.has(slug)) {
				inhalt.push({
					slug: 'section',
					values: { headed: false },
					children: {
						Inhalt: [
							{
								slug,
								values: withListPlaceholders(
									slug,
									withPlaceholders(
										slug,
										COMPONENTS.get(slug)?.def.props.label ? { label: `[${p.part}]` } : {}
									),
									countOf(p.part) || 3
								)
							}
						]
					}
				});
				done.push(`${slug} ergänzt (am Ende des Inhalts, an die richtige Stelle schieben)`);
			}
		}
		// Eine kleine Seite aus einer großen Vorlage: Nennt die Idee das („kleine Startseite“, „nur …“), bleiben
		// die Abschnitte, die ihre Teile tragen; den Rest strich der Agent sonst von Hand (Runde 10).
		if (inhalt && SMALL_PAGE.test(text)) {
			const total = inhalt.length;
			const own = (/** @type {any} */ n) =>
				typeof n === 'string' ? '' : `${n.slug} ${JSON.stringify(n.values ?? {})}`.toLowerCase();
			/** @type {Set<any>} */
			const keep = new Set();
			for (const p of kit.parts) {
				// Erst nach dem Namen: ein Wort des Teils im Titel oder in den Werten des Abschnitts. Allgemeine
				// Wörter („Artikel“) zählen nicht, sonst trüge jede Rangliste „drei Artikel“.
				let named = false;
				for (const word of partWords(p.part)) {
					const stem = word.replace(/(innen|en|er|e|n|s)$/, '');
					if (stem.length < 5 || generic(word)) continue;
					for (const n of inhalt)
						if (own(n).includes(stem)) {
							keep.add(n);
							named = true;
						}
				}
				// Sonst nach dem Baustein: der erste Abschnitt, der ihn enthält.
				const slug = p.top?.split(' ').pop();
				if (!named && slug) {
					const first = inhalt.find((n) => JSON.stringify(n).includes(`"slug":"${slug}"`));
					if (first) keep.add(first);
				}
			}
			if (keep.size && keep.size < total) {
				inhalt.splice(0, total, ...inhalt.filter((n) => keep.has(n)));
				done.push(
					`auf ${keep.size} von ${total} Abschnitten gekürzt (kleine Seite; alle: zds template ${kit.start.name} --plan)`
				);
			}
		}
		return {
			plan,
			from: `Vorlage ${kit.start.name}${done.length ? `; schon eingearbeitet: ${done.join(', ')}` : ''}`
		};
	}
	/** @param {any} n @returns {any} */
	const fill = (n) =>
		typeof n === 'string'
			? n
			: {
					...n,
					// Listen (Links im Kasten, Möglichkeiten im Auswahlmenü) als Platzhalter in der richtigen Form.
					values: withListPlaceholders(n.slug, withPlaceholders(n.slug, n.values)),
					...(n.children
						? {
								children: Object.fromEntries(
									Object.entries(n.children).map(([k, v]) => [
										k,
										/** @type {any[]} */ (v).map(fill)
									])
								)
							}
						: {})
				};
	const plan = skeletonPlan(kit.skeleton.nodes).map(fill);
	// Felder bekommen Kennung und Namen aus ihrer Beschriftung („[Grund auswählen]“ → grund), ein
	// Auswahlmenü seine Möglichkeiten als Liste von Platzhaltern. In Runde 8 schlug der Agent genau
	// diese Pflichtwerte je Baustein einzeln nach.
	/** @type {Set<string>} */
	const taken = new Set();
	eachPlanNode(plan, (n) => {
		const def = COMPONENTS.get(n.slug)?.def;
		const label = String(n.values?.label ?? '').replace(/^\[|\]$/g, '');
		if (def?.category === 'Formular' && label && n.slug !== 'button') {
			const base =
				(
					label
						.replace(/ausw(?:ä|ae)hlen|w(?:ä|ae)hlen|\smit\s.*$/gi, '')
						.toLowerCase()
						.replace(/ä/g, 'ae')
						.replace(/ö/g, 'oe')
						.replace(/ü/g, 'ue')
						.replace(/ß/g, 'ss')
						.match(/[a-z0-9]+/g) ?? []
				)
					.slice(0, 2)
					.join('-') || n.slug;
			let id = base;
			for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
			taken.add(id);
			// Eine Kennung, die nur unter einer Bedingung im Markup steht (Checkbox: nur mit Fehlertext), bleibt weg.
			if (
				def.props.id &&
				n.values.id === undefined &&
				!(/** @type {any} */ (def.props.id).onlyWith)
			)
				n.values.id = id;
			// Das Beispiel im Feld ist freiwillig: leer, statt eines Platzhalters, den man füllen müsste.
			if (
				def.props.placeholder &&
				n.slug !== 'select' &&
				/^\[/.test(String(n.values.placeholder ?? '['))
			)
				n.values.placeholder = '';
			if (n.slug === 'input' && /** @type {any} */ (def.props.type)?.options) {
				const type = /e-?mail/i.test(label)
					? 'email'
					: /telefon|handy|mobil/i.test(label)
						? 'tel'
						: '';
				if (type && type in /** @type {any} */ (def.props.type).options) n.values.type = type;
			}
			if (def.props.name && n.values.name === undefined) n.values.name = id;
			if (n.slug === 'select' && def.props.items && n.values.items === undefined)
				Object.assign(n.values, withListPlaceholders('select', {}, 3));
		}
	});
	// Kopf und Fuß der Seite wie in den Seiten-Vorlagen: Skip Link, Seitenkopf, Brotkrumen, Footer.
	const frame = templatePlan('account-settings').find((n) => n.slug === 'page')?.children ?? {};
	for (const n of plan)
		if (n.slug === 'page')
			n.children = {
				Inhalt: n.children?.Inhalt ?? [],
				// Seitenkopf ohne die Leiste mit Liveblog und Themen: Sie gehört zu Übersichtsseiten, und ihre
				// Platzhalter musste der Agent sonst selbst abschalten (Runde 8).
				...(frame.Kopf
					? {
							Kopf: frame.Kopf.map((/** @type {any} */ n) =>
								n.slug === 'header'
									? {
											...n,
											values: { logoHeading: n.values?.logoHeading ?? false, withTopics: false }
										}
									: n
							)
						}
					: {}),
				...(frame['Fuß'] ? { Fuß: frame['Fuß'] } : {})
			};
	return { plan, from: 'Gerüst aus den Teilen der Idee' };
}
