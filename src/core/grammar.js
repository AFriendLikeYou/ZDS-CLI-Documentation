// @ts-check
import { LAYOUT_RULES } from './layout-rules.js';
// Grammatik über einzelne Bausteine hinaus (Brief „ZDS als Grammatik“, 02.12.2026): Rollen statt
// „Inhalt“, Abstände nach Beziehung und Kompositionsregeln (Anzahl, Reihenfolge, Abhängigkeit).
// Eine Quelle für zds check (Markup), die Plan-Prüfung (Werte), zds component, das Manifest
// (dist/grammar.json) und die Doku. Regeln der einzelnen Bausteine bleiben in deren Definition.

/** Fassung von Rollen, Matrix und Regeln; ändert sich mit jeder inhaltlichen Änderung hier. */
export const GRAMMAR_VERSION = '2026-12-02';

/**
 * Rollen: wofür ein Baustein an einer Stelle steht. Vorlagen (contract.slots) und Regeln nennen
 * Rollen, nicht Bausteine; welche Bausteine eine Rolle spielen dürfen, steht hier.
 * @type {Record<string, { label: string, slugs: string[], when?: string }>}
 */
export const ROLES = {
	field: {
		label: 'Eingabefeld',
		slugs: ['input', 'textarea', 'select', 'stepper', 'date-picker']
	},
	legal: {
		label: 'Rechtliches (Einwilligung, AGB, Datenschutz)',
		slugs: ['checkbox'],
		when: 'Häkchen mit Link in der Beschriftung oder mit Datenschutz, AGB, Einwilligung oder Widerruf im Text'
	},
	'primary-action': {
		label: 'Hauptaktion',
		slugs: ['button'],
		when: 'button mit variant=primary'
	},
	'secondary-action': {
		label: 'Leise Alternative',
		slugs: ['text-button', 'button'],
		when: 'text-button oder button mit variant=default'
	},
	heading: { label: 'Überschrift', slugs: ['page-header', 'section'] },
	body: { label: 'Fließtext', slugs: ['text-block'] },
	media: { label: 'Bild, Ton, Video', slugs: ['article-image', 'gallery-image', 'audio-player'] },
	meta: { label: 'Angaben zum Inhalt', slugs: ['tag', 'breadcrumbs'] },
	feedback: { label: 'Rückmeldung', slugs: ['notice-box', 'toast-message'] }
};

/**
 * Abstand nach Beziehung (Brief 4.4). step ist der Vorschlag aus dem Brief und NICHT final: Ob die
 * Stufen aus den Spacing-Rollen der „ZDS Überarbeitung“ oder aus dem heutigen stack kommen, ist offen
 * (Offene Frage 1). today nennt, was das Paket heute an dieser Stelle setzt, damit man die Lücke
 * zwischen Vorschlag und Bestand sieht; stackGap, womit ein Bauplan die Beziehung heute ausdrückt.
 * @type {{ id: string, relation: string, example: string, role: 'stack' | 'inline' | 'inset',
 *   step: string, token: string, today: string, stackGap?: string, status: 'proposal' }[]}
 */
export const SPACING_RELATIONS = [
	{
		id: 'belongs-together',
		relation: 'gehört zusammen',
		example: 'Label → Feld, Feld → Hinweis',
		role: 'stack',
		step: 'xxs',
		token: '--z-ds-space-xxs',
		today: '--z-ds-space-8 in input, textarea, select (eine Stufe weiter als der Vorschlag)',
		status: 'proposal'
	},
	{
		id: 'siblings',
		relation: 'Geschwister gleicher Art',
		example: 'Feld → Feld',
		role: 'stack',
		step: 'medium',
		token: '--z-ds-space-m',
		today: 'stack gap=medium (--z-ds-space-m)',
		stackGap: 'medium',
		status: 'proposal'
	},
	{
		id: 'before-actions',
		relation: 'Element → Aktionsreihe',
		example: 'letztes Feld → Knopfreihe',
		role: 'stack',
		step: 'large',
		token: '--z-ds-space-xl',
		today:
			'meist derselbe stack wie die Felder (gap=medium); eigener Abstand nur mit geschachteltem stack',
		stackGap: 'large',
		status: 'proposal'
	},
	{
		id: 'side-by-side',
		relation: 'nebeneinander',
		example: 'Button ↔ Text Button',
		role: 'inline',
		step: 'small',
		token: '--z-ds-space-s',
		today: 'stack direction=horizontal mit gap=medium (--z-ds-space-m), small gibt es als Wert',
		stackGap: 'small',
		status: 'proposal'
	},
	{
		id: 'sections',
		relation: 'Abschnitt → Abschnitt',
		example: 'Formular → Fußnote',
		role: 'stack',
		step: 'xl',
		token: '--z-ds-space-xl',
		today: 'section regelt den Abstand selbst; im stack gap=large (--z-ds-space-xl)',
		stackGap: 'large',
		status: 'proposal'
	},
	{
		id: 'inset',
		relation: 'Innenabstand',
		example: 'Karte, Box',
		role: 'inset',
		step: 'medium',
		token: '--z-ds-space-m',
		today: 'je Baustein fest im CSS (box, notice-box, card); kein eigener Wert im Bauplan',
		status: 'proposal'
	}
];

