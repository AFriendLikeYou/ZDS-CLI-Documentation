// @ts-check
/**
 * Fragen nach dem Aussehen („kleiner runder Button“, „nur mit Icon“): zds_suggest sucht nach dem
 * Zweck; hier kommt dazu, wo es die gefragte Form im Paket schon gibt, als Teil eines Bausteins
 * (aus dem CSS: border-radius 50 %) oder als Variante (aus der Beschreibung der Eigenschaft).
 * Jeder Treffer trägt den Figma-Link des Bausteins, damit man ihn dort findet.
 */
import { COMPONENTS } from './registry.js';

/** Wörter für Formen, nach denen gefragt wird, und woran man sie im Paket erkennt. */
const SHAPES = [
	{
		key: 'rund',
		ask: /\b(rund\w*|kreis\w*|round|circle)\b/i,
		css: /border-radius:\s*(50%|9{3,}px|100px)/,
		text: /\brund\w*|\bkreis\w*/i
	},
	{
		key: 'nur Icon',
		ask: /\b(nur (mit )?(einem )?(icon|symbol)|icon[- ]?only|ohne (text|wort|beschriftung))\b/i,
		css: null,
		text: /nur (mit )?(einem )?icon|ohne (text|wort)/i
	}
];
const SIZE = /\b(klein\w*|kompakt\w*|mini\w*|groß\w*|gross\w*)\b/i;
const NOT_CLICKABLE = /nicht anklick|nicht klickbar|lässt sich nicht anklicken/i;

/** @type {any[] | null} */
let INDEX = null;
function index() {
	if (INDEX) return INDEX;
	/** @type {any[]} */
	const out = [];
	for (const { def, css } of COMPONENTS.values()) {
		if (def.status === 'test') continue;
		const figma = def.figma?.url ?? null;
		const clickableComp = !NOT_CLICKABLE.test(def.summary ?? '');
		for (const shape of SHAPES) {
			// Teile aus dem CSS: Regeln mit runder Ecke, ohne Pseudo-Elemente und Fokusringe
			if (shape.css && css)
				for (const m of String(css)
					.replace(/\/\*[\s\S]*?\*\//g, '')
					.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
					if (!shape.css.test(m[2])) continue;
					for (const sel of m[1].split(',').map((s) => s.trim())) {
						if (/::|:focus|:hover|:active|::after|::before/.test(sel)) continue;
						const cls = sel
							.match(/\.(z-[\w-]+)(?![\w-])/g)
							?.at(-1)
							?.slice(1);
						if (!cls || out.some((o) => o.slug === def.slug && o.part === cls)) continue;
						out.push({
							shape: shape.key,
							slug: def.slug,
							name: def.name,
							kind: cls === def.root ? 'component' : 'part',
							part: cls,
							what:
								cls === def.root
									? def.summary
									: `Teil „${cls.replace(/^z-[\w-]+?__/, '')}“ von ${def.name}`,
							clickable: /button|link|control/.test(cls) && clickableComp,
							figma
						});
					}
				}
			// Varianten aus der Beschreibung: „icon: runder Tag nur mit Icon“
			for (const [prop, p] of Object.entries(def.props ?? {})) {
				const any = /** @type {any} */ (p);
				if (any.type !== 'enum') continue;
				for (const [value, o] of Object.entries(any.options ?? {})) {
					const said = String(any.description ?? '')
						.split(/[.;]/)
						.find((s) => new RegExp(`\\b${value}\\s*:`).test(s) && shape.text.test(s));
					const own = /** @type {any} */ (o).description ?? '';
					const text =
						said?.split(':').slice(1).join(':').trim() || (shape.text.test(own) ? own : '');
					if (
						!text ||
						out.some((x) => x.slug === def.slug && x.value === value && x.shape === shape.key)
					)
						continue;
					out.push({
						shape: shape.key,
						slug: def.slug,
						name: def.name,
						kind: 'variant',
						prop,
						value,
						what: text,
						clickable: clickableComp && /button|knopf|link/i.test(`${def.slug} ${def.summary}`),
						figma
					});
				}
			}
		}
	}
	return (INDEX = out);
}

/**
 * Der Text ohne Formwörter: „kleiner runder Button“ → „Button“. Sonst gewinnt beim Zweck, was
 * zufällig „rund“ im Namen trägt (Radio: „Runder Auswahlknopf“).
 * @param {string} text
 */
export function withoutLooks(text) {
	let t = String(text);
	for (const s of SHAPES) t = t.replace(new RegExp(s.ask.source, 'gi'), ' ');
	return t.replace(new RegExp(SIZE.source, 'gi'), ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Treffer für Formwörter im Text, oder null, wenn nicht nach dem Aussehen gefragt wurde.
 * @param {string} text
 */
export function lookFor(text) {
	const asked = SHAPES.filter((s) => s.ask.test(text));
	if (!asked.length) return null;
	const wantsAction = /\b(button|knopf|schaltfläche|schalter|aktion|klick\w*)\b/i.test(text);
	const rank = (/** @type {any} */ h) => (h.clickable ? 0 : h.kind === 'part' ? 2 : 1);
	const hits = index()
		.filter((h) => asked.some((s) => s.key === h.shape))
		// Wer nach einem Button fragt: anklickbare Formen zuerst, Bildrahmen und Punkte fallen weg
		.filter((h) => !wantsAction || h.clickable || h.kind !== 'part')
		.sort((a, b) => rank(a) - rank(b));
	const fitting = hits.filter((h) => !wantsAction || h.clickable);
	const sizeWord = text.match(SIZE)?.[0];
	// Nächste Bausteine für eine Aktion, mit Figma-Link: dahin führt die Antwort, wenn die Form fehlt
	const nearest = wantsAction
		? ['button', 'text-button']
				.map((slug) => COMPONENTS.get(slug)?.def)
				.filter(Boolean)
				.map((d) => ({
					slug: d.slug,
					what: d.summary,
					...(d.figma?.url ? { figma: d.figma.url } : {})
				}))
		: [];
	return {
		asked: asked.map((s) => s.key),
		...(nearest.length ? { nearest } : {}),
		...(sizeWord ? { size: sizeWord } : {}),
		hits: hits.slice(0, 6).map((h) => ({
			slug: h.slug,
			kind: h.kind,
			...(h.part && h.kind === 'part' ? { part: h.part } : {}),
			...(h.kind === 'variant' ? { values: { [h.prop]: h.value } } : {}),
			what: h.what,
			clickable: h.clickable,
			...(h.figma ? { figma: h.figma } : {})
		})),
		note: !hits.length
			? `Diese Form (${asked.map((s) => s.key).join(', ')}) gibt es im Paket nicht. Nicht nachbauen; Lücke nennen.`
			: wantsAction && !fitting.some((h) => h.kind !== 'part')
				? `Einen eigenständigen Button in dieser Form (${asked.map((s) => s.key).join(', ')}) gibt es nicht${fitting.length ? `; die Form steckt in ${[...new Set(fitting.map((h) => h.name))].join(', ')} als Teil, nicht einzeln einsetzbar` : ''}. Nicht nachbauen: nächsten Baustein vorschlagen (button, text-button) oder auf Wunsch die Lücke mit zds_gap festhalten.`
				: `Form gefunden: erst den Baustein mit den genannten values prüfen (zds_component).`
	};
}
