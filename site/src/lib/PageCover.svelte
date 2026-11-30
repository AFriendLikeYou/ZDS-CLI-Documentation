<!--
  Seitenkopf für Übersichtsseiten (Einstieg in einen Bereich), nach den Figma-Guidelines: links Brotkrumen, Titel, ein Satz Einordnung, Verweise
  und unten die Randangaben; rechts eine ruhige Fläche mit dem, worum es geht (CoverTiles.svelte).
-->
<script>
	import CoverTiles from './CoverTiles.svelte';

	/**
	 * @type {{
	 *   crumbs: string[],                          // Weg zur Seite, letzter Eintrag = diese Seite
	 *   title: string,
	 *   lead?: string,
	 *   links?: import('svelte').Snippet,          // Verweise unter der Einleitung
	 *   meta?: string[],                           // Randangaben unten (Anzahl, Paket …)
	 *   tiles: any[]                               // Kacheln der Fläche rechts (lib/server/tiles.js)
	 * }}
	 */
	let { crumbs, title, lead, links, meta = [], tiles } = $props();
</script>

<header class="page-cover">
	<div class="page-cover__text">
		<p class="page-cover__crumbs">
			{#each crumbs as crumb, i (i)}
				<span class:page-cover__crumb--current={i === crumbs.length - 1}>{crumb}</span>
			{/each}
		</p>
		<div class="page-cover__main">
			<h1 class="page-cover__title">{title}</h1>
			{#if lead}<p class="page-cover__lead">{lead}</p>{/if}
			{#if links}<div class="page-cover__links">{@render links()}</div>{/if}
		</div>
		{#if meta.length}
			<div class="page-cover__meta">
				{#each meta as m (m)}<span>{m}</span>{/each}
			</div>
		{/if}
	</div>
	<div class="page-cover__visual"><CoverTiles {tiles} /></div>
</header>

<style>
	.page-cover {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		min-height: 440px;
		margin-bottom: 40px;
		border-radius: var(--site-radius-large);
		overflow: hidden;
		background: var(--site-surface);
	}
	.page-cover__text {
		display: flex;
		flex-direction: column;
		gap: 24px;
		min-width: 0;
		padding: 32px 40px;
	}
	.page-cover__crumbs {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 16px;
		margin: 0;
		font-size: var(--site-type-m);
		color: var(--site-muted);
	}
	.page-cover__crumb--current {
		color: var(--site-text);
	}
	/* Titel und Einleitung stehen in der Mitte der Höhe, wie auf den Figma-Titelseiten. */
	.page-cover__main {
		display: flex;
		flex: 1;
		flex-direction: column;
		justify-content: center;
		gap: 16px;
	}
	.page-cover__title {
		margin: 0;
		font-size: var(--site-type-xl);
		font-weight: 600;
		line-height: 1.1;
		letter-spacing: var(--site-tracking-l);
		text-wrap: balance;
	}
	.page-cover__lead {
		margin: 0;
		max-width: 44ch;
		font-size: var(--site-type-l);
		line-height: 1.5;
	}
	.page-cover__links {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		margin-top: 4px;
	}
	.page-cover__meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px 16px;
		font-size: var(--site-type-m);
		color: var(--site-muted);
	}
	.page-cover__visual {
		display: grid;
		place-items: center;
		min-width: 0;
		padding: 32px;
		background: var(--site-tint);
	}
	@media (max-width: 800px) {
		.page-cover {
			grid-template-columns: minmax(0, 1fr);
			min-height: 0;
		}
		.page-cover__text {
			padding: 24px 20px;
		}
		.page-cover__visual {
			order: -1;
			padding: 24px;
		}
	}
</style>
