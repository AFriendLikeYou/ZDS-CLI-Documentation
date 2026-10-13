<script>
	import IconGallery from '$lib/IconGallery.svelte';

	let { data } = $props();
</script>

<svelte:head><title>Icons · ZDS CLI-Version</title></svelte:head>

<main class="site-main site-main--wide" id="inhalt">
	<div class="crumb">Design-System / Grundlagen</div>
	<h1>Icons</h1>
	<p class="lead">
		Alle {data.icons.length} Icons aus dem Paket <code>@zeitonline/icons</code> — dieselben Dateien,
		aus denen zeit.de sein Icon-Sprite baut. Ein Icon anklicken zeigt, wie man es einbindet. Im Code
		heißt das die
		<a href="/components/icon">Icon-Komponente</a>; Agenten fragen
		<code>npx zds icon &lt;name&gt;</code>.
	</p>
	<IconGallery icons={data.icons} groups={data.groups} version={data.version} />
</main>
