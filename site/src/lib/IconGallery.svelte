<!--
  Icon-Übersicht — in CLI-Version und Doku-Version identisch.

  Kacheln zeigen die Dateien per <img> (vom Browser zwischengespeichert, kein
  Inline-SVG im Seitentext). Viele Icons sind fest schwarz/weiß gezeichnet, darum
  stehen alle auf heller Fläche — so wie auf zeit.de meist auch. „SVG kopieren“
  holt die Datei erst beim Klick.
-->
<script>
	import CopyButton from './CopyButton.svelte';

	/** @type {{ icons: any[], groups: { key: string, label: string, note?: string }[], version: string, base?: string }} */
	let { icons, groups, version, base = '/icons/' } = $props();

	let query = $state('');
	let group = $state('alle');
	/** @type {any | null} */
	let selected = $state(null);
	let svgText = $state('');
	/** @type {HTMLElement | undefined} */
	let detail = $state();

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

	/** @param {any} icon */
	async function select(icon) {
		selected = icon;
		svgText = '';
		// Schmal steht das Detail über den Kacheln — dann dorthin springen.
		if (matchMedia('(max-width: 1000px)').matches) {
			const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
			detail?.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' });
		}
		try {
			svgText = (await (await fetch(`${base}${icon.file}`)).text()).trim();
		} catch {
			// Ohne Netz bleibt nur der Download-Link.
		}
	}
</script>

