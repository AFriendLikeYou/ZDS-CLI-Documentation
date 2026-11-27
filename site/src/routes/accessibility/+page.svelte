<script>
	import PageCover from '$lib/PageCover.svelte';

	let { data } = $props();
</script>

<svelte:head><title>Accessibility / ZEIT Design</title></svelte:head>

<main class="site-main site-main--wide" id="inhalt">
	<PageCover
		tiles={data.tiles}
		meta={[`${data.docs.length} Leitfäden`]}
		crumbs={['Accessibility']}
		title="Accessibility"
		lead="Barrierefreiheit von den Grundlagen bis zur Checkliste — damit DIE ZEIT von allen Menschen zuverlässig nutzbar ist."
	></PageCover>

	<div class="cards">
		{#each data.docs as d (d.slug)}
			<a class="page-card" href="/docs/{d.slug}"
				><strong>{d.title}</strong><span>{d.summary}</span></a
			>
		{/each}
	</div>
</main>
