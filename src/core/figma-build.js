// @ts-check
/**
 * Bauplan → Figma. Aus einem Bauplan (wie auf der Fläche) wird ein Figma-Aufbau: Library-Instanzen
 * für Komponenten mit Figma-Schlüssel, Auto-Layout mit den Abstandsvariablen der ZDS-Library für
 * Stacks, sichtbar markierte Platzhalter für alles, was die Library nicht hat. Der Aufbau ist reine
 * Daten (figmaSpec); buildInFigma läuft im Figma-Plugin (Desktop Bridge) und baut ihn.
 */
import { COMPONENTS } from './registry.js';

/** ZDS-Library in Figma: Datei, Abstandsvariablen (Sammlung „Spacings“) und Schrift. */
export const FIGMA_LIBRARY = {
	file: 'noSbKhOFRaqQh8eyCEqgim',
	name: '❖ ZDS',
	font: 'Tablet Gothic',
	spacing: {
		xxl: { key: 'fb3ea55bf204f7d17c939a6c44c3e6850ce7c122' },
		xl: { key: '4a23c0865e318f36d7b674069a311f75594823b3', px: 32 },
		l: { key: '8184e9b47cfd70af93b94e70298128c59810082d', px: 24 },
		m: { key: '9316db65c947a7be1cae552f393ba70fd1726fd7', px: 16 },
		s: { key: '963468ded33d08a36a22d6bf2129f7ca96bfc83a', px: 12 },
		xs: { key: 'd6e8bc0380c98fdfd8c3f1660eb70617a13209c5', px: 8 }
	}
};

/** Abstand eines Stacks im Code → Stufe der Library (stack.css: small s, medium m, large xl). */
const STACK_GAP = { small: 's', medium: 'm', large: 'xl' };

/** Komponenten ohne eigene Figma-Komponente: womit sie vertreten werden. */
const STAND_INS = {
	textarea: { as: 'input', height: 120 },
	'text-button': { text: true }
};

/**
 * Werte eines Bausteins → Eigenschaften der Figma-Komponente, aus den figma-Angaben der Definition:
 * „Prop=Wert“ bei wahren Schaltern, Auswahlwerte über option.figma (sonst das Label), Texte direkt.
 * @param {any} def @param {Record<string, unknown>} values
 */
export function figmaProps(def, values) {
	/** @type {Record<string, string | boolean>} */
	const props = {};
	for (const [name, p] of Object.entries(def.props ?? {})) {
		if (!p.figma) continue;
		const value = values[name] ?? p.default;
		if (p.figma.includes('=')) {
			if (value === true) {
				const [key, v] = p.figma.split('=');
				props[key] = v;
			}
		} else if (p.type === 'enum') {
			const option = p.options?.[String(value)];
			if (option) props[p.figma] = option.figma ?? option.label;
		} else if (p.type === 'boolean') props[p.figma] = Boolean(value);
		else if (value !== undefined && value !== '') props[p.figma] = String(value);
	}
	return props;
}

/** Ein Knoten des Bauplans → ein Knoten des Figma-Aufbaus. @param {any} n @param {Set<string>} missing */
function toSpec(n, missing) {
	if (!n || typeof n !== 'object') return null;
	const values = n.values ?? {};
	// Stellen in Lesereihenfolge: Kopf zuerst, Fuß zuletzt, egal wie sie im Bauplan stehen.
	const rank = (/** @type {string} */ slot) => (slot === 'Kopf' ? 0 : slot === 'Fuß' ? 2 : 1);
	const kids = () =>
		Object.entries(Array.isArray(n.children) ? { Inhalt: n.children } : (n.children ?? {}))
			.sort(([a], [b]) => rank(a) - rank(b))
			.map(([, list]) => list)
			.flat()
			.map((c) => toSpec(c, missing))
			.filter(Boolean);
	if (n.slug === 'stack')
		return {
			kind: 'stack',
			name: 'Stack',
			dir: values.direction === 'horizontal' ? 'HORIZONTAL' : 'VERTICAL',
			gap: STACK_GAP[/** @type {'small'} */ (values.gap ?? 'medium')] ?? 'm',
			fill: values.direction !== 'horizontal',
			children: kids()
		};
	const def = COMPONENTS.get(n.slug)?.def;
	const stand = STAND_INS[/** @type {'textarea'} */ (n.slug)];
	const ref = def?.figma?.key ? def : stand?.as ? COMPONENTS.get(stand.as)?.def : null;
	if (ref?.figma?.key) {
		const fig = ref.figma;
		const texts = Object.fromEntries(
			Object.entries(fig.texts ?? {}).map(([node, prop]) => [node, String(values[prop] ?? '')])
		);
		return {
			kind: 'instance',
			name: stand
				? `${def?.name ?? n.slug} (nicht in der Library, ${ref.name} als Ersatz)`
				: def.name,
			key: fig.key,
			props: figmaProps(ref, stand ? {} : values),
			texts,
			fill: Boolean(fig.fill),
			height: stand?.height ?? null,
			label:
				fig.label && values[fig.label.prop]
					? {
							text: String(values[fig.label.prop]),
							place: fig.label.place,
							underline: fig.label.link ? String(values[fig.label.link] ?? '') : ''
						}
					: null
		};
	}
	if (stand?.text)
		return {
			kind: 'text',
			name: `${def?.name ?? n.slug} (nicht in der Library)`,
			text: String(values.label ?? def?.name ?? n.slug),
			size: 16
		};
	missing.add(n.slug);
	const inner = kids();
	return {
		kind: 'missing',
		name: `${def?.name ?? n.slug} (nicht in der Library)`,
		text: String(values.title ?? values.label ?? def?.name ?? n.slug),
		children: inner
	};
}

