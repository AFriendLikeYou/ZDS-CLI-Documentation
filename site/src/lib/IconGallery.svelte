<!--
  Icon-Übersicht: Suche, Gruppen, Kacheln und ein Infoblatt zum gewählten Icon.

  Icons mit Sprite-Symbol stehen in der Textfarbe der Seite (wie im Produkt) und folgen so
  Hell und Dunkel. Die großen Spiele-Grafiken haben kein Symbol und kommen als Datei.
  „SVG kopieren“ holt die Datei erst beim Klick.
-->
<script>
	import Code from './Code.svelte';
	import { fly } from 'svelte/transition';
	import { MediaQuery } from 'svelte/reactivity';
	import CopyButton from './CopyButton.svelte';

	/** @type {{ icons: any[], groups: { key: string, label: string, note?: string }[], version: string, base?: string }} */
	let { icons, groups, version, base = '/icons/' } = $props();

	const SIZES = [18, 24, 32, 48];

	let query = $state('');
	let group = $state('alle');
	/** @type {any | null} */
	let selected = $state(null);
	let size = $state(24);
	let svgText = $state('');
	// Bewegung nur, wenn erwünscht; sonst erscheint das Blatt ohne Weg.
	const reduced = new MediaQuery('(prefers-reduced-motion: reduce)');

	const q = $derived(query.trim().toLowerCase());
	const visible = $derived(
		groups
			.map((g) => ({
				...g,
				icons: icons.filter(
					(i) =>
						i.group === g.key &&
						(group === 'alle' || group === g.key) &&
						(!q || i.name.includes(q) || i.title.toLowerCase().includes(q))
				)
			}))
			.filter((g) => g.icons.length)
	);
	const count = $derived(visible.reduce((n, g) => n + g.icons.length, 0));
	const groupLabel = $derived(groups.find((g) => g.key === selected?.group)?.label ?? '');

	/** Ein zweiter Klick auf dasselbe Icon schließt das Blatt wieder. @param {any} icon */
	async function select(icon) {
		if (selected?.id === icon.id) return close();
		selected = icon;
		svgText = '';
		try {
			svgText = (await (await fetch(`${base}${icon.file}`)).text()).trim();
		} catch {
			// Ohne Netz bleibt nur „Markup kopieren“.
		}
	}
	function close() {
		selected = null;
		svgText = '';
	}
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && selected && close()} />

