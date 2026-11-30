// @ts-check
// Theme-Vertrag: welche Tokens ein Entwurf nutzen darf, wofür, und in welchen Stufen. Eine Quelle für
// Agenten (zds tokens --contract), für das Bedienfeld der Vorschau (Stufen) und für die Doku.
// Nichts davon ist neu erfunden: Rollen, Zwecke und Werte kommen aus den Tokens (tokens()), die
// Regeln aus Anleitung, Geschmack (taste.js) und den Prüfregeln, auf die jede Regel verweist.

/**
 * @typedef {{ name: string, light: string, dark?: string, purpose: string, tier: string, use?: string, usedCount: number }} TokenInfo
 * @typedef {{ name: string, short: string, light: string, dark: string, use?: string, draft: boolean, noDark: boolean, unused: boolean, alias?: string[] }} ContractToken
 */

/** Reihenfolge und Erklärung der Gruppen im Vertrag. */
const GROUPS = [
	['Fläche', 'Grund und getönte Flächen. Weißer Grund, getönt nur /10 und /20.'],
	[
		'Text',
		'Schriftfarben nach Rang: /100 Titel und Werte, /70 Nebentext, /55 Datum, Zähler, Quelle.'
	],
	[
		'Farbe',
		'Markenrot, sparsam: Kicker und Marke, nie als Fläche oder Knopf. hey-studium-* sind Farben dieser Partnermarke.'
	],
	['Linie', 'Trennlinien (/70) und Ränder von Eingaben (/100), nie mit Textfarben.'],
	['Status', 'Bedeutung (Fehler, Erfolg, Warnung), immer zusätzlich zu Wort oder Symbol.'],
	['Fokus', 'Fokusring, nur für :focus-visible.'],
	['Grafik', 'Datenfarben für Balken und Tabellen. Entwurf: noch nicht in Figma.'],
	['Schriftgröße', 'Größen der Schrift, höchstens drei in einem Element.'],
	['Zeilenhöhe', 'Zeilenhöhen zu den Schriftgrößen.'],
	['Abstand', 'Abstände nur aus der Skala.'],
	['Rundung', 'Eckig wie zeit.de: 2 oder 4 px.']
];

/** Regeln des Vertrags, jede mit ihrer Quelle (Prüfregel), wo es eine gibt. */
export const CONTRACT_RULES = [
	{
		text: 'Werte nur aus Tokens: Farben, Abstände, Radien, Schriftgrößen.',
		check: 'style/fixed-color, style/fixed-spacing, style/fixed-radius, style/fixed-font-size'
	},
	{
		text: 'Ebene „rolle“ vor „palette“: Grundfarben (general-black/white) nur, wenn keine Rolle passt, etwa Schrift auf einem Bild.'
	},
	{
		text: 'Hell und dunkel kommen aus den Tokens. Keine eigenen Werte für den Dunkelmodus.',
		check: 'style/theme-override'
	},
	{
		text: 'Abstände mit Zahl im Namen (space-16 statt space-m): Der Name sagt den Wert gleich mit.'
	},
	{
		text: 'Entwurfs-Tokens (Grafik, data-*) nur in Datengrafiken; die Prüfung meldet sie als Entwurf.',
		check: 'style/proposal-token'
	},
	{
		text: 'Bedeutungsfarben nie allein: steigend, fallend und Fehler immer auch mit Pfeil oder Wort.'
	}
];

const short = (/** @type {string} */ name) => name.replace(/^--z-ds-(color-)?/, '');
const px = (/** @type {string} */ v) => {
	const m = /^(-?[\d.]+)(px|rem)?$/.exec(String(v ?? '').trim());
	return m ? Number(m[1]) * (m[2] === 'rem' ? 16 : 1) : null;
};

/**
 * Den Vertrag aus der Token-Liste bauen.
 * @param {TokenInfo[]} tokens  wie api.tokens({})
 */
