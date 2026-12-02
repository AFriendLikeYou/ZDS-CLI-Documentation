// @ts-check
/**
 * Antwortkarte für Fragen wie „Haben wir einen kleinen runden Button?“ oder „Gibt es so etwas wie
 * einen Toast?“: klar ja / teilweise / nein, dazu die passenden Bausteine gerendert, mit Zweck,
 * „Nicht für“ und Figma-Link. Für Menschen ohne Fachwissen gedacht: Alltagssprache, Bilder statt
 * Klassennamen. Dieselbe Antwort kommt als knappe Tabelle im Text, für Agenten ohne Oberfläche.
 */
import { COMPONENTS } from '../core/registry.js';
import { render } from '../core/render.js';
import { suggest } from '../core/search.js';

const esc = (/** @type {unknown} */ s) =>
	String(s ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
/** Erster Satz, ohne Verweise in Klammern und Code-Namen: so liest es auch, wer den Code nicht kennt. */
const plain = (/** @type {string} */ s) =>
	String(s ?? '')
		.replace(/\s*\(`[^`]+`\)/g, '')
		.replace(/`([^`]+)`/g, '$1')
		.split(/(?<=[.!?])\s/)[0]
		.trim();
const STATUS = /** @type {Record<string, string>} */ ({ ready: 'Freigegeben', draft: 'Im Aufbau' });

/**
 * Gerendertes Beispiel: die Komponente selbst, oder der Elternbaustein mit markiertem Teil.
 * @param {string} slug @param {any} [values] @param {string} [part]
 */
function sample(slug, values = {}, part = '') {
	try {
		let html = render(slug, values);
		if (part)
			html = html.replace(
				new RegExp(`(<[a-z][\\w-]*\\b[^>]*class="[^"]*\\b${part}\\b[^"]*")`, 'g'),
				'$1 data-zds-hl'
			);
		return html;
	} catch {
		return '';
	}
}

/**
 * @param {string} question
 * @param {{ limit?: number }} [opts]
 */
export function answerFor(question, { limit = 3 } = {}) {
	// Die Frageform weg („Haben wir …?“, „Gibt es so etwas wie …“): gesucht wird nach der Sache
	const thing =
		String(question)
			.replace(/[?!.]+$/g, '')
			.replace(
				/^\s*(haben wir|gibt es|gibt's|hast du|habt ihr|kennst du|wo finde ich|wie finde ich|zeig mir)\b/i,
				''
			)
			.replace(/\b(so etwas|sowas|so was|etwas)\s+wie\b/gi, '')
			// „… in Figma“, „die Designs für …“: gesucht wird nach dem Baustein, nicht nach dem Ort
			.replace(/\b(in|im|bei|aus)\s+(der\s+)?figma(-datei|-library|-bibliothek)?\b/gi, '')
			.replace(
				/^\s*(die|das|den)?\s*(designs?|entwürfe|vorlagen?|komponenten?|screens?|dateien?)\s+(für|von|zu|zum|zur|vom)\s+/i,
				''
			)
			.replace(/^\s*(einen|eine|ein|einem|den|die|das)\s+/i, '')
			.trim() || String(question);
	const wantsFigma = /\bfigma\b/i.test(String(question));
	const found = suggest(thing, { limit: Math.max(limit, 3) });
	const look = /** @type {any} */ (found).appearance;
	/** @type {any[]} */
	const items = [];
	const add = (/** @type {any} */ x) => {
		// Je Baustein eine Karte: die Variante mit der gefragten Form vor dem Baustein allgemein
		const key = x.slug;
		const had = items.findIndex((i) => i.key === key);
		if (had >= 0) {
			if (x.kind === 'variant' && items[had].kind === 'component') items.splice(had, 1);
			else return;
		}
		const comp = COMPONENTS.get(x.slug)?.def;
		if (!comp) return;
		const cand = found.candidates.find((c) => c.slug === x.slug);
		items.push({
			key,
			slug: x.slug,
			name: comp.name,
			status: comp.status,
			role: x.role,
			kind: x.kind ?? 'component',
			part: x.part,
			values: x.values,
			what: plain(x.kind === 'part' ? comp.summary : (x.what ?? comp.summary)),
			whenNot: plain(cand?.whenNot?.[0] ?? ''),
			clickable: x.clickable,
			figma: x.figma ?? comp.figma?.url ?? '',
			html: sample(x.slug, x.values, x.kind === 'part' ? x.part : '')
		});
	};
	let verdict = 'mehrere';
	if (look) {
		const wantsAction = !!look.nearest;
		for (const h of look.hits)
			if (new Set(items.map((i) => i.slug)).size < limit || items.some((i) => i.slug === h.slug))
				add({ ...h, role: 'shape' });
		const standalone = look.hits.some(
			(/** @type {any} */ h) => h.kind !== 'part' && (h.clickable || !wantsAction)
		);
		verdict = standalone ? 'ja' : look.hits.length ? 'teilweise' : 'nein';
		if (verdict !== 'ja') for (const n of look.nearest ?? []) add({ ...n, role: 'nearest' });
	} else {
		const sure = found.candidates.filter(
			(c) => c.kind === 'component' && c.confidence !== 'niedrig'
		);
		for (const c of found.candidates)
			if (c.kind === 'component' && items.length < limit)
				add({ slug: c.slug, what: c.reasons?.[0], role: sure.length ? 'fit' : 'nearest' });
		verdict = !sure.length ? 'nein' : found.result === 'eindeutig' ? 'ja' : 'mehrere';
	}
	const asked = look?.asked?.join(', ') ?? '';
	const headline = {
		ja: wantsFigma ? 'Das liegt in Figma hier:' : 'Ja, das gibt es.',
		teilweise: `Nicht als eigenen Baustein. ${asked ? `Die Form „${asked}“ steckt nur hier drin:` : 'Es steckt nur hier drin:'}`,
		nein: 'Nein, dafür gibt es noch keinen Baustein.',
		mehrere: wantsFigma ? 'In Figma findest du das hier:' : 'Dafür kommen diese Bausteine in Frage:'
	}[verdict];
	// Folgefragen: vorerst nur im Ergebnis, nicht gezeigt (Sören 1.12.: die stellt die Person selbst)
	// Gibt es die Sache nicht als eigenen Baustein, geht es mit dem nächsten weiter, sonst mit dem Treffer
	const pick = (/** @type {any[]} */ list) => list.find((i) => i.kind === 'component') ?? list[0];
	const first =
		verdict === 'ja' || verdict === 'mehrere'
			? pick(items.filter((i) => i.role !== 'nearest'))
			: pick(items.filter((i) => i.role === 'nearest'));
	const withFigma = first?.figma ? first : null;
	const followups = [
		first ? `Zeig mir ${first.name} mit allen Varianten` : '',
		withFigma ? `Vergleich ${withFigma.name} mit Figma` : '',
		verdict === 'nein' || verdict === 'teilweise' ? `Melde die Lücke: ${question}` : ''
	].filter(Boolean);
	return { question, verdict, headline, items: items.map(({ key, ...i }) => i), followups };
}

/** Markup der Karte für die Vorschau (eigenes CSS, keine Klassen aus dem Paket außer den Beispielen). */
export function answerMarkup(/** @type {ReturnType<typeof answerFor>} */ a) {
	const item = (/** @type {any} */ i) => {
		// Ruhige Karte wie in Claude: Bild links, Name mit Stand, darunter ein Satz, rechts kleine Knöpfe
		const meta =
			i.kind === 'part'
				? 'Kommt nur als Teil davon vor, nicht einzeln einsetzbar.'
				: i.kind === 'variant'
					? `Als Variante${i.what ? `: ${i.what}` : ''}${i.clickable === false ? ', nicht anklickbar' : ''}.`
					: i.what;
		const status = STATUS[i.status] ?? '';
		return `<article class="zds-ans__item">
<div class="zds-ans__pic"><div class="zds-ans__fit">${i.html || '<span class="zds-ans__none">Keine Vorschau</span>'}</div></div>
<div class="zds-ans__txt"><span class="zds-ans__name"><b>${esc(i.name)}</b>${status ? `<span class="zds-ans__status zds-ans__status--${i.status === 'ready' ? 'ready' : 'draft'}">${esc(status)}</span>` : ''}</span>${meta ? `<span class="zds-ans__meta">${esc(meta)}</span>` : ''}</div>
<div class="zds-ans__act"><button type="button" class="zds-ans__btn" data-zds-ask="${esc(`Zeig mir ${i.name} mit allen Varianten.`)}" data-zds-call="${esc(JSON.stringify({ slug: i.slug, states: true, title: i.name }))}">Varianten</button>${i.figma ? `<a href="#" class="zds-ans__btn" data-zds-open="${esc(i.figma)}" aria-label="${esc(`${i.name} in Figma öffnen`)}">Figma<svg class="zds-ans__ext" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2h6v6M10 2 2.5 9.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></a>` : ''}</div>
</article>`;
	};
	const main = a.items.filter((i) => i.role !== 'nearest');
	const near = a.items.filter((i) => i.role === 'nearest');
	const gap =
		a.verdict === 'nein' || a.verdict === 'teilweise'
			? `<div class="zds-ans__gap"><p>Fehlt dir das? Melde es dem Designsystem-Team, statt es nachzubauen.</p><button type="button" class="zds-ans__btn zds-ans__btn--pri" data-zds-ask="${esc(`Melde die Lücke: ${a.question}`)}">Lücke melden</button></div>`
			: '';
	return `<style>${ANSWER_CSS}</style><section class="zds-ans" data-zds-answer>
<h2 class="visually-hidden">${esc(a.headline)}</h2>
${main.length ? `<div class="zds-ans__list">${main.map(item).join('\n')}</div>` : ''}
${near.length ? `<p class="zds-ans__sub">Am nächsten</p><div class="zds-ans__list">${near.map(item).join('\n')}</div>` : ''}
${!a.items.length ? '<p class="zds-ans__empty">Auch nichts Ähnliches. Wenn du kurz sagst, wofür du es brauchst (zum Beispiel „zum Umschalten zwischen Ansichten“), suche ich nach Bausteinen, die das schon können.</p>' : ''}
${gap}
</section>`;
}

/** Knappe Antwort als Text, auch für Agenten ohne Oberfläche: eine Tabelle in Markdown. */
export function answerText(/** @type {ReturnType<typeof answerFor>} */ a) {
	const row = (/** @type {any} */ i) =>
		`| ${i.kind === 'part' ? `${i.name} (als Teil)` : i.kind === 'variant' ? `${i.name} (Variante)` : i.name} | ${i.what.replace(/\|/g, '/')} | ${STATUS[i.status] ?? i.status ?? ''} | ${i.figma ? `[Figma](${i.figma})` : ''} |`;
	return [
		`Antwortkarte gezeigt: ${a.headline}`,
		'',
		'| Baustein | Wofür | Stand | Figma |',
		'|---|---|---|---|',
		...a.items.map(row),
		'',
		'Der Person in ein, zwei Sätzen Alltagssprache antworten (die Karte zeigt Bilder und Links); keine Klassen- oder Werkzeugnamen. Ohne Oberfläche: diese Tabelle zeigen.'
	].join('\n');
}

/**
 * Die Karte ist Chat-Oberfläche, kein ZEIT-Baustein: Grund durchsichtig, Töne aus der Schriftfarbe des
 * Hosts gemischt (--zds-host-ink, --zds-host-font kommen aus der Vorschau-App). So passt sie in Claude und
 * fällt in anderen Chats nicht auf. Nur das Beispielbild steht auf dem Grund des Designsystems.
 */
export const ANSWER_CSS = `
body:has(.zds-ans){background:transparent!important}
.zds-ans{--a-ink:var(--zds-host-ink,light-dark(#1f1e1d,#ecebe6));--a-muted:color-mix(in srgb,var(--a-ink) 62%,transparent);--a-line:color-mix(in srgb,var(--a-ink) 10%,transparent);--a-soft:color-mix(in srgb,var(--a-ink) 4%,transparent);--a-edge:color-mix(in srgb,var(--a-ink) 7%,transparent);--a-btn:color-mix(in srgb,var(--a-ink) 8%,transparent);--a-pic:color-mix(in srgb,var(--z-ds-color-background-0) 72%,transparent);max-width:720px;margin:0 auto;padding:16px 16px 0;font:400 14px/20px var(--zds-host-font,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif);color:var(--a-ink);-webkit-font-smoothing:antialiased}
.zds-ans p{margin:0}
.zds-ans b{font-weight:600;font-size:15px;letter-spacing:-.005em}
.zds-ans .zds-ans__sub{margin:28px 0 12px;padding-left:4px;font-size:12.5px;font-weight:500;color:var(--a-muted)}
.zds-ans__list{display:flex;flex-direction:column;gap:8px}
.zds-ans__item{display:flex;align-items:center;gap:20px;padding:16px 20px 16px 16px;border-radius:16px;background:var(--a-soft)}
.zds-ans__pic{flex:none;position:relative;width:132px;height:76px;border-radius:8px;background:var(--a-pic);overflow:hidden}
.zds-ans__fit{position:absolute;left:0;top:0;display:flex;width:max-content;max-width:480px;transform-origin:0 0;pointer-events:none}
.zds-ans__fit:not([data-zds-fit]){left:50%;top:50%;transform:translate(-50%,-50%) scale(.72)}
.zds-ans__fit>*{position:relative!important;inset:auto!important;transform:none!important;margin:0!important;animation:none!important;opacity:1!important;visibility:visible!important}
.zds-ans__pic [data-zds-hl]{outline:2px solid var(--z-ds-color-text-100);outline-offset:3px;border-radius:999px}
.zds-ans__none{color:var(--a-muted)}
.zds-ans__txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.zds-ans__name{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.zds-ans__status{padding:0 6px;border-radius:6px;background:color-mix(in srgb,var(--a-ink) 7%,transparent);color:var(--a-muted);font-size:11.5px;font-weight:500;line-height:18px}
.zds-ans__status--ready{background:light-dark(rgba(31,122,77,.12),rgba(110,214,154,.14));color:light-dark(#1b6a41,#86d6a7)}
.zds-ans__meta{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:13.5px;color:var(--a-muted)}
.zds-ans__ext{width:10px;height:10px;margin-left:6px;opacity:.55}
.zds-ans__act{flex:none;display:flex;gap:8px}
.zds-ans__btn{display:inline-flex;align-items:center;height:32px;padding:0 12px;border:1px solid transparent;border-radius:8px;background:var(--a-btn);color:var(--a-ink);font:inherit;font-size:13px;font-weight:500;text-decoration:none;cursor:pointer;transition:background-color .15s ease-out}
@media (prefers-reduced-motion:no-preference){.zds-ans__btn{transition:background-color .15s ease-out,scale .15s ease-out}.zds-ans__btn:not(:disabled):active{scale:.96}}
@media (hover:hover){.zds-ans__btn:hover{background:color-mix(in srgb,var(--a-ink) 14%,transparent)}.zds-ans__btn--pri:hover{background:color-mix(in srgb,var(--a-ink) 86%,transparent)}}
.zds-ans__btn--pri{padding:0 16px;background:var(--a-ink);color:light-dark(#ffffff,#1f1e1d)}
.zds-ans__btn:focus-visible{outline:2px solid var(--a-ink);outline-offset:2px}
.zds-ans__empty{margin-top:8px!important}
.zds-ans__gap{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;margin-top:20px;padding:0 0 0 4px}
.zds-ans__gap p{flex:1;min-width:200px;color:var(--a-muted)}
@media (max-width:560px){.zds-ans{padding:12px 12px 0}.zds-ans__item{flex-wrap:wrap;gap:12px;padding:12px}.zds-ans__pic{width:100px;height:58px}.zds-ans__act{width:100%}}`;
