// @ts-check
import { escapeHtml } from '../../core/instantiate.js';

// Fehlerzustand und Link in der Beschriftung nach zeit.de (lokale Kopie vom 2026-11-30):
// Rand in der Fehlerfarbe wie input.error in base.css, Fehlertext wie .newsletter-signup__error
// (newslettersignup.css), Link unterstrichen wie .newsletter-signup__datapolicy a.

/** Fertigen Text gegen erneutes Füllen schützen. */
const safe = (/** @type {string} */ t) => t.replaceAll('{', '&#123;').replaceAll('}', '&#125;');

/** Beschriftung, darin linkText als Link; steht linkText nicht darin, folgt der Link am Ende. */
const labelBody = (/** @type {Record<string, any>} */ v) => {
	const label = String(v.label ?? '');
	const linkText = String(v.linkText ?? '').trim();
	const href = String(v.href ?? '').trim();
	if (!linkText || !/^(https?:\/\/|mailto:|\/|#)/.test(href)) return safe(escapeHtml(label));
	const link = `<a href="${escapeHtml(href)}">${escapeHtml(linkText)}</a>`;
	const at = label.indexOf(linkText);
	return safe(
		at < 0
			? `${escapeHtml(label)} ${link}`
			: escapeHtml(label.slice(0, at)) + link + escapeHtml(label.slice(at + linkText.length))
	);
};

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'checkbox',
	name: 'Checkbox',
	category: 'Formular',
	level: 'atom',
	root: 'z-checkbox',
	extraClasses: [
		'z-checkbox__input',
		'z-checkbox__label',
		'z-checkbox--small',
		'z-checkbox--error',
		'z-checkbox__error'
	],
	files: { css: 'checkbox.css' },
	template:
		'<label class="z-checkbox{classes}"><input class="z-checkbox__input" type="checkbox"{nameAttr}{invalid}{attrs}><span class="z-checkbox__label">{labelBody}</span></label>{errorBlock}',
	props: {
		size: {
			type: 'enum',
			default: 'default',
			description:
				'small: 12 px Schrift und kleineres Kästchen, für Listen in einem Aufklapper wie „Datum eingrenzen“ (filter-menu). Sonst default.',
			options: {
				default: { label: 'Normal' },
				small: { label: 'Klein', class: 'z-checkbox--small' }
			}
		},
		label: {
			type: 'text',
			default: 'Newsletter abonnieren',
			description: 'Sichtbare Beschriftung. Sie sagt, wofür man den Haken setzt.'
		},
		linkText: {
			type: 'text',
			default: '',
			description:
				'Teil der Beschriftung, der ein Link wird, etwa „Datenschutzerklärung“ in „Ich habe die Datenschutzerklärung gelesen.“ (unterstrichen wie auf zeit.de). Steht er nicht in label, hängt der Baustein den Link hinten an: label dann ohne das Wort schreiben („Ich habe gelesen:“). Leer: kein Link.'
		},
		href: {
			type: 'text',
			onlyWith: 'linkText',
			default: 'https://datenschutz.zeit.de/zon',
			description:
				'Ziel des Links in der Beschriftung (nur mit linkText): https://…, mailto:, Pfad oder Anker; sonst bleibt der Text ohne Link.'
		},
		name: {
			type: 'text',
			default: '',
			description: 'name beim Absenden (etwa publish). Leer: kein name-Attribut.'
		},
		value: {
			type: 'text',
			default: '',
			description: 'Wert beim Absenden, wenn der Haken gesetzt ist. Leer: der Browser schickt „on“.'
		},
		checked: {
			type: 'boolean',
			default: false,
			description: 'Haken gesetzt (nativ als Attribut).',
			attr: 'checked',
			figma: 'Checked=True'
		},
		disabled: {
			type: 'boolean',
			default: false,
			description: 'Sperrt die Checkbox (nativ). Sie lässt sich nicht mehr ändern.',
			attr: 'disabled',
			figma: 'State=Disabled'
		},
		required: {
			type: 'boolean',
			default: false,
			description:
				'Muss gesetzt sein, bevor das Formular abgeschickt wird (nativ). Der Browser verhindert das Absenden und sagt, was fehlt.',
			attr: 'required'
		},
		error: {
			type: 'boolean',
			default: false,
			description:
				'Fehlerzustand: Kästchen mit Rand in der Fehlerfarbe, darunter der Fehlertext (aria-invalid und aria-describedby am Kästchen). Etwa wenn eine Pflicht-Zusage beim Absenden fehlt.',
			class: 'z-checkbox--error',
			vars: {
				invalid: ['', ' aria-invalid="true" aria-describedby="{id}-error"'],
				errorBlock: ['', '\n<p class="z-checkbox__error" id="{id}-error">{errorText}</p>']
			}
		},
		errorText: {
			type: 'text',
			onlyWith: 'error',
			example: true,
			default: 'Bitte bestätigen Sie, dass Sie die Datenschutzerklärung gelesen haben.',
			description: 'Sagt, was fehlt und was zu tun ist (nur mit error). Nicht nur „Fehler“.'
		},
		id: {
			type: 'text',
			onlyWith: 'error',
			default: 'checkbox-1',
			description:
				'Kennung, die das Kästchen mit dem Fehlertext verbindet (nur mit error). Je Checkbox auf einer Seite eindeutig.',
			internal: true
		}
	},
	// name und value nur, wenn gesetzt: Ein leeres name="" würde den Haken beim Absenden verschlucken.
	derive: (v) => {
		const name = String(v.name ?? '').trim();
		const value = String(v.value ?? '').trim();
		return {
			labelBody: labelBody(v),
			nameAttr: `${name ? ` name="${escapeHtml(name)}"` : ''}${value ? ` value="${escapeHtml(value)}"` : ''}`
		};
	},
	states: {
		default: { label: 'Ruhe', implemented: true, figma: 'Unchecked' },
		checked: {
			label: 'Checked',
			implemented: true,
			values: { checked: true },
			figma: 'Checked'
		},
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-checkbox__input',
			figma: 'Hover'
		},
		focus: {
			label: 'Focus',
			implemented: true,
			force: [':focus-visible'],
			target: 'z-checkbox__input',
			figma: 'Focused'
		},
		disabled: {
			label: 'Disabled',
			implemented: true,
			values: { disabled: true },
			figma: 'Disabled'
		},
		error: {
			label: 'Fehler',
			implemented: true,
			values: { error: true }
		}
	},
	rules: [
		{
			id: 'checkbox/error-text',
			fix: 'Unter dem Label einen Absatz .z-checkbox__error mit dem Fehlertext ergänzen und per aria-describedby verbinden (zds render checkbox --set error=true).',
			level: 'error',
			text: 'Eine Checkbox mit aria-invalid="true" braucht einen sichtbaren Fehlertext, auf den aria-describedby zeigt.',
			check: ({ byClass, line, root }) =>
				byClass('z-checkbox__input')
					.filter((el) => el.getAttribute('aria-invalid') === 'true')
					.filter((el) => {
						const ids = String(el.getAttribute('aria-describedby') ?? '').split(/\s+/);
						return !ids.some((id) => {
							const target = id && root.querySelector(`[id="${id}"]`);
							return target && !target.hasAttribute('hidden') && target.textContent.trim();
						});
					})
					.map((el) => ({
						rule: 'checkbox/error-text',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Checkbox als fehlerhaft markiert, aber ohne sichtbaren Fehlertext.',
						suggestion:
							'Absatz .z-checkbox__error mit dem Fehlertext unter das Label setzen und per aria-describedby verbinden.'
					}))
		},
		{
			id: 'checkbox/label',
			fix: 'Einen kurzen Satz ergänzen, z. B. „Newsletter abonnieren“.',
			level: 'error',
			text: 'Eine Checkbox braucht eine sichtbare Beschriftung, die im Label steht.',
			check: ({ byClass, line }) =>
				byClass('z-checkbox')
					.filter((el) => !el.textContent.trim())
					.map((el) => ({
						rule: 'checkbox/label',
						level: 'error',
						line: line(el),
						message: '.z-checkbox ohne Text: Screenreader sagen nur „Kontrollkästchen“.',
						suggestion: 'Einen kurzen Satz ergänzen, z. B. „Newsletter abonnieren“.'
					}))
		},
		{
			id: 'checkbox/element',
			fix: '<label class="z-checkbox"><input class="z-checkbox__input" type="checkbox"><span class="z-checkbox__label">…</span></label>',
			level: 'error',
			text: '.z-checkbox ist ein <label> um ein <input type="checkbox">, kein <div> oder <span>.',
			check: ({ byClass, line }) =>
				byClass('z-checkbox')
					.filter(
						(el) =>
							el.tagName.toLowerCase() !== 'label' || !el.querySelector('input[type="checkbox"]')
					)
					.map((el) => ({
						rule: 'checkbox/element',
						level: 'error',
						line: line(el),
						message: `.z-checkbox auf <${el.tagName.toLowerCase()}> ohne <input type="checkbox"> im Label: Klick auf den Text und Tastatur greifen nicht.`,
						suggestion:
							'<label class="z-checkbox"><input class="z-checkbox__input" type="checkbox"><span class="z-checkbox__label">…</span></label>'
					}))
		}
	],
	related: ['button', 'input'],
	figma: {
		url: 'https://www.figma.com/design/noSbKhOFRaqQh8eyCEqgim/%E2%9D%96-ZDS?node-id=973-945',
		// Für „Nach Figma ablegen“: In Figma ist die Checkbox nur das Kästchen, die Beschriftung steht daneben.
		key: '6f3b39e18a525f22815d6c6e5dae65b17d10853c',
		label: { prop: 'label', place: 'beside', link: 'linkText' },
		stateProp: 'State'
	},
	anatomy: {
		parts: [
			{
				selector: '.z-checkbox__input',
				label: 'Kästchen',
				text: 'Quadrat mit dünnem Rand; mit Haken gefüllt in der Textfarbe.',
				properties: ['border', 'border-radius', 'background-color', 'width', 'height']
			},
			{
				selector: '.z-checkbox__error',
				label: 'Fehlertext',
				text: 'Unter der Checkbox, 14 px in der Fehlerfarbe, 0,75 rem Abstand nach oben (wie .newsletter-signup__error).',
				properties: ['color', 'font-size', 'margin-top']
			},
			{
				selector: '.z-checkbox__label',
				target: 'text',
				label: 'Beschriftung',
				text: 'Steht neben dem Kästchen; ein Klick darauf setzt den Haken ebenfalls.',
				properties: ['color', 'font-size', 'line-height']
			}
		]
	},
	provenance: {
		source:
			'Nach Figma (ZDS, Checkbox 973:945), 25.11.2026. Fehlerzustand und Link in der Beschriftung nach zeit.de-Stylesheets, lokale Kopie vom 2026-11-30: base.css (input.error), newslettersignup.css (.newsletter-signup__error, .newsletter-signup__datapolicy a)'
	}
};