export function themeContract(tokens) {
	const roles = tokens.filter((t) => t.tier === 'rolle' && !t.name.endsWith('--rgb'));
	/** @type {ContractToken[]} */
	const all = roles.map((t) => {
		const dark = t.dark ?? t.light;
		const isColor = /-color-/.test(t.name);
		return {
			name: t.name,
			short: short(t.name),
			light: t.light,
			dark,
			...(t.use ? { use: t.use.replace(/^ENTWURF, in Figma anlegen: /, '') } : {}),
			draft: /^ENTWURF/.test(t.use ?? ''),
			// Eigene Farbe ohne Dunkelwert (Verweise wie var(--z-ds-color-text-100) folgen dem Thema)
			noDark:
				isColor &&
				dark === t.light &&
				!/^var\(/.test(t.light) &&
				!/^(rgba?\(|#000|#fff)/i.test(t.light) &&
				t.purpose !== 'Status',
			unused: !t.usedCount
		};
	});
	// Abstände: gleiche Werte unter zwei Namen (space-m und space-16). Geführt wird der Name mit Zahl.
	const spaces = all.filter((t) => /-space-/.test(t.name));
	const numbered = spaces.filter((t) => /-space-\d+$/.test(t.name));
	for (const n of numbered) {
		const alias = spaces
			.filter((s) => s !== n && !/-space-\d+$/.test(s.name) && px(s.light) === px(n.light))
			.map((s) => s.short);
		if (alias.length) n.alias = alias;
	}
	const inGroup = (/** @type {string} */ purpose) =>
		all.filter((t) => {
			const info = roles.find((r) => r.name === t.name);
			if (info?.purpose !== purpose) return false;
			// Namen ohne Zahl stehen als Zweitname am Abstand mit Zahl, nicht als eigene Zeile
			return purpose !== 'Abstand' || /-space-\d+$/.test(t.name);
		});
	const groups = GROUPS.map(([purpose, note]) => ({
		purpose,
		note,
		tokens: inGroup(purpose)
	})).filter((g) => g.tokens.length);

	// Stufen für das Bedienfeld: nur Rollen mit Zweck (use) und was das Paket wirklich nutzt
	const pick = (/** @type {RegExp} */ re) =>
		all.filter((t) => re.test(t.name) && (t.use || !t.unused)).map((t) => t.short);
	const steps = {
		fill: pick(/color-background-(0|10|20)$/),
		text: [...pick(/color-text-(100|70|55)$/), ...pick(/color-accent-100$/)],
		line: pick(/color-border-(70|100)$/),
		data: all.filter((t) => t.draft).map((t) => t.short),
		space: numbered.filter((t) => !t.unused).map((t) => String(px(t.light))),
		radius: all
			.filter((t) => /border-radius-/.test(t.name) && !t.unused)
			.map((t) => String(px(t.light))),
		fontsize: all
			.filter((t) => /fontsize-/.test(t.name) && !t.unused)
			.map((t) => String(px(t.light)))
	};

	const gaps = [
		...all
			.filter((t) => t.noDark)
			.map((t) => `${t.short}: kein eigener Dunkelwert (hell und dunkel ${t.light})`),
		...all
			.filter((t) => t.unused && !t.draft && !/-space-[a-z]/.test(t.name))
			.map((t) => `${t.short}: im Paket nicht genutzt`)
	];

	return {
		core: 'Was ein Entwurf an Werten nutzen darf: Rollen-Tokens mit Zweck, hell und dunkel aus dem System. Wo nichts passt, ist das eine Lücke, kein eigener Wert.',
		groups,
		steps,
		rules: CONTRACT_RULES,
		gaps
	};
}

/**
 * Der Vertrag als Markdown (Doku, Agenten).
 * @param {ReturnType<typeof themeContract>} c
 */
export function themeContractDoc(c) {
	const value = (/** @type {ContractToken} */ t) =>
		t.dark !== t.light ? `${t.light} / dunkel ${t.dark}` : t.light;
	return [
		'# Theme-Vertrag',
		'',
		c.core,
		'',
		'## Regeln',
		'',
		...c.rules.map((r) => `- ${r.text}${r.check ? ` (\`${r.check}\`)` : ''}`),
		'',
		...c.groups.flatMap((g) => [
			`## ${g.purpose}`,
			'',
			g.note,
			'',
			'| Token | Wert | Wofür |',
			'| --- | --- | --- |',
			...g.tokens.map(
				(t) =>
					`| \`${t.short}\`${t.alias ? ` (auch ${t.alias.map((a) => `\`${a}\``).join(', ')})` : ''} | ${value(t)} | ${[t.draft ? 'Entwurf.' : '', t.use ?? '', t.unused && !t.draft ? 'Im Paket nicht genutzt.' : ''].filter(Boolean).join(' ')} |`
			),
			''
		]),
		'## Stufen für Entwürfe',
		'',
		`- Fläche: ${c.steps.fill.join(', ')}`,
		`- Text: ${c.steps.text.join(', ')}`,
		`- Linie: ${c.steps.line.join(', ')}`,
		`- Grafik (Entwurf): ${c.steps.data.join(', ')}`,
		`- Abstand (px): ${c.steps.space.join(', ')}`,
		`- Rundung (px): ${c.steps.radius.join(', ')}`,
		`- Schriftgröße (px): ${c.steps.fontsize.join(', ')}`,
		'',
		...(c.gaps.length ? ['## Lücken', '', ...c.gaps.map((g) => `- ${g}`), ''] : [])
	].join('\n');
}
