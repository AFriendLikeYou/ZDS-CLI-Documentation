<script>
	import PageHead from '$lib/PageHead.svelte';
	import Blocks from '$lib/Blocks.svelte';
	import PageBar from '$lib/PageBar.svelte';

	let { data } = $props();
	const p = $derived(data.page);
</script>

<svelte:head>
	<title>{p.title} / Brandhub / ZEIT Design</title>
	<link rel="alternate" type="text/markdown" href="/brand/{p.slug}.md" />
</svelte:head>

<main class="site-main site-main--text" id="inhalt">
	<PageHead crumbs={[{ label: 'Brandhub', href: '/brand' }]} title={p.title} summary={p.summary} />
	<PageBar md="/brand/{p.slug}.md">
		{#if p.updated}<span>Stand <b>{p.updated}</b></span>{/if}
	</PageBar>
	{#if p.aufmacher}
		<!-- Aufmacher: einmal je Seite, 16:9, breiter als die Lesespalte. Pflegt die Redaktion im Kopf der Seite. -->
		<figure class="lead-image">
			<img src={p.aufmacher} alt={p.aufmacherAlt ?? ''} />
		</figure>
	{/if}
	{#if p.video}
		<!-- svelte-ignore a11y_media_has_caption -->
		<video
			class="brand-video"
			src={p.video}
			controls
			preload="metadata"
			title={p.videoTitle ?? p.title}
		></video>
	{/if}
	<!-- Redaktion aus docs/content/brand/*.md; Live-Bausteine aus Tokens und Komponenten des Pakets. -->
	<article class="prose-long prose-long--brand">
		<Blocks blocks={data.blocks} />
	</article>
	<p class="meta page-foot">
		<a href="/admin/index.html#/collections/brand/entries/{p.slug}">In der Redaktion bearbeiten</a>
	</p>
</main>
