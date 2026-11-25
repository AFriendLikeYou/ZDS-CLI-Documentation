<!--
  Zeichnet die Bausteine einer Textseite (lib/server/blocks.js): Text, Zeilen der Leitfäden,
  Do/Don’t-Paare, Bildergalerien und den Schrift-Playground. Alles HTML stammt vom Server.
-->
<script>
	import Blocks from './Blocks.svelte';
	import DoDont from './DoDont.svelte';
	import FontPlayground from './FontPlayground.svelte';

	/** @type {{ blocks: import('$lib/server/blocks.js').Block[] }} */
	let { blocks } = $props();
</script>

{#each blocks as block, i (i)}
	{#if block.type === 'html'}
		{@html block.html}
	{:else if block.type === 'row'}
		<!-- Zeile eines Leitfadens: Thema als Überschrift, darunter der Inhalt -->
		<section class="guide-row">
			{@html block.topic}
			<div class="guide-row__body"><Blocks blocks={block.body} /></div>
		</section>
	{:else if block.type === 'dodont'}
		<div class="do-dont-group">
			{#each block.cards as card, j (j)}<DoDont {...card} />{/each}
		</div>
	{:else if block.type === 'gallery'}
		<div
			class="image-gallery"
			class:image-gallery--single={block.items.length === 1}
			style:--gallery-ratio={block.ratio}
		>
			{#each block.items as item, j (j)}
				{#if item.card}
					<DoDont {...item.card} />
				{:else}
					<figure class="image-gallery__item">
						<div class="image-gallery__media">{@html item.image}</div>
						<figcaption>{@html item.caption}</figcaption>
					</figure>
				{/if}
			{/each}
		</div>
	{:else if block.type === 'fontPlayground'}
		<FontPlayground />
	{/if}
{/each}
