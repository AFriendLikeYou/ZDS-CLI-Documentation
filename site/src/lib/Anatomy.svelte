<!--
  Anatomie — nummerierte Bauteile auf dem echten Rendering.

  Die Bauteile stehen in der Definition (`anatomy.parts`), ihre Deklarationen
  liest das Paket aus dem Pattern-CSS. Positionen und Maße werden hier am
  gerenderten Element GEMESSEN (getBoundingClientRect), nicht eingetragen —
  ändert sich das CSS, wandern Rahmen und Zahlen von selbst mit.

  Zwei Ansichten: „Bauteile“ (Nummern am Bauteil, darunter Name und ein Satz; der Rahmen erscheint
  erst beim Zeigen auf einen Eintrag) und „Maße“ (Breite, Höhe, Innenabstand und Radius als
  Maßlinien am Wurzelelement, dazu Größe und CSS je Bauteil). Kleine Komponenten werden doppelt so groß gezeigt,
  damit die Maßlinien Platz haben; die Zahlen nennen immer die echten Pixel.
-->
<script>
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import { instantiate } from '@zeitonline/zds/instantiate';

	let { component } = $props();
	// svelte-ignore state_referenced_locally
	const c = component;
	const parts = c.anatomy.parts;
	// Ohne popover: Ein geöffnetes Popover legt der Browser über alles, auch über die Markierungen.
	const html = instantiate(c, c.anatomy.values).replace(/\spopover(="[^"]*")?/g, '');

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
	/** @type {{ x: number, y: number, w: number, h: number, pad: number[], radius: number } | null} */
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
			? { x: part.x, y: part.y, w: part.w, h: part.h, pad: [0, 0, 0, 0], radius: 0 }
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
			const fits = (/** @type {number} */ z) => natural.w * z <= base.width - 160;
			const wanted =
				free && fits(3) && natural.h <= 60 ? 3 : free && fits(2) && natural.h <= 90 ? 2 : 1;
			if (wanted !== zoom) {
				zoom = wanted;
				requestAnimationFrame(measure);
				return;
			}
			const cs = getComputedStyle(root);
			dims = {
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
		// Steht die Komponente unten am Rand (z. B. Notification), passt keine Nummer darunter.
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
	}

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
		// Komponenten mit Einblendung (z. B. Notification) stehen erst nach der Bewegung an ihrem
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
		<span class="panel-head__end anatomy__note">
			{note}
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
			{@const hx = d.x >= 60 ? d.x - 16 : d.x + 16}
			<!-- Maßlinien: rein visuell; dieselben Werte stehen als Text in der Liste darunter. -->
			<svg class="anatomy__dims" aria-hidden="true">
				<!-- Innenabstand als getönte Bänder -->
				{#if d.pad[3] > 0}<rect x={d.x} y={d.y} width={d.pad[3]} height={d.h} />{/if}
				{#if d.pad[1] > 0}<rect
						x={d.x + d.w - d.pad[1]}
						y={d.y}
						width={d.pad[1]}
						height={d.h}
					/>{/if}
				{#if d.pad[0] > 0}<rect
						x={d.x + d.pad[3]}
						y={d.y}
						width={d.w - d.pad[3] - d.pad[1]}
						height={d.pad[0]}
					/>{/if}
				{#if d.pad[2] > 0}<rect
						x={d.x + d.pad[3]}
						y={d.y + d.h - d.pad[2]}
						width={d.w - d.pad[3] - d.pad[1]}
						height={d.pad[2]}
					/>{/if}
				<!-- Höhe: links vom Element; fehlt dort der Platz, innen am linken Rand -->
				<path d="M{hx} {d.y}v{d.h}M{hx - 5} {d.y}h10M{hx - 5} {d.y + d.h}h10" />
				<text
					x={d.x >= 60 ? hx - 10 : hx + 10}
					y={d.y + d.h / 2}
					text-anchor={d.x >= 60 ? 'end' : 'start'}
					dominant-baseline="middle">{px(d.h)}</text
				>
				<!-- Breite unten -->
				<path
					d="M{d.x} {d.y + d.h + 16}h{d.w}M{d.x} {d.y + d.h + 11}v10M{d.x + d.w} {d.y +
						d.h +
						11}v10"
				/>
				<text x={d.x + d.w / 2} y={d.y + d.h + 34} text-anchor="middle">{px(d.w)}</text>
				<!-- Innenabstand: Zahl über dem Band -->
				{#if d.pad[3] > 0}<text x={d.x + d.pad[3] / 2} y={d.y - 8} text-anchor="middle"
						>{px(d.pad[3])}</text
					>{/if}
				{#if d.pad[1] > 0 && d.pad[1] !== d.pad[3]}<text
						x={d.x + d.w - d.pad[1] / 2}
						y={d.y - 8}
						text-anchor="middle">{px(d.pad[1])}</text
					>{/if}
				{#if d.pad[0] > 0}<text x={d.x + d.w + 8} y={d.y + d.pad[0] / 2} dominant-baseline="middle"
						>{px(d.pad[0])}</text
					>{/if}
				<!-- Radius an der Ecke oben rechts -->
				{#if d.radius > 0}<text x={d.x + d.w + 8} y={d.y - 8}>r {d.radius}</text>{/if}
			</svg>
		{/if}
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
					<strong>{p.label}</strong>
					{#if mode === 'parts'}<p>{p.text}</p>{/if}
					{#if mode === 'dims'}
						<div class="anatomy__head">
							<code>{p.selector}{p.target === 'text' ? ' › Text' : ''}</code>
							<span class="meta">{size(p.nr)}</span>
						</div>
						{#if p.declarations.length}
							<ul class="anatomy__decl">
								{#each p.declarations as d (d.prop)}
									<li><code>{d.prop}</code> <code class:is-token={d.token}>{d.value}</code></li>
								{/each}
							</ul>
						{/if}
					{/if}
				</div>
			</li>
		{/each}
	</ol>
</div>

<style>
	.anatomy {
		display: flex;
		flex-direction: column;
	}
	.anatomy__note {
		font-size: 13px;
		color: var(--site-muted);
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
	.anatomy__dims rect {
		fill: color-mix(in srgb, var(--site-annotation) 22%, transparent);
	}
	.anatomy__dims path {
		fill: none;
		stroke: var(--site-annotation);
		stroke-width: 1.5;
	}
	.anatomy__dims text {
		fill: var(--site-annotation);
		font-family: var(--site-font);
		font-size: 13px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	/* Bühne über die volle Breite, oben und unten Platz für die Nummern */
	.anatomy__stage {
		position: relative;
		min-height: 280px;
		padding: 80px 32px 72px;
		border-bottom: 1px solid var(--site-border);
		/* Feines Punktraster wie auf einem Messblatt; folgt der Textfarbe der Bühne */
		background-image: radial-gradient(
			circle,
			color-mix(in srgb, var(--z-ds-color-text-100) 14%, transparent) 1px,
			transparent 1.2px
		);
		background-size: 16px 16px;
		background-position: center;
	}
	.anatomy__render {
		position: relative;
		z-index: 0;
	}
	/* Fest platzierte Komponenten (Notification) kleben sonst am Rand der Bühne: Hier stehen sie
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
		font-size: 13px;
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
	.anatomy__parts--dims {
		grid-template-columns: minmax(0, 1fr);
	}
	.anatomy__parts > li {
		display: grid;
		grid-template-columns: 22px minmax(0, 1fr);
		gap: 12px;
		padding: 12px 14px;
		border-radius: var(--site-radius);
		background: var(--site-bg);
		transition:
			background-color 160ms var(--site-ease),
			box-shadow 160ms var(--site-ease);
	}
	.anatomy__parts strong {
		display: block;
		font-size: 15px;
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
		font-size: 13px;
		font-weight: 600;
	}
	.anatomy__head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 8px;
	}
	.anatomy__head code {
		font-size: 13px;
		color: var(--site-muted);
	}
	.anatomy__parts p {
		margin: 2px 0 0;
		font-size: 14px;
		color: var(--site-muted);
	}
	.anatomy__decl {
		margin: 0;
		padding: 0;
		list-style: none;
		display: flex;
		flex-direction: column;
		gap: 2px;
		font-size: 13px;
	}
	.anatomy__decl code {
		font-size: 13px;
	}
	.anatomy__decl code:first-child {
		color: var(--site-muted);
	}
	.is-token {
		color: var(--site-code-token);
	}
	@media (max-width: 800px) {
		.anatomy__parts {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
