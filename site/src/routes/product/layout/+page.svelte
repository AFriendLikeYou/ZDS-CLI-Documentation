<script>
	import PageHead from '$lib/PageHead.svelte';

	let { data } = $props();
	const L = $derived(data.layout);

	const MIN = 320;
	const MAX = 1600;
	let width = $state(1440);
	const PRESETS = [375, 428, 834, 1000, 1024, 1440];

	const gap = $derived(width >= 768 ? L.gap.tablet : L.gap.mobile);
	const page = $derived(Math.min(width, L.widths[0].px));
	/** Breite einer inneren Spalte bei dieser Fensterbreite. @param {any} w */
	const actual = (w) =>
		w.token === L.widths[0].token
			? page
			: w.from && width < w.from
				? page - 2 * gap
				: Math.min(page - 2 * gap, w.px);
	const current = $derived(L.breakpoints.findLast((/** @type {any} */ b) => width >= b.min));
	const scale = $derived(Math.min(1, 720 / width));
	const COLORS = ['var(--z-ds-color-text-100)', '#1f6fd1', '#c27a00', '#1f8a50'];
</script>

<svelte:head><title>Layout / ZEIT Design</title></svelte:head>

<main class="site-main site-main--component" id="inhalt">
	<PageHead
		crumbs={[{ label: 'Design-System', href: '/product' }, { label: 'Grundlagen' }]}
		title="Layout"
	>
		{#snippet lead()}
			Wie breit eine Seite wird, wo sie umbricht und wie viel Rand sie hat. Alle Werte stammen aus
			den CSS-Dateien von zeit.de; die Tabellen nennen die Stelle.
		{/snippet}
	</PageHead>

	<section class="section" id="breiten" aria-labelledby="h-breiten">
		<h2 id="h-breiten">Breiten</h2>
		<div class="layout-control">
			<label for="layout-width"
				>Fensterbreite <b>{width} px</b> · {current.name} · Rand {gap} px</label
			>
			<input id="layout-width" type="range" min={MIN} max={MAX} bind:value={width} />
			<div class="layout-presets">
				{#each PRESETS as p (p)}
					<button type="button" aria-pressed={width === p} onclick={() => (width = p)}>{p}</button>
				{/each}
			</div>
		</div>
		<div class="layout-stage" aria-hidden="true">
			<div class="layout-viewport" style:width="{width * scale}px">
				<div
					class="layout-gap"
					style:width="{gap * scale}px"
					style:left="{((width - page) / 2) * scale}px"
				></div>
				<div
					class="layout-gap"
					style:width="{gap * scale}px"
					style:right="{((width - page) / 2) * scale}px"
				></div>
				{#each L.widths as w, i (w.token)}
					<div
						class="layout-band"
						style:width="{actual(w) * scale}px"
						style:inset-block="{12 + i * 22}px"
						style:--c={COLORS[i]}
					></div>
				{/each}
			</div>
		</div>
		<div class="panel panel--scroll">
			<table class="table">
				<thead>
					<tr
						><th>Breite</th><th>Token</th><th>Wert</th><th>Jetzt</th><th>Quelle auf zeit.de</th></tr
					>
				</thead>
				<tbody>
					{#each L.widths as w, i (w.token)}
						<tr>
							<td><span class="layout-swatch" style:--c={COLORS[i]}></span>{w.name}</td>
							<td><code>{w.token}</code></td>
							<td>{w.px} px{w.from ? ` ab ${w.from} px` : ''}</td>
							<td><b>{Math.round(actual(w))} px</b></td>
							<td class="meta">{w.source}</td>
						</tr>
					{/each}
					<tr>
						<td><span class="layout-swatch layout-swatch--gap"></span>Seitenrand</td>
						<td><code>{L.gap.token}</code></td>
						<td>{L.gap.mobile} px, ab 768 px {L.gap.tablet} px</td>
						<td><b>{gap} px</b></td>
						<td class="meta">{L.gap.source}</td>
					</tr>
				</tbody>
			</table>
		</div>
	</section>

	<section class="section" id="breakpoints" aria-labelledby="h-breakpoints">
		<h2 id="h-breakpoints">Breakpoints</h2>
		<p>
			Vier Bereiche mit den Namen, die zeit.de selbst setzt. CSS-Variablen gehen in Media Queries
			nicht; die Werte stehen deshalb direkt im CSS.
		</p>
		<div class="panel panel--scroll">
			<table class="table">
				<thead>
					<tr
						><th>Name</th><th>Ab</th><th>Media Query</th><th>Was sich ändert</th><th>Regeln</th></tr
					>
				</thead>
				<tbody>
					{#each L.breakpoints as b (b.name)}
						<tr class:layout-row--on={b === current}>
							<td><b>{b.name}</b></td>
							<td>{b.min} px</td>
							<td
								>{#if b.query}<code>{b.query}</code>{:else}–{/if}</td
							>
							<td>{b.changes}</td>
							<td class="meta">{b.rules ?? ''}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section class="section" id="bildformate" aria-labelledby="h-bildformate">
		<h2 id="h-bildformate">Bildformate</h2>
		<p>
			Neun Formate aus base.css von zeit.de, je für schmal (bis 767 px) und breit (ab 768 px). Im
			Markup als zwei Klassen, etwa <code>z-variant--mobile-square z-variant--desktop-wide</code>.
			Teaser, Kiosk und Artikelbild haben wie auf zeit.de eigene Klassen mit denselben Werten.
		</p>
		<div class="layout-formats">
			{#each L.formats as f (f.name)}
				{@const [a, b] = f.ratio.split('/').map(Number)}
				<figure class="layout-format">
					<div class="layout-format__box">
						<i style:aspect-ratio={f.ratio} style:width="{a >= b ? 72 : (72 * a) / b}px"></i>
					</div>
					<figcaption><b>{f.name}</b> {a}:{b}<br /><code>{f.desktop}</code></figcaption>
				</figure>
			{/each}
		</div>
	</section>

	<section class="section" id="bausteine" aria-labelledby="h-bausteine">
		<h2 id="h-bausteine">Layout-Bausteine</h2>
		<p>Setzen diese Werte im Markup um. Jede hat eine eigene Seite.</p>
		<ul class="layout-list">
			{#each data.components as c (c.slug)}
				<li><a href="/components/{c.slug}">{c.name}</a> <span class="meta">{c.summary}</span></li>
			{/each}
		</ul>
	</section>
</main>

<style>
	.layout-control {
		display: grid;
		gap: 0.5rem;
		margin-bottom: 1rem;
	}
	.layout-control input {
		width: 100%;
	}
	.layout-presets {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
	}
	.layout-presets button {
		background: none;
		border: 1px solid var(--site-border);
		border-radius: 999px;
		color: inherit;
		cursor: pointer;
		font: inherit;
		font-size: var(--site-type-s);
		padding: 0.125rem 0.75rem;
	}
	.layout-presets button[aria-pressed='true'] {
		background: var(--site-text);
		color: var(--site-bg);
	}
	.layout-stage {
		background: var(--site-surface);
		border-radius: var(--site-radius);
		margin-bottom: 1rem;
		overflow: hidden;
		padding: 1rem;
	}
	.layout-viewport {
		background: var(--site-bg);
		border-radius: var(--site-radius-inner);
		height: 180px;
		margin-inline: auto;
		max-width: 100%;
		position: relative;
	}
	.layout-gap {
		background: repeating-linear-gradient(
			45deg,
			color-mix(in srgb, var(--site-annotation) 25%, transparent) 0 4px,
			transparent 4px 8px
		);
		inset-block: 0;
		position: absolute;
	}
	.layout-band {
		border-inline: 2px solid var(--c);
		left: 50%;
		position: absolute;
		transform: translateX(-50%);
	}
	.layout-swatch {
		border-top: 2px solid var(--c);
		display: inline-block;
		margin-right: 0.5rem;
		vertical-align: middle;
		width: 14px;
	}
	.layout-swatch--gap {
		--c: var(--site-annotation);
	}
	.layout-row--on td {
		background: var(--site-surface);
	}
	.layout-formats {
		display: grid;
		gap: 0.75rem;
		grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
	}
	.layout-format {
		margin: 0;
	}
	.layout-format__box {
		align-items: center;
		background: var(--site-surface);
		border-radius: var(--site-radius-inner);
		display: flex;
		height: 96px;
		justify-content: center;
	}
	.layout-format__box i {
		background: var(--site-soft);
		border-radius: 3px;
		display: block;
	}
	.layout-format figcaption {
		font-size: var(--site-type-s);
		margin-top: 0.375rem;
	}
	.layout-list {
		display: grid;
		gap: 0.375rem;
		padding-left: 1.25rem;
	}
</style>