{#snippet glyph(/** @type {any} */ icon)}
	{#if icon.spriteId}{@html icon.markup}{:else}<img
			src="{base}{icon.file}"
			alt=""
			loading="lazy"
		/>{/if}
{/snippet}

<div class="icons" class:icons--sheet={selected}>
	<div class="icons__filter">
		<label class="meta" for="icon-suche">Icons durchsuchen</label>
		<input
			id="icon-suche"
			class="search"
			type="search"
			placeholder="z. B. Pfeil, Merkliste, Podcast …"
			bind:value={query}
		/>
		<span class="seg" role="group" aria-label="Gruppe">
			<button type="button" aria-pressed={group === 'alle'} onclick={() => (group = 'alle')}
				>Alle</button
			>
			{#each groups as g (g.key)}
				<button type="button" aria-pressed={group === g.key} onclick={() => (group = g.key)}
					>{g.label}</button
				>
			{/each}
		</span>
		<p class="meta" role="status">
			{count} von {icons.length} Icons / @zeitonline/icons {version}
		</p>
	</div>

	{#each visible as g (g.key)}
		<section class="icons__group" aria-labelledby="g-{g.key}">
			<h2 id="g-{g.key}">{g.label}</h2>
			{#if g.note}<p class="meta">{g.note}</p>{/if}
			<div class="icons__grid" class:icons__grid--large={!g.icons[0]?.spriteId}>
				{#each g.icons as icon (icon.id)}
					<button
						type="button"
						class="icon-tile"
						aria-pressed={selected?.id === icon.id}
						onclick={() => select(icon)}
					>
						<span class="icon-tile__glyph">{@render glyph(icon)}</span>
						<span class="icon-tile__name">{icon.name.replaceAll('-', ' ')}</span>
					</button>
				{/each}
			</div>
		</section>
	{:else}
		<p>Kein Icon passt zu „{query}“.</p>
	{/each}

	{#if selected}
		<!-- Infoblatt am unteren Rand: nicht modal, die Kacheln bleiben bedienbar; Esc oder ✕ schließt. -->
		<aside
			class="icon-sheet"
			aria-label="Ausgewähltes Icon: {selected.title}"
			in:fly={{ y: reduced.current ? 0 : 16, duration: reduced.current ? 150 : 220 }}
			out:fly={{ y: reduced.current ? 0 : 12, duration: 150 }}
		>
			<header class="icon-sheet__head">
				<span>{groupLabel}</span>
				<h3>{selected.name.replaceAll('-', ' ')}</h3>
				<button
					type="button"
					class="icon-sheet__close"
					aria-label="Infoblatt schließen"
					onclick={close}
					><svg
						width="18"
						height="18"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="1.75"
						stroke-linecap="round"
						aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg
					></button
				>
			</header>
			{#if selected.spriteId}
				<div class="icon-sheet__sizes">
					<span>Größe</span>
					<span class="seg" role="group" aria-label="Größe der Vorschau">
						{#each SIZES as s (s)}
							<button type="button" aria-pressed={size === s} onclick={() => (size = s)}>{s}</button
							>
						{/each}
					</span>
				</div>
			{/if}
			<div class="icon-sheet__stage" style:--icon-size="{selected.spriteId ? size : 120}px">
				{@render glyph(selected)}
			</div>
			<div class="icon-sheet__code">
				<Code code={selected.markup} lang="html" />
				<div class="icon-sheet__actions">
					<CopyButton text={selected.markup} class="action" label="Markup kopieren" />
					{#if svgText}<CopyButton text={svgText} class="action" label="SVG kopieren" />{/if}
				</div>
			</div>
		</aside>
	{/if}
</div>

<style>
	/* Suche und Gruppen wie in der Übersicht des Design-Systems */
	.icons__filter {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-top: 32px;
	}
	.icons__filter .search {
		max-width: 420px;
	}
	.icons__filter .seg {
		align-self: flex-start;
	}
	/* Platz unten, solange das Infoblatt offen ist, damit es die letzte Reihe nicht verdeckt */
	.icons--sheet {
		padding-bottom: 440px;
	}
	.icons__group {
		margin-top: 56px;
		scroll-margin-top: 88px;
	}
	.icons__group h2 {
		margin: 0 0 4px;
		font-size: var(--site-type-l);
	}
	.icons__grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
		gap: 12px;
		margin-top: 16px;
	}
	.icons__grid--large {
		grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
	}
	/* Kachel: quadratisch, ruhige Fläche, Icon in Textfarbe, Name darunter */
	.icon-tile {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12px;
		aspect-ratio: 1;
		padding: 12px;
		border: 1px solid transparent;
		border-radius: var(--site-radius-large);
		background: var(--site-surface);
		color: var(--site-text);
		transition:
			border-color 150ms ease-out,
			transform 150ms ease-out;
		-webkit-tap-highlight-color: transparent;
	}
	@media (hover: hover) and (pointer: fine) {
		.icon-tile:hover {
			border-color: var(--site-border);
		}
	}
	.icon-tile:active {
		transform: scale(0.96);
	}
	.icon-tile[aria-pressed='true'] {
		border-color: var(--site-text);
	}
	.icon-tile__glyph {
		display: grid;
		place-items: center;
		height: 32px;
	}
	.icon-tile__glyph :global(svg) {
		width: 28px;
		height: 28px;
	}
	.icons__grid--large .icon-tile__glyph {
		height: auto;
	}
	.icons__grid--large .icon-tile__glyph img {
		width: 96px;
		height: 96px;
	}
	.icon-tile__name {
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: var(--site-type-m);
		color: var(--site-muted);
	}
	/* Infoblatt am unteren Fensterrand, mittig über dem Inhalt (nicht über der Seitenleiste) */
	.icon-sheet {
		position: fixed;
		bottom: max(16px, env(safe-area-inset-bottom, 0px));
		left: calc(50% + var(--site-sidebar) / 2);
		z-index: 20;
		display: flex;
		flex-direction: column;
		gap: 16px;
		width: min(560px, calc(100% - var(--site-sidebar) - 48px));
		max-height: min(80vh, 640px);
		padding: 20px 24px 24px;
		transform: translateX(-50%);
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius-large);
		background: var(--site-bg);
		box-shadow:
			0 1px 2px rgb(0 0 0 / 0.06),
			0 12px 40px rgb(0 0 0 / 0.16);
		overflow-y: auto;
		overscroll-behavior: contain;
		font-size: var(--site-type-m);
	}
	:global(.site-shell--collapsed) .icon-sheet {
		left: 50%;
		width: min(560px, calc(100% - 48px));
	}
	.icon-sheet__head {
		position: relative;
		padding: 0 48px 16px 0;
		border-bottom: 1px solid var(--site-border);
		color: var(--site-muted);
	}
	.icon-sheet__head h3 {
		margin: 4px 0 0;
		font-size: var(--site-type-xl);
		letter-spacing: var(--site-tracking-l);
		color: var(--site-text);
	}
	.icon-sheet__close {
		position: absolute;
		top: -4px;
		right: -8px;
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border: 0;
		border-radius: 50%;
		background: var(--site-surface);
		color: var(--site-text);
		transition: transform 150ms ease-out;
		-webkit-tap-highlight-color: transparent;
	}
	.icon-sheet__close:active {
		transform: scale(0.96);
	}
	.icon-sheet__sizes {
		display: flex;
		align-items: center;
		gap: 12px;
		font-weight: 600;
	}
	/* Bühne mit Punktraster, das Icon in der gewählten Größe */
	.icon-sheet__stage {
		display: grid;
		place-items: center;
		min-height: 180px;
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius);
		background-color: var(--site-surface);
		background-image: radial-gradient(circle, var(--site-border) 1px, transparent 1px);
		background-size: 16px 16px;
		color: var(--site-text);
	}
	.icon-sheet__stage :global(svg),
	.icon-sheet__stage img {
		width: var(--icon-size);
		height: var(--icon-size);
	}
	.icon-sheet__code :global(pre) {
		margin: 0 0 8px;
		padding: 12px 12px;
		border-radius: var(--site-radius-inner);
		background: var(--site-code);
		font-size: var(--site-type-s);
	}
	.icon-sheet__actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.icon-sheet__actions :global(.action) {
		height: 32px;
		padding: 0 12px;
		font-size: var(--site-type-s);
	}
	.icon-sheet__actions :global(.action small) {
		font-size: var(--site-type-s);
		color: inherit;
	}
	@media (prefers-reduced-motion: reduce) {
		.icon-tile {
			transition: none;
		}
	}
	@media (max-width: 800px) {
		.icon-sheet,
		:global(.site-shell--collapsed) .icon-sheet {
			left: 50%;
			width: calc(100% - 24px);
		}
	}
</style>