/** @typedef {import('./check.js').CheckContext} Ctx */
/** @typedef {import('./types.js').Finding} Finding */

const classes = (/** @type {any} */ el) => (el.getAttribute?.('class') ?? '').split(/\s+/);
const has = (/** @type {any} */ el, /** @type {string} */ cls) => classes(el).includes(cls);
/** Stelle im Quelltext, zum Vergleichen der Reihenfolge. */
const at = (/** @type {any} */ el) => el.range?.[0] ?? 0;
const tag = (/** @type {any} */ el) => String(el.tagName ?? '').toLowerCase();

/** Formulare, für die die Regeln gelten: das Suchfeld hat seinen eigenen Aufbau. */
const forms = (/** @type {any} */ root) =>
	root.querySelectorAll('form').filter((/** @type {any} */ f) => !has(f, 'z-search-form'));

const FIELD_SELECTOR =
	'input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]):not([type=checkbox]):not([type=radio]), select, textarea';
const LEGAL_WORDS = /datenschutz|\bagb\b|einwillig|nutzungsbedingung|widerruf|geschäftsbedingung/i;

/** Rechtliches Häkchen: mit Link in der Beschriftung oder einem der Wörter. @param {any} form */
const legalBoxes = (form) =>
	form
		.querySelectorAll('.z-checkbox')
		.filter(
			(/** @type {any} */ box) =>
				Boolean(box.querySelector('a')) || LEGAL_WORDS.test(box.text ?? '')
		);

const primaries = (/** @type {any} */ scope) =>
	scope
		.querySelectorAll('.z-button--primary')
		.filter((/** @type {any} */ el) => !el.hasAttribute('hidden'));

/** Block eines Felds mit seinem Fehlertext: [Klasse des Felds, Wurzel, Fehler-Teil, Slug]. */
const FIELD_BLOCKS = /** @type {const} */ ([
	['z-input__field', 'z-input', 'z-input__error', 'input'],
	['z-textarea__field', 'z-textarea', 'z-textarea__error', 'textarea'],
	['z-select__field', 'z-select', 'z-select__error', 'select']
]);

/**
 * Kompositionsregeln im Format des Briefs (4.3): id, scope, rule, severity, why, fix, source. Dazu
 * components (bei welchen Bausteinen zds component die Regel mitliefert), check (Markup) und values
 * (Werte eines Bausteins im Bauplan, bevor Markup entsteht).
 * @type {{ id: string, scope: string, kind: 'count' | 'order' | 'dependency', rule: string,
 *   severity: 'error' | 'warn', text: string, why: string, fix: string, source: string,
 *   components: string[], check?: (ctx: Ctx) => Finding[],
 *   values?: (slug: string, values: Record<string, unknown>) => string | null }[]}
 */