/**
 * Figma-Aufbau aus einem Bauplan.
 * @param {any[]} nodes  Bauplan (Knoten, auch rohes HTML, das übersprungen wird)
 * @param {{ name?: string, width?: number }} [opts]
 */
export function figmaSpec(nodes, { name = 'Fassung', width = 560 } = {}) {
	/** @type {Set<string>} */
	const missing = new Set();
	const children = (Array.isArray(nodes) ? nodes : [nodes])
		.map((n) => toSpec(n, missing))
		.filter(Boolean);
	return {
		library: FIGMA_LIBRARY,
		root: {
			kind: 'stack',
			name: `${name} / aus der ZDS-Fläche`,
			dir: 'VERTICAL',
			gap: 'm',
			width,
			padding: 24,
			children
		},
		missing: [...missing]
	};
}

/**
 * Baut einen Figma-Aufbau. Läuft im Figma-Plugin (figma_execute), darum ohne Importe: alles, was die
 * Funktion braucht, steckt im Aufbau. Legt neben das, was schon auf der Seite liegt.
 * @param {any} spec
 */
/* global figma */
export async function buildInFigma(spec) {
	// @ts-ignore: figma gibt es nur im Plugin.
	const F = figma;
	const lib = spec.library;
	const vars = {};
	for (const [step, v] of Object.entries(lib.spacing))
		vars[step] = await F.variables.importVariableByKeyAsync(v.key).catch(() => null);
	for (const style of ['Regular', 'Bold']) await F.loadFontAsync({ family: lib.font, style });
	const sets = new Map();
	const component = async (key) => {
		if (!sets.has(key))
			sets.set(
				key,
				await F.importComponentSetByKeyAsync(key).catch(() =>
					F.importComponentByKeyAsync(key).catch(() => null)
				)
			);
		return sets.get(key);
	};
	const gap = (frame, step) => {
		if (vars[step]) frame.setBoundVariable('itemSpacing', vars[step]);
		else frame.itemSpacing = lib.spacing[step]?.px ?? 16;
	};
	const stack = (name, dir, step) => {
		const f = F.createFrame();
		f.name = name;
		f.layoutMode = dir;
		f.primaryAxisSizingMode = 'AUTO';
		f.counterAxisSizingMode = 'AUTO';
		f.fills = [];
		gap(f, step);
		return f;
	};
	const text = (chars, size, style = 'Regular', gray = 0.1) => {
		const t = F.createText();
		t.fontName = { family: lib.font, style };
		t.fontSize = size;
		t.characters = chars || ' ';
		t.fills = [{ type: 'SOLID', color: { r: gray, g: gray, b: gray } }];
		return t;
	};
	const fillWidth = (n, parent) => {
		if (parent.layoutMode === 'VERTICAL') n.layoutSizingHorizontal = 'FILL';
	};
	const warnings = [];
	const build = async (node, parent) => {
		if (node.kind === 'stack') {
			const f = stack(node.name, node.dir, node.gap);
			parent.appendChild(f);
			if (node.fill) fillWidth(f, parent);
			if (node.dir === 'HORIZONTAL') f.counterAxisAlignItems = 'CENTER';
			for (const c of node.children) await build(c, f);
			return f;
		}
		if (node.kind === 'text') {
			const t = text(node.text, node.size ?? 16);
			t.name = node.name;
			parent.appendChild(t);
			return t;
		}
		if (node.kind === 'instance') {
			const c = await component(node.key);
			if (!c) {
				warnings.push(`${node.name}: Komponente nicht gefunden`);
				return build({ kind: 'missing', name: node.name, text: node.name, children: [] }, parent);
			}
			const inst = (c.type === 'COMPONENT_SET' ? c.defaultVariant : c).createInstance();
			inst.name = node.name;
			const defs = inst.componentProperties;
			const set = {};
			for (const [k, v] of Object.entries(node.props)) {
				const full = Object.keys(defs).find((d) => d === k || d.startsWith(`${k}#`));
				if (!full) continue;
				const def = defs[full];
				if (def.type === 'VARIANT' && c.type === 'COMPONENT_SET') {
					const options = c.componentPropertyDefinitions[full]?.variantOptions ?? [];
					if (options.includes(String(v))) set[full] = String(v);
				} else if (def.type === 'BOOLEAN') set[full] = Boolean(v);
				else if (def.type === 'TEXT') set[full] = String(v);
			}
			if (Object.keys(set).length) inst.setProperties(set);
			for (const [name, value] of Object.entries(node.texts ?? {})) {
				const t = inst.findOne((n) => n.type === 'TEXT' && n.name === name);
				if (t) {
					await F.loadFontAsync(t.fontName);
					t.characters = value || ' ';
				}
			}
			let host = parent;
			if (node.label) {
				const box = stack(
					node.name,
					node.label.place === 'beside' ? 'HORIZONTAL' : 'VERTICAL',
					'xs'
				);
				parent.appendChild(box);
				if (node.label.place !== 'beside') fillWidth(box, parent);
				else box.counterAxisAlignItems = 'CENTER';
				const label = text(
					node.label.text,
					14,
					'Regular',
					node.label.place === 'beside' ? 0.1 : 0.36
				);
				if (node.label.underline) {
					const at = node.label.text.indexOf(node.label.underline);
					if (at >= 0)
						label.setRangeTextDecoration(at, at + node.label.underline.length, 'UNDERLINE');
				}
				if (node.label.place === 'beside') {
					box.appendChild(inst);
					box.appendChild(label);
				} else {
					box.appendChild(label);
					box.appendChild(inst);
				}
				host = box;
			} else parent.appendChild(inst);
			if (node.fill) fillWidth(inst, host);
			if (node.height) {
				inst.layoutSizingVertical = 'FIXED';
				inst.resize(inst.width, node.height);
			}
			return inst;
		}
		// Fehlt in der Library: gestrichelter Rahmen mit Namen, Inhalt darin weitergebaut.
		const f = stack(node.name, 'VERTICAL', 'xs');
		parent.appendChild(f);
		fillWidth(f, parent);
		f.paddingTop = f.paddingBottom = f.paddingLeft = f.paddingRight = 8;
		f.strokes = [{ type: 'SOLID', color: { r: 0.85, g: 0.35, b: 0.1 } }];
		f.dashPattern = [4, 4];
		f.appendChild(text(node.name, 12, 'Regular', 0.45));
		if (node.text && node.text !== node.name) f.appendChild(text(node.text, 16, 'Bold'));
		for (const c of node.children ?? []) await build(c, f);
		return f;
	};
	const right = Math.max(0, ...F.currentPage.children.map((n) => n.x + n.width)) + 120;
	const root = stack(spec.root.name, 'VERTICAL', spec.root.gap);
	root.x = right;
	root.y = 0;
	root.counterAxisSizingMode = 'FIXED';
	root.resize(spec.root.width, 100);
	root.primaryAxisSizingMode = 'AUTO';
	root.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
	root.paddingTop = root.paddingBottom = root.paddingLeft = root.paddingRight = spec.root.padding;
	for (const c of spec.root.children) await build(c, root);
	F.currentPage.selection = [root];
	F.viewport.scrollAndZoomIntoView([root]);
	return {
		file: F.root.name,
		page: F.currentPage.name,
		id: root.id,
		missing: spec.missing,
		warnings
	};
}

/**
 * Fertiges Skript für figma_execute (Figma-Brücke): baut den Aufbau in der geöffneten Datei.
 * @param {ReturnType<typeof figmaSpec>} spec
 */
export function figmaScript(spec) {
	return `return (${buildInFigma.toString()})(${JSON.stringify(spec)});`;
}
