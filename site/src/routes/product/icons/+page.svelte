<script>
	import PageBar from '$lib/PageBar.svelte';
	import Code from '$lib/Code.svelte';
	import PageHead from '$lib/PageHead.svelte';
	import IconGallery from '$lib/IconGallery.svelte';

	let { data } = $props();
</script>

<svelte:head><title>Icons / ZEIT Design</title></svelte:head>

<main class="site-main site-main--wide" id="inhalt">
	<PageHead
		crumbs={[{ label: 'Design-System', href: '/product' }, { label: 'Grundlagen' }]}
		title="Icons"
	>
		{#snippet lead()}
			Alle {data.icons.length} Icons aus <code>@zeitonline/icons</code>, dieselben Dateien, aus
			denen zeit.de sein Icon-Sprite baut. Ein Icon anklicken zeigt, wie man es einbindet. Im Code
			ist das die <a href="/components/icon">Icon-Komponente</a>.
		{/snippet}
	</PageHead>
	<PageBar md="/product/icons.md" command="npx --no-install zds icon">
		<span><code>@zeitonline/icons</code> <b>{data.version}</b></span>
		<span><b>{data.icons.length}</b> Icons</span>
	</PageBar>
	<IconGallery icons={data.icons} groups={data.groups} version={data.version} />

	<section class="section" id="einbinden" aria-labelledby="h-einbinden">
		<h2 id="h-einbinden">Einbinden</h2>
		<p>
			Die SVG-Dateien liegen danach unter <code>@zeitonline/icons/svg/</code>, das Sprite baut der
			Build. Alle Icons als Daten stehen in <code>dist/icons.json</code>.
		</p>
		<Code lang="sh" code="npm install @zeitonline/icons" />
	</section>
</main>