<div class="icons">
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
		<p class="meta" role="status">{count} von {icons.length} Icons · @zeitonline/icons {version}</p>
	</div>

	<div class="icons__layout">
		<div>
			{#each visible as g (g.key)}
				<section class="icons__group" aria-labelledby="g-{g.key}">
					<h2 id="g-{g.key}">{g.label}</h2>
					{#if g.note}<p class="meta">{g.note}</p>{/if}
					<div class="icons__grid" class:icons__grid--large={g.key === 'games/120'}>
						{#each g.icons as icon (icon.id)}
							<button
								type="button"
								class="icon-tile"
								aria-pressed={selected?.id === icon.id}
								onclick={() => select(icon)}
							>
								<span class="icon-tile__img"
									><img src="{base}{icon.file}" alt="" loading="lazy" /></span
								>
								<span class="icon-tile__name">{icon.name}</span>
							</button>
						{/each}
					</div>
				</section>
			{:else}
				<p>Kein Icon passt zu „{query}“.</p>
			{/each}
		</div>

		<aside class="icon-detail" bind:this={detail} aria-live="polite" aria-label="Ausgewähltes Icon">
			{#if selected}
				<div class="icon-detail__preview">
					<img src="{base}{selected.file}" alt={selected.title} />
				</div>
				<h3>{selected.title}</h3>
				{#if selected.spriteId}
					<!-- Live aus dem Sprite, in der Textfarbe der Seite — so wie im Produkt. -->
					<p class="icon-detail__inline">{@html selected.markup}<span>{selected.title}</span></p>
				{/if}
				<dl>
					<dt>Name</dt>
					<dd><code>{selected.name}</code></dd>
					<dt>Gruppe</dt>
					<dd>{groups.find((g) => g.key === selected.group)?.label ?? selected.group}</dd>
					<dt>Art</dt>
					<dd>{selected.kind === 'linie' ? 'Linien-Icon' : 'Flächen-Icon'}</dd>
					<dt>Farbe</dt>
					<dd>{selected.recolorable ? 'folgt der Textfarbe' : 'fest eingefärbt'}</dd>
				</dl>
				<p class="rail-title">
					{selected.spriteId ? 'Verwendung wie auf zeit.de' : 'Als Datei einbinden'}
				</p>
				<div class="codeblock icon-detail__code"><pre><code>{selected.markup}</code></pre></div>
				<div class="icon-detail__actions">
					<CopyButton text={selected.markup} class="action" label="Markup kopieren" />
					{#if svgText}<CopyButton text={svgText} class="action" label="SVG kopieren" />{/if}
					<a class="action" href="{base}{selected.file}" download="{selected.name}.svg"
						>Herunterladen</a
					>
				</div>
				{#if selected.spriteId}
					<p class="meta">
						Das Symbol <code>{selected.spriteId}</code> steckt im Sprite
						<code>icons-sprite.svg</code>. Schmückend mit <code>aria-hidden</code>; allein stehend
						mit <code>role="img"</code> und <code>aria-label</code>.
					</p>
				{/if}
			{:else}
				<p class="meta">Ein Icon wählen, um Name, Verwendung und Datei zu sehen.</p>
			{/if}
		</aside>
	</div>
</div>

<style>
	.icons__filter {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin-bottom: 8px;
	}
	.icons__filter .seg {
		align-self: flex-start;
		border-radius: 12px;
	}
	.icons__layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 300px;
		gap: 32px;
		align-items: start;
	}
	.icons__group {
		margin-top: 32px;
	}
	.icons__group h2 {
		margin: 0 0 4px;
		font-size: 20px;
	}
	.icons__grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
		gap: 8px;
		margin-top: 12px;
	}
	.icons__grid--large {
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
	}
	.icon-tile {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		padding: 0 0 10px;
		border: 1px solid var(--site-border);
		border-radius: 8px;
		background: transparent;
		overflow: hidden;
		transition:
			border-color 160ms var(--site-ease),
			transform 160ms var(--site-ease);
	}
	@media (hover: hover) and (pointer: fine) {
		.icon-tile:hover {
			border-color: color-mix(in srgb, var(--site-text) 30%, transparent);
		}
	}
	.icon-tile:active {
		transform: scale(0.97);
	}
	.icon-tile[aria-pressed='true'] {
		border-color: var(--site-focus);
		box-shadow: 0 0 0 1px var(--site-focus);
	}
	/* Immer helle Fläche: Viele Icons sind fest schwarz gezeichnet. */
	.icon-tile__img {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 64px;
		background: #fff;
	}
	.icons__grid--large .icon-tile__img {
		height: 120px;
	}
	.icon-tile__img img {
		max-width: 60%;
		max-height: 70%;
	}
	.icon-tile__name {
		max-width: 100%;
		padding: 0 6px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 12px;
		color: var(--site-muted);
	}
	.icon-detail {
		position: sticky;
		top: 84px;
		margin-top: 32px;
		padding: 16px;
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius);
		font-size: 14px;
	}
	.icon-detail__preview {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 140px;
		margin: -16px -16px 12px;
		border-bottom: 1px solid var(--site-border);
		border-radius: var(--site-radius) var(--site-radius) 0 0;
		background: #fff;
	}
	.icon-detail__preview img {
		width: 72px;
		height: 72px;
	}
	.icon-detail h3 {
		margin: 0 0 8px;
		font-size: 18px;
	}
	.icon-detail__inline {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0 0 12px;
		color: var(--site-text);
	}
	.icon-detail dl {
		display: grid;
		grid-template-columns: max-content minmax(0, 1fr);
		gap: 4px 12px;
		margin: 0 0 14px;
	}
	.icon-detail dt {
		color: var(--site-muted);
	}
	.icon-detail dd {
		margin: 0;
	}
	.icon-detail__code pre {
		white-space: pre-wrap;
		word-break: break-all;
		border-radius: 6px;
	}
	.icon-detail__actions {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 10px 0;
	}
	.icon-detail__actions :global(.action) {
		height: 32px;
		padding: 0 10px;
		font-size: 13px;
	}
	.icon-detail__actions :global(.action small) {
		font-size: 13px;
		color: inherit;
	}
	@media (max-width: 1000px) {
		.icons__layout {
			grid-template-columns: minmax(0, 1fr);
		}
		.icon-detail {
			position: static;
			order: -1;
			scroll-margin-top: 140px;
		}
	}
</style>