export const COMPOSITION_RULES = [
	{
		id: 'form/one-primary',
		scope: 'form',
		kind: 'count',
		rule: 'count(role=primary-action) <= 1',
		severity: 'error',
		text: 'Ein Formular hat höchstens eine Hauptaktion (Button Primary).',
		why: 'Eine Hauptaktion pro Formular, sonst weiß niemand, was zu tun ist.',
		fix: 'Die zweite Aktion als text-button oder als button mit variant=default setzen.',
		source: 'Brief „ZDS als Grammatik“ 4.3; Figma-Frame „★ Regelvorschläge“ / Anti-Muster',
		components: ['button', 'text-button'],
		check: ({ root, line }) =>
			forms(root)
				.map((form) => primaries(form))
				.filter((list) => list.length > 1)
				.map((list) => ({
					rule: 'form/one-primary',
					level: /** @type {const} */ ('error'),
					line: line(list[1]),
					message: `${list.length} Hauptaktionen (Button Primary) in einem Formular: Es ist nicht klar, welche das Formular abschließt.`,
					suggestion:
						'Eine bleibt Primary. Die andere als Text Button (zds render text-button) oder als Button mit variant=default setzen.'
				}))
	},
	{
		id: 'form/order',
		scope: 'form',
		kind: 'order',
		rule: 'order(role=field, role=legal, role=primary-action)',
		severity: 'warn',
		text: 'Reihenfolge im Formular: erst die Felder, dann das Rechtliche (Häkchen für Datenschutz oder AGB), dann die Hauptaktion.',
		why: 'Wer zustimmt, soll wissen, wozu: Die Einwilligung steht nach den Angaben und direkt vor dem Absenden.',
		fix: 'Das Häkchen hinter das letzte Feld und vor die Knopfreihe setzen.',
		source: 'Brief „ZDS als Grammatik“ 5.3; Vorlagen order-form und newsletter-form',
		components: ['checkbox', 'input', 'textarea', 'select', 'button'],
		check: ({ root, line }) =>
			forms(root).flatMap((form) => {
				const legal = legalBoxes(form);
				if (!legal.length) return [];
				const fields = form.querySelectorAll(FIELD_SELECTOR);
				const action = primaries(form)[0];
				return legal
					.map((box) => {
						const before = fields.filter((/** @type {any} */ f) => at(f) > at(box)).length;
						const afterAction = action && at(box) > at(action);
						if (!before && !afterAction) return null;
						return {
							rule: 'form/order',
							level: /** @type {const} */ ('warn'),
							line: line(box),
							message: afterAction
								? 'Das Häkchen für das Rechtliche steht hinter der Hauptaktion: Man sendet ab, bevor man es sieht.'
								: `Das Häkchen für das Rechtliche steht vor ${before === 1 ? 'einem Feld' : `${before} Feldern`}: Zugestimmt wird, bevor die Angaben gemacht sind.`,
							suggestion:
								'Reihenfolge Felder → Rechtliches → Hauptaktion: das Häkchen hinter das letzte Feld und vor die Knopfreihe setzen.'
						};
					})
					.filter((f) => f !== null);
			})
	},
	{
		id: 'form/required-error-text',
		scope: 'field',
		kind: 'dependency',
		rule: 'required => errorText',
		severity: 'warn',
		text: 'Ein Pflichtfeld (required) bringt einen eigenen Fehlertext mit, der sagt, was fehlt.',
		why: 'Bleibt ein Pflichtfeld leer, muss die Meldung sagen, was zu tun ist; die Vorgabe des Bausteins passt fast nie zum Feld.',
		fix: 'errorText setzen, etwa „Bitte geben Sie Ihre E-Mail-Adresse ein.“',
		source: 'Brief „ZDS als Grammatik“ 4.3; Rezept form (Zustand fehler)',
		components: ['input', 'textarea', 'select'],
		check: ({ root, byClass, line, ancestor }) =>
			// Nur im Formular: Ein einzeln gezeigtes Feld mit required ist ein Beispiel des Bausteins.
			forms(root).length
				? FIELD_BLOCKS.flatMap(([field, block, error, slug]) =>
						byClass(field)
							.filter((el) => el.hasAttribute('required'))
							.filter((el) => ancestor(el, (n) => tag(n) === 'form'))
							.filter((el) => {
								const own = ancestor(el, (n) => has(n, block));
								return !own?.querySelectorAll(`.${error}`).some((e) => e.text.trim());
							})
							.map((el) => ({
								rule: 'form/required-error-text',
								level: /** @type {const} */ ('warn'),
								line: line(el),
								message:
									'Pflichtfeld ohne eigenen Fehlertext: Bleibt es leer, sagt niemand, was fehlt.',
								suggestion: `errorText setzen (zds render ${slug} --set required=true --set errorText="Bitte …"); er bleibt versteckt, bis das Feld als falsch markiert ist.`
							}))
					)
				: [],
		values: (slug, values) =>
			ROLES.field.slugs.includes(slug) &&
			on(values.required) &&
			'errorText' in values === false &&
			['input', 'textarea', 'select'].includes(slug)
				? `${slug} ist Pflichtfeld (required), hat aber keinen eigenen errorText.`
				: null
	},
	{
		id: 'form/submit-in-form',
		scope: 'action',
		kind: 'dependency',
		rule: 'type=submit => inside(<form>)',
		severity: 'error',
		text: 'Ein Absenden-Knopf (type="submit") steht in einem <form> oder hängt per form-Attribut an einem.',
		why: 'Außerhalb eines Formulars sendet der Knopf nichts ab; Eingabetaste und Pflichtfeld-Prüfung des Browsers greifen nicht.',
		fix: 'Felder und Knopf in ein <form> setzen (im Bauplan als rohe Zeilen "<form action=…>" und "</form>") oder type="button" nehmen.',
		source: 'Brief „ZDS als Grammatik“ 4.3; Rezept form (Stelle Gruppen)',
		components: ['button'],
		check: ({ root, line, ancestor }) => {
			// Ein einzeln gezeigter Knopf ist ein Beispiel des Bausteins: erst melden, wenn Felder,
			// ein Formular oder eine ganze Seite dabeistehen.
			const context =
				root.querySelector('form') ??
				root.querySelector('main') ??
				root.querySelector(FIELD_SELECTOR);
			if (!context) return [];
			const page = root.querySelector('form') ?? root.querySelector('main');
			return (
				root
					.querySelectorAll('button[type="submit"], input[type="submit"]')
					.filter((el) => !el.hasAttribute('form') && !ancestor(el, (n) => tag(n) === 'form'))
					// Der Knopf im Feld (input mit action, etwa „Suchen“) gehört zum Beispiel des Bausteins,
					// solange weder Formular noch Seite darum stehen.
					.filter((el) => page || !ancestor(el, (n) => has(n, 'z-input')))
					.map((el) => ({
						rule: 'form/submit-in-form',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Absenden-Knopf (type="submit") außerhalb eines <form>: Er sendet nichts ab.',
						suggestion:
							'Felder und Knopf mit <form action="…" method="post"> … </form> umschließen. Löst der Knopf nur eine Aktion auf der Seite aus: type="button".'
					}))
			);
		}
	},
	{
		id: 'form/link-href',
		scope: 'field',
		kind: 'dependency',
		rule: 'linkText => href',
		severity: 'error',
		text: 'Ein Link in der Beschriftung (linkText) braucht sein Ziel (href).',
		why: 'Ohne Ziel entsteht kein Link: „Datenschutzerklärung“ bleibt bloßer Text, und niemand kann nachlesen, wozu er zustimmt.',
		fix: 'href setzen (https://…, Pfad oder mailto:); ist die Adresse noch offen, den Platzhalter /adresse-1 nehmen und im Bericht nennen.',
		source: 'Brief „ZDS als Grammatik“ 4.3; Definition checkbox (linkText, href)',
		components: ['checkbox'],
		values: (slug, values) =>
			slug === 'checkbox' && String(values.linkText ?? '').trim() && !validHref(values.href)
				? `checkbox hat linkText „${String(values.linkText).trim()}“, aber kein gültiges href: Der Link entfällt.`
				: null
	}
];

