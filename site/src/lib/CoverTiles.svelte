<!--
  Versetzte Kacheln für die Fläche im Seitenkopf (PageCover): abwechselnd auf zwei Spalten
  verteilt, die zweite Spalte sitzt tiefer. Rein schmückend — der Titel daneben sagt, worum es geht.
-->
<script>
	/** @type {{ tiles: { icon?: string, text?: string, color?: string }[]}} */
	let { tiles } = $props();
	const columns = $derived(
		[0, 1].map((n) => tiles.filter((_, i) => i % 2 === n)).filter((c) => c.length)
	);
</script>

<div class="cover-tiles" aria-hidden="true">
	{#each columns as column, i (i)}
		<div class="cover-tiles__column">
			{#each column as tile, j (j)}
				<span class="cover-tile" class:cover-tile--long={(tile.text?.length ?? 0) > 3}>
					{#if tile.icon}
						<!-- Icon-Markup aus dem Paket (dist/icons.json), kein Nutzertext. -->
						{@html tile.icon}
					{:else if tile.color}
						<span class="cover-tile__color" style:background="var({tile.color})"></span>
					{:else}
						{tile.text}
					{/if}
				</span>
			{/each}
		</div>
	{/each}
</div>

<style>
	.cover-tiles {
		display: flex;
		align-items: flex-start;
		gap: 16px;
	}
	.cover-tiles__column {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.cover-tiles__column + .cover-tiles__column {
		margin-top: 40px;
	}
	.cover-tile {
		display: grid;
		place-items: center;
		width: 124px;
		height: 124px;
		border-radius: var(--site-radius-large);
		background: var(--site-bg);
		box-shadow: var(--site-lift);
		color: var(--site-text);
		font-size: var(--site-type-xl);
		font-weight: 600;
		line-height: 1;
	}
	.cover-tile--long {
		font-size: var(--site-type-l);
	}
	.cover-tile :global(.z-icon) {
		width: 40px;
		height: 40px;
	}
	.cover-tile__color {
		width: 56px;
		height: 56px;
		border-radius: var(--z-ds-border-radius-8);
	}
	@media (max-width: 800px) {
		.cover-tile {
			width: 88px;
			height: 88px;
			font-size: var(--site-type-l);
		}
		.cover-tile--long {
			font-size: var(--site-type-m);
		}
		.cover-tiles__column + .cover-tiles__column {
			margin-top: 24px;
		}
	}
</style>
