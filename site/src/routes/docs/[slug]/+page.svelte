<script>
	import { resolve } from '$app/paths';

	let { data } = $props();
	const d = $derived(data.doc);
	const mdHref = $derived(resolve('/docs/[slug].md', { slug: d.slug }));
</script>

<svelte:head>
	<title>{d.title} · ZDS CLI-Version</title>
	<link rel="alternate" type="text/markdown" href={mdHref} />
</svelte:head>

<main class="site-main" id="inhalt">
	<div class="crumb">Leitfäden / {d.category}</div>
	<h1>{d.title}</h1>
	{#if d.summary}<p class="lead">{d.summary}</p>{/if}
	<div class="badges">
		{#if d.updated}<span class="badge">Stand {d.updated}</span>{/if}
		{#if d.source}<span class="meta"
				>Quelle: {#if d.figma}<a href={d.figma}>{d.source}</a>{:else}{d.source}{/if}</span
			>{/if}
	</div>
	<!-- Redaktion aus src/docs/<slug>.md im Paket — dieselbe Fassung, die `zds docs` ausgibt. -->
	<article class="prose-long">{@html data.html}</article>
</main>

<aside class="site-rail" aria-label="Für Agenten">
	<div>
		<div class="agent-box">
			<p class="rail-title">Für Agenten</p>
			<p>Derselbe Text aus dem Paket:</p>
			<code>npx zds docs {d.slug}</code>
			<code>zds_docs {'{'} slug: "{d.slug}" {'}'}</code>
			<a href={mdHref}>{d.slug}.md</a>
		</div>
	</div>
</aside>
