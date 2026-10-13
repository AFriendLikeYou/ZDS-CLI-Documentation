<!--
  Anatomie — nummerierte Bauteile auf dem echten Rendering.

  Die Bauteile stehen in der Definition (`anatomy.parts`), ihre Deklarationen
  liest das Paket aus dem Pattern-CSS. Positionen und Maße werden hier am
  gerenderten Element GEMESSEN (getBoundingClientRect), nicht eingetragen —
  ändert sich das CSS, wandern Rahmen und Zahlen von selbst mit.
-->
<script>
	import { onMount } from 'svelte';
	import { instantiate } from '@zeitonline/zds/instantiate';

	let { component } = $props();
	// svelte-ignore state_referenced_locally
	const c = component;
	const parts = c.anatomy.parts;
	const html = instantiate(c, c.anatomy.values);

	/** @type {HTMLElement | undefined} */
	let stage = $state();
	/** @type {({ nr: number, x: number, y: number, w: number, h: number, mx: number, my: number } | null)[]} */
	let boxes = $state([]);
	/** @type {number | null} */
	let active = $state(null);

	function measure() {
		if (!stage) return;
		const base = stage.getBoundingClientRect();
		boxes = parts.map((/** @type {any} */ p) => {
			const el = stage?.querySelector(p.selector);
			if (!el) return null;
			let rect = el.getBoundingClientRect();
			if (p.target === 'text') {
				const text = [...el.childNodes].find(
					(n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim()
				);
				if (!text) return null;
				const range = document.createRange();
				range.selectNodeContents(text);
				rect = range.getBoundingClientRect();
			}
			return {
				nr: p.nr,
				x: rect.left - base.left,
				y: rect.top - base.top,
				w: rect.width,
				h: rect.height,
				mx: -11,
				my: -11
			};
		});
		// Marker ausweichen lassen: Ecke für Ecke, bis keiner einen anderen verdeckt.
		/** @type {{ x: number, y: number }[]} */
		const placed = [];
		for (const box of boxes) {
			if (!box) continue;
			const corners = [
				[-11, -11],
				[box.w - 11, -11],
				[box.w - 11, box.h - 11],
				[-11, box.h - 11]
			];
			const free =
				corners.find(([dx, dy]) =>
					placed.every((q) => Math.hypot(box.x + dx - q.x, box.y + dy - q.y) >= 26)
				) ?? corners[0];
			[box.mx, box.my] = free;
			placed.push({ x: box.x + free[0], y: box.y + free[1] });
		}
	}

	onMount(() => {
		measure();
		const observer = new ResizeObserver(measure);
		if (stage) observer.observe(stage);
		return () => observer.disconnect();
	});

	/** @param {number} nr */
	const size = (nr) => {
		const b = boxes.find((x) => x?.nr === nr);
		return b ? `${Math.round(b.w)} × ${Math.round(b.h)} px` : '';
	};
</script>

<div class="panel anatomy" class:anatomy--stacked={c.preview === 'frame'}>
	<div
		class="stage zds-stage--light anatomy__stage"
		class:stage--fill={c.preview === 'fill'}
		class:stage--frame={c.preview === 'frame'}
		bind:this={stage}
	>
		<div class="anatomy__render" inert>{@html html}</div>
		{#each boxes as box, i (i)}
			{#if box}
				<span
					class="anatomy__box"
					class:is-active={active === box.nr}
					class:is-dimmed={active !== null && active !== box.nr}
					style:left="{box.x}px"
					style:top="{box.y}px"
					style:width="{box.w}px"
					style:height="{box.h}px"
					aria-hidden="true"
				>
					<span class="anatomy__marker" style:left="{box.mx}px" style:top="{box.my}px"
						>{box.nr}</span
					>
				</span>
			{/if}
		{/each}
	</div>
	<ol class="anatomy__parts">
		{#each parts as p (p.nr)}
			<li onpointerenter={() => (active = p.nr)} onpointerleave={() => (active = null)}>
				<span class="anatomy__nr" aria-hidden="true">{p.nr}</span>
				<div>
					<div class="anatomy__head">
						<strong>{p.label}</strong>
						<code>{p.selector}{p.target === 'text' ? ' › Text' : ''}</code>
						<span class="meta">{size(p.nr)}</span>
					</div>
					<p>{p.text}</p>
					{#if p.declarations.length}
						<ul class="anatomy__decl">
							{#each p.declarations as d (d.prop)}
								<li><code>{d.prop}</code> <code class:is-token={d.token}>{d.value}</code></li>
							{/each}
						</ul>
					{/if}
				</div>
			</li>
		{/each}
	</ol>
</div>

<style>
	.anatomy {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
	}
	.anatomy__stage {
		position: relative;
		min-height: 260px;
		padding: 48px 32px;
		border-right: 1px solid var(--site-border);
	}
	/* Fest positionierte Komponenten sind breiter als eine halbe Spalte: Vorschau oben, Teile darunter. */
	.anatomy--stacked {
		grid-template-columns: minmax(0, 1fr);
	}
	.anatomy--stacked .anatomy__stage {
		min-height: 160px;
		border-right: 0;
		border-bottom: 1px solid var(--site-border);
	}
	.anatomy__render {
		position: relative;
		z-index: 0;
	}
	.anatomy__box {
		position: absolute;
		z-index: 1;
		outline: 1.5px dashed #d4246a;
		outline-offset: 0;
		pointer-events: none;
		transition:
			opacity 160ms var(--site-ease),
			outline-color 160ms var(--site-ease);
	}
	.anatomy__box.is-active {
		outline-style: solid;
		background: color-mix(in srgb, #d4246a 8%, transparent);
	}
	.anatomy__box.is-dimmed {
		opacity: 0.25;
	}
	.anatomy__marker {
		position: absolute;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		border-radius: 999px;
		background: #d4246a;
		color: #fff;
		font-family: var(--site-font);
		font-size: 11px;
		font-weight: 700;
	}
	.anatomy__parts {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.anatomy__parts > li {
		display: grid;
		grid-template-columns: 22px minmax(0, 1fr);
		gap: 12px;
		padding: 14px 16px;
		transition: background-color 160ms var(--site-ease);
	}
	.anatomy__parts > li + li {
		border-top: 1px solid var(--site-border);
	}
	.anatomy__parts > li:hover {
		background: var(--site-surface);
	}
	.anatomy__nr {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		border-radius: 999px;
		background: #d4246a;
		color: #fff;
		font-size: 11px;
		font-weight: 700;
	}
	.anatomy__head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 8px;
	}
	.anatomy__head code {
		font-size: 12px;
		color: var(--site-muted);
	}
	.anatomy__parts p {
		margin: 4px 0 8px;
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
		font-size: 12px;
	}
	.anatomy__decl code {
		font-size: 12px;
	}
	.anatomy__decl code:first-child {
		color: var(--site-muted);
	}
	.is-token {
		color: #2563c9;
	}
	:global(html.color-scheme-dark) .is-token {
		color: #7aa2f7;
	}
	@media (prefers-color-scheme: dark) {
		:global(html:not(.color-scheme-light)) .is-token {
			color: #7aa2f7;
		}
	}
	@media (max-width: 800px) {
		.anatomy {
			grid-template-columns: minmax(0, 1fr);
		}
		.anatomy__stage {
			border-right: 0;
			border-bottom: 1px solid var(--site-border);
		}
	}
</style>
