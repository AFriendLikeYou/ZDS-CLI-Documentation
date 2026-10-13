<script>
	let { data } = $props();
</script>

<svelte:head><title>Brandhub · ZDS CLI-Version</title></svelte:head>

<main class="site-main site-main--wide" id="inhalt">
	<div class="crumb">Brandhub</div>
	<h1 class="display">Die Marke DIE ZEIT</h1>
	<p class="lead">
		Richtlinien für alle, die mit der Marke arbeiten. Dieser Teil gehört der Website, nicht dem
		Paket: Die Redaktion pflegt ihn im CMS, und Änderungen sind ohne Paket-Release sichtbar.
	</p>
	<div class="cards">
		{#each data.pages as p (p.slug)}
			<a class="page-card" href="/brand/{p.slug}"
				><strong>{p.title}</strong><span>{p.summary}</span></a
			>
		{/each}
	</div>
</main>
