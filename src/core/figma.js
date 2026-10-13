// @ts-check
/**
 * Abgleich Figma ↔ Code. Die Figma-Seite ist eine Momentaufnahme
 * (`<slug>.figma.json`, per `npm run figma:pull` aus der REST-API), die Code-Seite
 * ist die Definition. Ob die Verknüpfung stimmt, wird hier BERECHNET — es gibt
 * kein von Hand gesetztes „geprüft“-Flag, das veralten könnte.
 */

/**
 * @typedef {object} FigmaVariant
 * @property {string} name
 * @property {Record<string, string>} values   z. B. { Type: 'Primary', State: 'Hover' }
 * @property {number} w
 * @property {number} h
 * @property {number[] | null} pad              [oben, rechts, unten, links]
 * @property {number | null} gap
 * @property {number} radius
 * @property {{ hex: string, token?: string } | null} fill
 * @property {number} opacity
 * @property {{ hex?: string, token?: string, size?: number, weight?: number, font?: string, lineHeight?: string } | null} label
 * @property {number} iconSlots
 */

/** @param {any} raw */
export function normalizeSnapshot(raw) {
	/** @type {FigmaVariant[]} */
	const variants = raw.variants.map((/** @type {any} */ v) => {
		const values = Object.fromEntries(
			String(v.name)
				.split(',')
				.map((pair) => pair.split('=').map((s) => s.trim()))
		);
		const label = (v.children ?? []).find((/** @type {any} */ c) => c.type === 'TEXT');
		return {
			name: v.name,
			values,
			w: v.w,
			h: v.h,
			pad: v.layout?.pad ?? null,
			gap: v.layout?.gap ?? null,
			radius: v.radius ?? 0,
			fill: v.fills?.[0] ?? null,
			opacity: v.opacity ?? 1,
			label: label
				? {
						hex: label.fills?.[0]?.hex,
						token: label.fills?.[0]?.token,
						size: label.text?.size,
						weight: label.text?.weight,
						font: label.text?.font,
						lineHeight: label.text?.lineHeight
					}
				: null,
			iconSlots: (v.children ?? []).filter((/** @type {any} */ c) => c.type === 'INSTANCE').length
		};
	});
	return { meta: raw.meta ?? {}, set: raw.set, props: raw.props, variants };
}

/**
 * `figma`-Angabe einer Prop lesen: 'Type' (eigene Property) oder 'State=Disabled'
 * (Ausprägung einer Variant-Property).
 * @param {string} spec
 */
const parseSpec = (spec) => {
	const [prop, value] = spec.split('=');
	return { prop: prop.trim(), value: value?.trim() };
};

/**
 * @param {import('./types.js').ComponentDef} def
 * @param {ReturnType<typeof normalizeSnapshot>} snap
 */