const on = (/** @type {unknown} */ v) => v === true || v === 'true';
const validHref = (/** @type {unknown} */ v) =>
	/^(https?:\/\/|mailto:|\/|#.)/.test(String(v ?? '').trim());

/** Regel ohne Prüf-Funktionen, als Daten für Manifest, zds component und Doku. */
const asData = (/** @type {(typeof COMPOSITION_RULES)[number]} */ r) => ({
	id: r.id,
	scope: r.scope,
	kind: r.kind,
	rule: r.rule,
	severity: r.severity,
	text: r.text,
	why: r.why,
	fix: r.fix,
	source: r.source,
	components: r.components,
	checkedBy: [
		r.check ? 'zds check' : null,
		r.values ? 'Plan-Prüfung (zds_preview, zds render --plan)' : null
	]
		.filter(Boolean)
		.join(', ')
});

/** Kompositionsregeln, die einen Baustein betreffen. @param {string} slug */
export const compositionRulesFor = (slug) =>
	COMPOSITION_RULES.filter((r) => r.components.includes(slug)).map(asData);

/** Befunde am Markup. @param {Ctx} ctx @returns {Finding[]} */
export const compositionFindings = (ctx) =>
	// Dazu die Layout-Regeln hinter Schaltern (layout-rules.js): Sie prüfen mit, stehen aber erst nach
	// bestandener A/B-Messung in COMPOSITION_RULES (und damit in Manifest und Doku).
	[...COMPOSITION_RULES, ...LAYOUT_RULES].flatMap((r) => (r.check ? r.check(ctx) : []));

/**
 * Befunde an den Werten eines Bausteins im Bauplan (Abhängigkeiten zwischen Eigenschaften).
 * @param {string} slug @param {Record<string, unknown>} values
 * @returns {{ rule: string, level: 'error' | 'warn', message: string, suggestion: string }[]}
 */
export function valueFindings(slug, values = {}) {
	const out = [];
	for (const r of COMPOSITION_RULES) {
		const message = r.values?.(slug, values);
		if (message) out.push({ rule: r.id, level: r.severity, message, suggestion: r.fix });
	}
	return out;
}

/** Alles als Daten: dist/grammar.json und das Feld grammar im Manifest. */
export const grammar = () => ({
	version: GRAMMAR_VERSION,
	note: 'Rollen, Abstände nach Beziehung und Kompositionsregeln. Die Stufen der Abstandsmatrix sind Vorschläge (status proposal), bis das Team sie freigibt.',
	roles: ROLES,
	spacing: SPACING_RELATIONS,
	rules: COMPOSITION_RULES.map(asData)
});
