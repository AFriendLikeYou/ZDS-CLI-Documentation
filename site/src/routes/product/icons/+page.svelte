<script>
	import UsageTable from '$lib/UsageTable.svelte';
	import PageHead from '$lib/PageHead.svelte';
	import IconGallery from '$lib/IconGallery.svelte';

	let { data } = $props();
</script>

<svelte:head><title>Icons · ZDS</title></svelte:head>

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
		<UsageTable
			rows={[
				{
					label: 'Im Projekt',
					command: 'npm install @zeitonline/icons',
					text: 'npm install @zeitonline/icons',
					note: 'SVG-Dateien unter @zeitonline/icons/svg/, das Sprite baut der Build'
				},
				{
					label: 'KI-Assistent',
					command: 'npx zds icon <name>',
					text: 'npx zds icon <name>',
					note: 'Markup und Hinweise zu einem Icon; alle als dist/icons.json'
				}
			]}
		/>
	</PageHead>
	<IconGallery icons={data.icons} groups={data.groups} version={data.version} />
</main>
