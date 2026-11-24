<script>
	import VariantInfo from '$lib/VariantInfo.svelte';

	let { data } = $props();
</script>

<svelte:head><title>ZEIT BrandSite · ZDS CLI-Version</title></svelte:head>

<main class="site-main site-main--wide home" id="inhalt">
	<VariantInfo componentCount={data.counts.components} />
	<p class="crumb">DIE ZEIT</p>
	<h1 class="display">Marke und Produkt an einem Ort</h1>
	<p class="lead">
		Der Brandhub beschreibt, wofür die Marke steht und wie sie aussieht. Das Design-System ist der
		Baukasten, aus dem Oberflächen entstehen. Beide teilen dieselben Farben, Schriften und
		Komponenten.
	</p>
	<div class="worlds">
		<a class="world" href="/brand">
			<span class="world__eyebrow">Für alle, die über die Marke sprechen</span>
			<strong class="world__title">Brandhub</strong>
			<span class="world__text"
				>Markenstrategie, Logo, Farbe — redaktionell gepflegt, unabhängig vom Baukasten.</span
			>
			<span class="meta">{data.counts.brand} Seiten</span>
		</a>
		<a class="world" href="/product">
			<span class="world__eyebrow">Für alle, die Oberflächen bauen</span>
			<strong class="world__title">Design-System</strong>
			<span class="world__text"
				>Komponenten mit Playground, Anatomie und Figma-Abgleich — plus Werkzeuge für Entwicklung
				und KI-Assistenten.</span
			>
			<span class="meta">{data.counts.docs} Leitfäden · {data.counts.components} Komponenten</span>
		</a>
	</div>
</main>
