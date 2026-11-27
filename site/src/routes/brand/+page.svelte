<script>
	import PageCover from '$lib/PageCover.svelte';

	let { data } = $props();
</script>

<svelte:head><title>Brandhub / ZEIT Design</title></svelte:head>

<main class="site-main site-main--wide" id="inhalt">
	<PageCover
		tiles={data.tiles}
		meta={[`${data.pages.length} Seiten`]}
		crumbs={['Brandhub']}
		title="Die Marke DIE ZEIT"
		lead="Richtlinien für alle, die mit der Marke arbeiten. Die Redaktion pflegt diesen Teil selbst; Änderungen sind sofort sichtbar."
	></PageCover>
	<div class="cards">
		{#each data.pages as p (p.slug)}
			<a class="page-card" href="/brand/{p.slug}"
				><strong>{p.title}</strong><span>{p.summary}</span></a
			>
		{/each}
	</div>
</main>
