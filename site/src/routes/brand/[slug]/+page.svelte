<script>
	import FontPlayground from '$lib/FontPlayground.svelte';

	let { data } = $props();
	const p = $derived(data.page);
</script>

<svelte:head>
	<title>{p.title} · Brandhub · ZDS CLI-Version</title>
	<link rel="alternate" type="text/markdown" href="/brand/{p.slug}.md" />
</svelte:head>

<main class="site-main" id="inhalt">
	<div class="crumb"><a href="/brand">Brandhub</a></div>
	<h1 class="display">{p.title}</h1>
	{#if p.summary}<p class="lead">{p.summary}</p>{/if}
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
	<article class="prose-long">
		{#each data.parts as html, i (i)}
			{@html html}
			{#if i < data.parts.length - 1}<FontPlayground />{/if}
		{/each}
	</article>
	<p class="meta page-foot">
		<a href="/brand/{p.slug}.md">Als Markdown</a> ·
		<a href="/admin/index.html#/collections/brand/entries/{p.slug}">In der Redaktion bearbeiten</a>
	</p>
</main>
