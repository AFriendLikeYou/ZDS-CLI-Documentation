<!--
  Vorlagen wie bei Astryx: Seiten sind ganze Startpunkte, Blocks fertige Kombinationen weniger
  Komponenten. Beide übernimmt man und tauscht nur die Inhalte.
-->
<script>
	import PageHead from '$lib/PageHead.svelte';
	import PageBar from '$lib/PageBar.svelte';

	let { data } = $props();
	const groups = $derived([
		{
			id: 'seiten',
			title: 'Seiten',
			text: 'Ganze Startpunkte aus Seitenrahmen, Abschnitten und Blocks. Aufbau und Abstände behalten, Inhalte tauschen.',
			items: data.pages
		},
		{
			id: 'blocks',
			title: 'Blocks',
			text: 'Fertige Kombinationen weniger Komponenten, etwa eine Newsletter-Anmeldung oder ein Ressort-Bereich. Sie stehen in einem Abschnitt und kommen in Seiten wieder vor.',
			items: data.blocks
		}
	]);
</script>

<svelte:head>
	<title>Vorlagen / ZEIT Design</title>
</svelte:head>

<main class="site-main site-main--wide" id="inhalt">
	<PageHead
		crumbs={[{ label: 'Design-System', href: '/product' }]}
		title="Vorlagen"
		summary="Seiten und Blocks aus den Komponenten des Pakets, nachgemessen an zeit.de. Wer eine Seite baut, beginnt mit einer Vorlage statt mit einer leeren Datei."
	/>
	<PageBar command="npx --no-install zds build &quot;Idee der Seite&quot;">
		<span><b>{data.pages.length}</b> Seiten, <b>{data.blocks.length}</b> Blocks</span>
	</PageBar>

	{#each groups as g (g.id)}
		<section class="section" id={g.id} aria-labelledby="h-{g.id}">
			<h2 id="h-{g.id}" class="overview-group">{g.title}<span>{g.items.length}</span></h2>
			<p>{g.text}</p>
			<div class="cards">
				{#each g.items as t (t.name)}
					<article class="card">
						<div
							class="card__stage card__stage--template stage stage--fill"
							inert
							aria-hidden="true"
						>
							<div class="template-scale">{@html t.html}</div>
						</div>
						<div class="card__body">
							<a class="card__title" href="/templates/{t.name}">{t.title}</a>
							<p class="card__summary">{t.description}</p>
							<p class="meta">{t.category} / {t.uses.length} Komponenten</p>
						</div>
					</article>
				{/each}
			</div>
		</section>
	{/each}
</main>