export function figmaDiff(def, snap) {
	const stateProp = def.figma?.stateProp;
	const used = new Set(stateProp ? [stateProp] : []);
	/** @type {any[]} */
	const props = [];

	for (const [key, p] of Object.entries(def.props)) {
		if (p.type === 'text' && p.internal) continue;
		if (!p.figma) {
			props.push({ code: key, figma: null, status: 'nur-code', note: 'Kein Gegenstück in Figma.' });
			continue;
		}
		const { prop, value } = parseSpec(p.figma);
		used.add(prop);
		const fp = snap.props[prop];
		if (!fp) {
			props.push({
				code: key,
				figma: p.figma,
				status: 'fehlt',
				note: `Figma hat keine Property „${prop}“.`
			});
			continue;
		}
		if (value) {
			const ok = (fp.options ?? []).includes(value);
			props.push({
				code: key,
				figma: p.figma,
				status: ok ? 'ok' : 'fehlt',
				note: ok ? `über ${prop}=${value}` : `„${value}“ fehlt in ${prop}.`
			});
			continue;
		}
		const row = {
			code: key,
			figma: prop,
			figmaType: fp.type,
			status: 'ok',
			options: /** @type {any[]} */ ([])
		};
		const expected = { enum: 'VARIANT', text: 'TEXT', boolean: 'BOOLEAN' }[p.type];
		if (fp.type !== expected) {
			row.status = 'abweichend';
			row.note = `Figma-Typ ${fp.type}, erwartet ${expected}.`;
		}
		if (p.type === 'enum') {
			const mapped = new Set();
			for (const [codeValue, option] of Object.entries(p.options)) {
				const figmaValue = option.figma ?? option.label;
				mapped.add(figmaValue);
				row.options.push({
					code: codeValue,
					figma: figmaValue,
					status: (fp.options ?? []).includes(figmaValue) ? 'ok' : 'fehlt'
				});
			}
			for (const figmaValue of fp.options ?? [])
				if (!mapped.has(figmaValue))
					row.options.push({ code: null, figma: figmaValue, status: 'nur-figma' });
			if (row.options.some((o) => o.status !== 'ok')) row.status = 'abweichend';
		}
		props.push(row);
	}
	for (const [name, fp] of Object.entries(snap.props)) {
		if (used.has(name)) continue;
		const single = fp.type === 'VARIANT' && (fp.options ?? []).length === 1;
		props.push({
			code: null,
			figma: name,
			figmaType: fp.type,
			status: single ? 'info' : 'nur-figma',
			note: single
				? `Nur eine Ausprägung („${fp.options[0]}“).`
				: 'In Figma, im Code nicht umgesetzt.'
		});
	}

	const figmaStates = stateProp ? (snap.props[stateProp]?.options ?? []) : [];
	const seen = new Set();
	const states = Object.entries(def.states).map(([key, s]) => {
		if (s.figma) seen.add(s.figma);
		const inFigma = !!s.figma && figmaStates.includes(s.figma);
		const status =
			inFigma && s.implemented
				? 'ok'
				: inFigma
					? 'nur-figma'
					: s.implemented
						? 'nur-code'
						: 'weder';
		return {
			code: key,
			label: s.label,
			figma: inFigma ? s.figma : null,
			implemented: s.implemented,
			status,
			note: s.note
		};
	});
	for (const name of figmaStates)
		if (!seen.has(name))
			states.push({
				code: null,
				label: name,
				figma: name,
				implemented: false,
				status: 'nur-figma'
			});

	// Jede Figma-Variante auf Code-Werte abbilden — Grundlage des Sichtvergleichs.
	const axes = /** @type {[string, import('./types.js').EnumProp][]} */ (
		Object.entries(def.props).filter(
			([, p]) => p.type === 'enum' && p.figma && !p.figma.includes('=')
		)
	);
	const variants = snap.variants.map((v) => {
		/** @type {Record<string, string>} */
		const values = {};
		for (const [key, p] of axes) {
			const hit = Object.entries(p.options).find(
				([, o]) => (o.figma ?? o.label) === v.values[/** @type {string} */ (p.figma)]
			);
			if (!hit) return { ...v, code: null };
			values[key] = hit[0];
		}
		const state = stateProp
			? Object.entries(def.states).find(([, s]) => s.figma === v.values[stateProp])
			: undefined;
		return { ...v, code: { values, state: state?.[0] ?? Object.keys(def.states)[0] } };
	});

	const isIssue = (/** @type {string} */ s) => !['ok', 'info', 'nur-code'].includes(s);
	const issues = [
		...props
			.filter((p) => isIssue(p.status))
			.map((p) => `${p.figma ?? p.code}: ${p.note ?? p.status}`),
		...states
			.filter((s) => isIssue(s.status))
			.map(
				(s) =>
					`Zustand ${s.label}: ${s.status === 'weder' ? 'weder in Figma noch im CSS' : 'nur in Figma'}`
			)
	];
	return { props, states, variants, issues };
}
