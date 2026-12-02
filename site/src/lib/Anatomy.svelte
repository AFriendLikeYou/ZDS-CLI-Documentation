<!--
  Anatomie — nummerierte Bauteile auf dem echten Rendering.

  Die Bauteile stehen in der Definition (`anatomy.parts`), ihre Deklarationen
  liest das Paket aus dem Pattern-CSS. Positionen und Maße werden hier am
  gerenderten Element GEMESSEN (getBoundingClientRect), nicht eingetragen —
  ändert sich das CSS, wandern Rahmen und Zahlen von selbst mit.

  Zwei Ansichten: „Bauteile“ (Nummern am Bauteil, darunter Name und ein Satz; der Rahmen erscheint
  erst beim Zeigen auf einen Eintrag) und „Maße“ (wie die Dev-Ansicht in Figma: Umriss, Größe als
  Marke darunter, Innenabstand und Abstände zwischen den Teilen schraffiert mit ihrem Wert; dazu
  Größe und CSS je Bauteil). Kleine Komponenten werden doppelt so groß gezeigt,
  damit die Maßlinien Platz haben; die Zahlen nennen immer die echten Pixel.
-->
<script>
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import { instantiateState } from '@zeitonline/zds/instantiate';

	let { component } = $props();
	// svelte-ignore state_referenced_locally
	const c = component;
	const parts = c.anatomy.parts;
	// Umschaltbar wie im Playground: die erste Auswahl-Eigenschaft und die umgesetzten Zustände.
	const axis = Object.entries(c.props).find(
		([, p]) => p.type === 'enum' && Object.keys(p.options).length > 1
	);
	const states = Object.entries(c.states).filter(([, s]) => s.implemented);
	let variant = $state(axis ? (c.anatomy.values?.[axis[0]] ?? axis[1].default) : '');
	let stateKey = $state(states[0]?.[0] ?? '');
	// Ohne popover: Ein geöffnetes Popover legt der Browser über alles, auch über die Markierungen.
	const html = $derived(
		instantiateState(
			c,
			stateKey,
			axis ? { ...c.anatomy.values, [axis[0]]: variant } : c.anatomy.values
		).replace(/\spopover(="[^"]*")?/g, '')
	);

	/**
	 * Token je Seite aus den Deklarationen des Wurzelelements, z. B. padding: var(--…-10) var(--…-16)
	 * → oben/unten space-10, links/rechts space-16. Nur wenn jeder Teil ein Token ist.
	 */
	const sideTokens = (() => {
		/** @type {Record<string, string | null>} */
		const out = { top: null, right: null, bottom: null, left: null, radius: null };
		const root = parts.filter((/** @type {any} */ p) => p.selector === `.${c.root}` && !p.target);
		for (const d of root.flatMap((/** @type {any} */ p) => p.declarations)) {
			const bits = d.value.trim().split(/\s+(?![^(]*\))/);
			const names = bits.map((/** @type {string} */ b) => b.match(/^var\(--z-ds-([\w-]+)\)$/)?.[1]);
			if (!names.every(Boolean)) continue;
			const [a, b = a, cc = a, e = b] = names;
			if (d.prop === 'padding') Object.assign(out, { top: a, right: b, bottom: cc, left: e });
			else if (d.prop === 'padding-block') Object.assign(out, { top: a, bottom: b });
			else if (d.prop === 'padding-inline') Object.assign(out, { left: a, right: b });
			else if (/^padding-(top|right|bottom|left)$/.test(d.prop)) out[d.prop.slice(8)] = a;
			else if (d.prop === 'border-radius') out.radius = a;
		}
		return out;
	})();
	/** Welches Innenabstand-Band gerade leuchtet: waagerecht (x) oder senkrecht (y). */
	let band = $state(/** @type {'x' | 'y' | null} */ (null));
	/** Pixelwerte der Tokens, an der Bühne gemessen (dort gelten die Tokens). */
	let tokenPx = $state(/** @type {Record<string, string>} */ ({}));
	let copied = $state('');

	/** @type {HTMLElement | undefined} */
	let stage = $state();
	/** @type {({ nr: number, x: number, y: number, w: number, h: number, mx: number, my: number, below: boolean } | null)[]} */
	let boxes = $state([]);
	/** @type {number | null} */
	let active = $state(null);
	/** @type {'parts' | 'dims'} */
	let mode = $state('parts');
	// Vergrößerung der Vorschau (1, 2 oder 3); Messwerte werden damit zurückgerechnet.
	let zoom = $state(1);
	/** @type {{ x: number, y: number, w: number, h: number, pad: number[], radius: number, gaps: { x: number, w: number }[] } | null} */
	let dims = $state(null);
	const px = (/** @type {number} */ n) => Math.round(n / zoom);
	const note = $derived(
		[
			mode === 'dims' && 'Zeig auf ein Bauteil für seine Maße / in px gemessen',
			zoom > 1 && `${zoom === 3 ? 'dreimal' : 'doppelt'} so groß gezeigt`
		]
			.filter(Boolean)
			.join(' / ')
	);
	// In „Maße“: ohne Auswahl das ganze Element (mit Innenabstand und Radius), beim Zeigen auf
	// einen Eintrag dessen Bauteil mit Breite und Höhe.
	const measured = $derived.by(() => {
		const part = active === null ? null : boxes.find((b) => b?.nr === active);
		return part
			? { x: part.x, y: part.y, w: part.w, h: part.h, pad: [0, 0, 0, 0], radius: 0, gaps: [] }
			: dims;
	});

	function measure() {
		if (!stage) return;
		const base = stage.getBoundingClientRect();
		const root = /** @type {HTMLElement | null} */ (stage.querySelector(`.${c.root}`));
		if (root) {
			const rect = root.getBoundingClientRect();
			// Kleine, mittig stehende Komponenten zwei- oder dreimal so groß zeigen, damit auch
			// kleinteilige Bauteile (Schalter, Kästchen) lesbare Maßlinien bekommen.
			const natural = { w: rect.width / zoom, h: rect.height / zoom };
			const free = c.preview !== 'fill' && c.preview !== 'frame';
			const fits = (/** @type {number} */ z) => natural.w * z <= base.width - 80;
			const wanted =
				free && fits(3) && natural.h <= 60 ? 3 : free && fits(2) && natural.h <= 90 ? 2 : 1;
			if (wanted !== zoom) {
				zoom = wanted;
				requestAnimationFrame(measure);
				return;
			}
			const cs = getComputedStyle(root);
			// Abstände zwischen den Teilen, die nebeneinander im Fluss stehen (gap oder margin).
			const kids = [...root.children]
				.filter((k) => !/absolute|fixed/.test(getComputedStyle(k).position))
				.map((k) => k.getBoundingClientRect())
				.filter((r) => r.width && r.height)
				.sort((a, b) => a.left - b.left);
			const gaps = kids
				.slice(1)
				.map((r, i) => ({ x: kids[i].right - base.left, w: r.left - kids[i].right }))
				.filter((g) => g.w >= 2 * zoom);
			dims = {
				gaps,
				x: rect.left - base.left,
				y: rect.top - base.top,
				w: rect.width,
				h: rect.height,
				pad: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map(
					(v) => parseFloat(v) * zoom
				),
				radius: parseFloat(cs.borderTopLeftRadius) || 0
			};
		}
		boxes = parts.map((/** @type {any} */ p) => {
			const el = stage?.querySelector(p.selector);
			if (!el) return null;
			let rect = el.getBoundingClientRect();
			// Per CSS gezeichnete Teile (::before/::after) haben kein eigenes Element:
			// Lage und Größe kommen aus dem berechneten Stil, umgerechnet mit der Vergrößerung.
			if (p.target === 'before' || p.target === 'after') {
				const ps = getComputedStyle(el, `::${p.target}`);
				const at = (/** @type {string} */ v) => parseFloat(v) || 0;
				rect = /** @type {DOMRect} */ ({
					left: rect.left + at(ps.left) * zoom,
					top: rect.top + at(ps.top) * zoom,
					width: at(ps.width) * zoom,
					height: at(ps.height) * zoom
				});
			} else if (p.target === 'text') {
				const text = [...el.childNodes].find(
					(n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim()
				);
				if (!text) return null;
				const range = document.createRange();
				range.selectNodeContents(text);
				rect = range.getBoundingClientRect();
			}
			// Das Wurzelelement bekommt seine Nummer unten, alle Teile oben über der Komponente.
			const below = p.selector === `.${c.root}` && p.target !== 'text';
			return {
				nr: p.nr,
				x: rect.left - base.left,
				y: rect.top - base.top,
				w: rect.width,
				h: rect.height,
				mx: rect.left - base.left + rect.width / 2 - 11,
				my: 0,
				below
			};
		});
		// Nummern in einer Reihe über (bzw. unter) der Komponente, mittig über ihrem Bauteil;
		// stehen zwei zu dicht, rückt die rechte weiter.
		const top = dims ? dims.y : 0;
		const bottom = dims ? dims.y + dims.h : 0;
		// Steht die Komponente unten am Rand (z. B. Toast Message), passt keine Nummer darunter.
		if (bottom + 40 > base.height) for (const box of boxes) if (box) box.below = false;
		for (const row of [false, true]) {
			const inRow = /** @type {any[]} */ (boxes.filter((b) => b && b.below === row)).sort(
				(a, b) => a.mx - b.mx
			);
			let last = -Infinity;
			for (const box of inRow) {
				box.mx = Math.max(box.mx, last + 28);
				last = box.mx;
				box.my = row ? bottom + 14 : top - 36;
			}
		}
		// Pixelwerte der benutzten Tokens für die Liste („space-16“ → „16 px“).
		const style = getComputedStyle(stage);
		/** @type {Record<string, string>} */
		const map = {};
		for (const p of parts)
			for (const d of p.declarations)
				for (const [, name] of d.value.matchAll(/var\(--z-ds-([\w-]+)\)/g)) {
					const v = style.getPropertyValue(`--z-ds-${name}`).trim();
					if (/^[\d.]+(rem|px)$/.test(v)) map[name] = toPx(v);
				}
		tokenPx = map;
	}

	/** '1.625rem' → '26 px', '26px' → '26 px'; anderes bleibt leer. @param {string} v */
	function toPx(v) {
		const n = parseFloat(v);
		if (/^[\d.]+rem$/.test(v)) return `${Math.round(n * 16 * 100) / 100} px`;
		if (/^[\d.]+px$/.test(v)) return `${n} px`;
		return '';
	}

	/** Pixelwert einer Deklaration: über die Tokens oder direkt aus rem/px. @param {string} value */
	function pxOf(value) {
		const names = [...value.matchAll(/var\(--z-ds-([\w-]+)\)/g)].map((m) => m[1]);
		if (names.length)
			return names
				.map((n) => tokenPx[n] ?? '')
				.filter(Boolean)
				.join(' / ');
		return value.split(/\s+/).map(toPx).filter(Boolean).join(' / ');
	}

	/** @param {string} name Token ohne --z-ds- */
	async function copyToken(name) {
		try {
			await navigator.clipboard.writeText(`var(--z-ds-${name})`);
			copied = name;
		} catch {
			copied = '';
		}
		setTimeout(() => (copied = ''), 1200);
	}

	// Neue Variante oder neuer Zustand: Bauteile wandern mit, also neu messen.
	$effect(() => {
		void html;
		remeasure();
	});

	// Mehrere Anlässe in einem Bild ergeben nur eine Messung.
	let frame = 0;
	const remeasure = () => {
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(measure);
	};

	onMount(() => {
		// Der Observer meldet sich beim Anmelden sofort: das ist die erste Messung.
		const observer = new ResizeObserver(remeasure);
		if (stage) observer.observe(stage);
		// Komponenten mit Einblendung (z. B. Toast Message) stehen erst nach der Bewegung an ihrem
		// Platz: dann noch einmal messen. Nur Bewegungen der Komponente selbst zählen, nicht das
		// Ein- und Ausblenden der eigenen Nummern und Linien.
		const render = stage?.querySelector('.anatomy__render');
		render?.addEventListener('transitionend', remeasure);
		render?.addEventListener('animationend', remeasure);
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
			render?.removeEventListener('transitionend', remeasure);
			render?.removeEventListener('animationend', remeasure);
		};
	});

	/** @param {number} nr */
	const size = (nr) => {
		const b = boxes.find((x) => x?.nr === nr);
		return b ? `${px(b.w)} × ${px(b.h)} px` : '';
	};
</script>

<div class="panel anatomy">
	<div class="panel-head anatomy__head-bar">
		<span class="seg" role="group" aria-label="Ansicht der Anatomie">
			<button type="button" aria-pressed={mode === 'parts'} onclick={() => (mode = 'parts')}
				>Bauteile</button
			>
			<button type="button" aria-pressed={mode === 'dims'} onclick={() => (mode = 'dims')}
				>Maße</button
			>
		</span>
		<span class="panel-head__end">
			{#if axis}
				<span class="seg" role="group" aria-label={axis[0]}>
					{#each Object.entries(axis[1].options) as [value, option] (value)}
						<button type="button" aria-pressed={variant === value} onclick={() => (variant = value)}
							>{option.label}</button
						>
					{/each}
				</span>
			{/if}
			{#if states.length > 1}
				<span class="seg" role="group" aria-label="Zustand">
					{#each states as [key, s] (key)}
						<button type="button" aria-pressed={stateKey === key} onclick={() => (stateKey = key)}
							>{s.label}</button
						>
					{/each}
				</span>
			{/if}
		</span>
	</div>
	<div
		class="stage zds-stage--light anatomy__stage"
		class:stage--fill={c.preview === 'fill'}
		bind:this={stage}
	>
		<div
			class="anatomy__render"
			class:anatomy__render--frame={c.preview === 'frame'}
			style:zoom
			inert
		>
			{@html html}
		</div>
		{#if mode === 'dims' && measured}
			{@const d = measured}
			<!-- Maßlinien: rein visuell; dieselben Werte stehen als Text in der Liste darunter. -->
			<svg class="anatomy__dims" aria-hidden="true">
				<defs>
					<pattern
						id="anatomy-hatch-{c.slug}"
						width="6"
						height="6"
						patternUnits="userSpaceOnUse"
						patternTransform="rotate(45)"
					>
						<line x1="0" y1="0" x2="0" y2="6" />
					</pattern>
				</defs>
				<!-- Innenabstand und Abstände zwischen den Teilen: schraffiert wie in der Dev-Ansicht von
				     Figma. Die Flächen liegen nur über Leerraum, verdecken also nichts. -->
				<g fill="url(#anatomy-hatch-{c.slug})">
					{#if d.pad[3] > 0}<rect
							class:is-lit={band === 'x'}
							x={d.x}
							y={d.y}
							width={d.pad[3]}
							height={d.h}
						/>{/if}
					{#if d.pad[1] > 0}<rect
							class:is-lit={band === 'x'}
							x={d.x + d.w - d.pad[1]}
							y={d.y}
							width={d.pad[1]}
							height={d.h}
						/>{/if}
					{#if d.pad[0] > 0}<rect
							class:is-lit={band === 'y'}
							x={d.x + d.pad[3]}
							y={d.y}
							width={d.w - d.pad[3] - d.pad[1]}
							height={d.pad[0]}
						/>{/if}
					{#if d.pad[2] > 0}<rect
							class:is-lit={band === 'y'}
							x={d.x + d.pad[3]}
							y={d.y + d.h - d.pad[2]}
							width={d.w - d.pad[3] - d.pad[1]}
							height={d.pad[2]}
						/>{/if}
					{#each d.gaps as g (g.x)}
						<rect
							class="anatomy__gap"
							x={g.x}
							y={d.y + d.pad[0]}
							width={g.w}
							height={d.h - d.pad[0] - d.pad[2]}
						/>
					{/each}
				</g>
				<!-- Umriss des gemessenen Elements -->
				<rect class="anatomy__outline" x={d.x} y={d.y} width={d.w} height={d.h} />
			</svg>
			<!-- Größe als Marke unter dem Element, Radius dahinter. Dieselben Werte stehen als Text in
			     der Liste darunter, deshalb aria-hidden. -->
			<span
				class="anatomy__sizes"
				style:left="{d.x + d.w / 2}px"
				style:top="{d.y + d.h + 18}px"
				aria-hidden="true"
				><span class="anatomy__mark anatomy__mark--size">{px(d.w)} × {px(d.h)}</span
				>{#if d.radius > 0}<span class="anatomy__mark anatomy__mark--radius"
						>{d.radius * zoom >= Math.min(d.w, d.h) / 2 ? 'rund' : `r ${d.radius}`}</span
					>{/if}</span
			>
			<!-- Werte auf den schraffierten Flächen; beim Zeigen erscheint der Token. -->
			{#if active === null}
				{@const above = d.y - 12}
				{@const inside = (/** @type {number} */ w) => (w >= 26 ? d.y + d.h / 2 : above)}
				{@const marks = [
					d.pad[3] > 0 && {
						key: 'l',
						x: d.x + d.pad[3] / 2,
						y: inside(d.pad[3]),
						text: px(d.pad[3]),
						token: sideTokens.left,
						band: 'x'
					},
					d.pad[1] > 0 && {
						key: 'r',
						x: d.x + d.w - d.pad[1] / 2,
						y: inside(d.pad[1]),
						text: px(d.pad[1]),
						token: sideTokens.right,
						band: 'x'
					},
					d.pad[0] > 0 && {
						key: 't',
						x: d.x + d.w + 18,
						y: d.y + d.pad[0] / 2,
						text: px(d.pad[0]),
						token: sideTokens.top,
						band: 'y'
					},
					d.pad[2] > 0 &&
						d.pad[2] !== d.pad[0] && {
							key: 'b',
							x: d.x + d.w + 18,
							y: d.y + d.h - d.pad[2] / 2,
							text: px(d.pad[2]),
							token: sideTokens.bottom,
							band: 'y'
						},
					...d.gaps.map((g, i) => ({
						key: `g${i}`,
						x: g.x + g.w / 2,
						y: inside(g.w),
						text: px(g.w),
						token: null,
						band: null,
						gap: true
					}))
				].filter(Boolean)}
				{#each marks as m (m.key)}
					<span
						class="anatomy__mark"
						class:anatomy__mark--gap={m.gap}
						style:left="{m.x}px"
						style:top="{m.y}px"
						onpointerenter={() => (band = m.band)}
						onpointerleave={() => (band = null)}
						aria-hidden="true"
						>{m.text}{#if m.token}<small>{m.token}</small>{/if}</span
					>
				{/each}
			{/if}
		{/if}
		{#if note}<p class="anatomy__note">{note}</p>{/if}
		{#each mode === 'parts' ? boxes : [] as box, i (i)}
			{#if box}
				<!-- Rahmen nur für den Eintrag, auf den gerade gezeigt wird -->
				{#if active === box.nr}
					<span
						class="anatomy__box"
						transition:fade={{ duration: 120 }}
						style:left="{box.x}px"
						style:top="{box.y}px"
						style:width="{box.w}px"
						style:height="{box.h}px"
						aria-hidden="true"
					></span>
				{/if}
				<!-- Führungslinie von der Nummer zum Bauteil -->
				<span
					class="anatomy__leader"
					class:anatomy__leader--up={box.below}
					class:is-dimmed={active !== null && active !== box.nr}
					style:left="{box.mx + 11}px"
					style:top="{box.below ? box.y + box.h : box.my + 22}px"
					style:height="{Math.max(0, box.below ? box.my - box.y - box.h : box.y - box.my - 22)}px"
					aria-hidden="true"
				></span>
				<!-- Zeigen auf die Nummer hebt das Bauteil hervor wie das Zeigen auf den Listeneintrag;
				     für Screenreader steht alles in der Liste, deshalb aria-hidden. -->
				<span
					class="anatomy__marker"
					class:is-active={active === box.nr}
					class:is-dimmed={active !== null && active !== box.nr}
					style:left="{box.mx}px"
					style:top="{box.my}px"
					onpointerenter={() => (active = box.nr)}
					onpointerleave={() => (active = null)}
					aria-hidden="true">{box.nr}</span
				>
			{/if}
		{/each}
	</div>
	<ol class="anatomy__parts" class:anatomy__parts--dims={mode === 'dims'}>
		{#each parts as p (p.nr)}
			<li
				class:is-active={active === p.nr}
				onpointerenter={() => (active = p.nr)}
				onpointerleave={() => (active = null)}
			>
				<span class="anatomy__nr" aria-hidden="true">{p.nr}</span>
				<div>
					<strong
						>{p.label}{#if p.required === false}<span class="anatomy__optional">optional</span
							>{/if}</strong
					>
					{#if mode === 'parts'}<p>{p.text}</p>{/if}
					{#if mode === 'dims'}
						<div class="anatomy__head">
							<code>{p.selector}{p.target === 'text' ? ' › Text' : ''}</code>
							<span class="meta">{size(p.nr)}</span>
						</div>
						{#if p.declarations.length}
							<!-- Eigenschaft / Wert (Tokens als Chips, Klick kopiert var(…)) / Pixel -->
							<dl class="anatomy__decl">
								{#each p.declarations as d (d.prop)}
									{@const names = [...d.value.matchAll(/var\(--z-ds-([\w-]+)\)/g)].map((m) => m[1])}
									<dt><code>{d.prop}</code></dt>
									<dd>
										{#if names.length}
											{#each names as name, i (i)}
												<button
													type="button"
													class="anatomy__token"
													class:is-copied={copied === name}
													title="var(--z-ds-{name}) kopieren"
													onclick={() => copyToken(name)}
													>{copied === name ? 'Kopiert' : name}</button
												>
											{/each}
										{:else}
											<code>{d.value}</code>
										{/if}
									</dd>
									<dd class="anatomy__px">{pxOf(d.value)}</dd>
								{/each}
							</dl>
						{/if}
					{/if}
				</div>
			</li>
		{/each}
	</ol>
</div>

<style>
	/* Pflichtteile errechnet das Paket; markiert wird nur, was fehlen darf. */
	.anatomy__optional {
		margin-left: 8px;
		font-size: var(--site-type-s);
		font-weight: 400;
		color: var(--site-muted);
	}
	.anatomy {
		display: flex;
		flex-direction: column;
	}
	.anatomy__dims {
		position: absolute;
		inset: 0;
		z-index: 1;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
	}
	/* Farben der Maße, je Sorte eine, wie in der Dev-Ansicht von Figma: Größe blau, Innenabstand
	   grün schraffiert, Abstand zwischen Teilen pink gefüllt, Radius orange. Feste Werkzeugfarben,
	   die auf heller wie dunkler Bühne lesbar sind. */
	.anatomy {
		--dim-size: #0d99ff;
		--dim-pad: #14a86b;
		--dim-gap: #e5399b;
		--dim-radius: #e8890c;
	}
	.anatomy__dims pattern line {
		stroke: var(--dim-pad);
		stroke-width: 1.5;
		opacity: 0.8;
	}
	.anatomy__dims g rect.anatomy__gap {
		fill: color-mix(in srgb, var(--dim-gap) 45%, transparent);
	}
	.anatomy__dims g rect {
		opacity: 0.8;
		transition: opacity 120ms var(--site-ease);
	}
	.anatomy__dims g rect.is-lit {
		opacity: 1;
		stroke: var(--dim-pad);
		stroke-width: 1;
	}
	.anatomy__dims .anatomy__outline {
		fill: none;
		stroke: var(--dim-size);
		stroke-width: 1;
	}
	/* Bühne über die volle Breite, oben und unten Platz für die Nummern */
	.anatomy__stage {
		position: relative;
		min-height: 220px;
		padding: 56px 32px 64px;
		border-bottom: 1px solid var(--site-border);
		/* Punktraster kommt von .stage (app.css) */
	}
	.anatomy__render {
		position: relative;
		z-index: 0;
	}
	/* Fest platzierte Komponenten (Toast Message) kleben sonst am Rand der Bühne: Hier stehen sie
	   wie jedes andere Objekt mittig, damit Nummern und Maße Platz haben. */
	.anatomy__render--frame > :global(*) {
		position: relative;
		inset: auto;
		translate: none;
		transform: none;
	}
	.anatomy__box {
		position: absolute;
		z-index: 1;
		border-radius: 2px;
		outline: 1.5px solid var(--site-annotation);
		outline-offset: 2px;
		background: color-mix(in srgb, var(--site-annotation) 10%, transparent);
		pointer-events: none;
	}
	/* Führungslinie mit Punkt dort, wo sie das Bauteil trifft */
	.anatomy__leader {
		position: absolute;
		z-index: 1;
		width: 0;
		border-left: 1px solid var(--site-annotation);
		pointer-events: none;
		transition: opacity 160ms var(--site-ease);
	}
	.anatomy__leader::after {
		content: '';
		position: absolute;
		bottom: -3px;
		left: -3.5px;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--site-annotation);
	}
	.anatomy__leader--up::after {
		top: -3px;
		bottom: auto;
	}
	.anatomy__marker {
		position: absolute;
		z-index: 2;
		box-shadow: 0 0 0 3px var(--z-ds-color-background-0);
		cursor: default;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		border-radius: 999px;
		background: var(--site-annotation);
		color: var(--site-on-annotation);
		font-family: var(--site-font);
		font-size: var(--site-type-s);
		font-weight: 600;
	}
	.is-dimmed {
		opacity: 0.25;
	}
	/* Bauteile: zwei Spalten, je Nummer, Name und ein Satz (wie in der Skizze) */
	.anatomy__parts {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
		margin: 0;
		padding: 16px;
		list-style: none;
	}
	/* Maße: zwei Spalten, solange die drei Spalten der Angaben hineinpassen. */
	.anatomy__parts--dims {
		grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
	}
	.anatomy__parts--dims .anatomy__decl {
		gap: 2px 12px;
		margin-top: 6px;
	}
	.anatomy__parts > li {
		display: grid;
		grid-template-columns: 22px minmax(0, 1fr);
		gap: 12px;
		padding: 12px 12px;
		border-radius: var(--site-radius);
		background: var(--site-bg);
		transition:
			background-color 160ms var(--site-ease),
			box-shadow 160ms var(--site-ease);
	}
	.anatomy__parts strong {
		display: block;
		font-size: var(--site-type-m);
		line-height: 22px;
	}
	/* Gezeigter Eintrag: getönt und gerahmt in der Markierungsfarbe, die Nummer wächst leicht;
	   auf der Bühne erscheint dazu der Rahmen ums Bauteil. */
	.anatomy__parts > li {
		box-shadow: inset 0 0 0 1px transparent;
	}
	.anatomy__parts > li.is-active {
		background: color-mix(in srgb, var(--site-annotation) 12%, transparent);
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--site-annotation) 55%, transparent);
	}
	.anatomy__nr,
	.anatomy__marker {
		transition:
			opacity 160ms var(--site-ease),
			transform 160ms var(--site-ease);
	}
	.anatomy__parts > li.is-active .anatomy__nr,
	.anatomy__marker.is-active {
		transform: scale(1.15);
	}
	.anatomy__nr {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		border-radius: 999px;
		background: var(--site-annotation);
		color: var(--site-on-annotation);
		font-size: var(--site-type-s);
		font-weight: 600;
	}
	.anatomy__head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 8px;
	}
	.anatomy__head code {
		font-size: var(--site-type-s);
		color: var(--site-muted);
	}
	.anatomy__parts p {
		margin: 4px 0 0;
		font-size: var(--site-type-m);
		color: var(--site-muted);
	}
	/* Angaben in drei sauberen Spalten: Eigenschaft, Wert, Pixel */
	.anatomy__decl {
		display: grid;
		grid-template-columns: minmax(104px, max-content) minmax(0, 1fr) max-content;
		align-items: center;
		gap: 4px 16px;
		margin: 8px 0 0;
		font-size: var(--site-type-s);
	}
	.anatomy__decl dt code {
		color: var(--site-muted);
	}
	.anatomy__decl dd {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin: 0;
		min-width: 0;
	}
	.anatomy__decl code {
		font-size: var(--site-type-s);
		overflow-wrap: anywhere;
	}
	.anatomy__px {
		justify-content: flex-end;
		color: var(--site-muted);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.anatomy__token {
		height: 24px;
		padding: 0 8px;
		border: 0;
		border-radius: var(--site-radius-field);
		background: var(--site-surface);
		color: var(--site-code-token);
		font-family: var(--site-mono);
		font-size: var(--site-type-s);
		white-space: nowrap;
		cursor: pointer;
		transition: background-color 150ms var(--site-ease);
	}
	@media (hover: hover) {
		.anatomy__token:hover {
			background: color-mix(in srgb, var(--site-text) 8%, var(--site-surface));
		}
	}
	.anatomy__token.is-copied {
		color: var(--site-ok);
	}
	/* Marken für Innenabstand und Radius; der Token erscheint beim Zeigen */
	.anatomy__mark {
		position: absolute;
		z-index: 2;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 16px;
		padding: 0 5px;
		translate: -50% -50%;
		border-radius: var(--site-radius-field);
		background: var(--dim-pad);
		color: #fff;
		font-family: var(--site-font);
		font-size: var(--site-type-s);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		cursor: default;
	}
	.anatomy__mark--gap {
		background: var(--dim-gap);
	}
	/* Größe und Radius stehen nebeneinander unter dem Element. */
	.anatomy__sizes {
		position: absolute;
		z-index: 2;
		display: inline-flex;
		gap: 4px;
		translate: -50% -50%;
		pointer-events: none;
	}
	.anatomy__sizes .anatomy__mark {
		position: static;
		height: 20px;
		translate: none;
	}
	.anatomy__mark--size {
		background: var(--dim-size);
	}
	.anatomy__mark--radius {
		background: var(--dim-radius);
	}
	.anatomy__mark small {
		display: none;
		font-family: var(--site-mono);
		font-size: var(--site-type-s);
		font-weight: 400;
		opacity: 0.85;
	}
	.anatomy__mark:hover {
		z-index: 3;
	}
	.anatomy__mark:hover small {
		display: inline;
	}
	.anatomy__note {
		position: absolute;
		left: 16px;
		bottom: 12px;
		margin: 0;
		font-size: var(--site-type-s);
		color: color-mix(in srgb, var(--z-ds-color-text-100) 55%, transparent);
	}
	@media (max-width: 800px) {
		.anatomy__parts {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
