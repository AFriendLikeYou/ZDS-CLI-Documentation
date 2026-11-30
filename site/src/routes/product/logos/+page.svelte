<script>
	import PageHead from '$lib/PageHead.svelte';

	let { data } = $props();
	/** Seitenverhältnis aus der viewBox. @param {string} vb */
	const ratio = (vb) => {
		const [, , w, h] = vb.split(/\s+/).map(Number);
		return `${w} / ${h}`;
	};
</script>

<svelte:head><title>Logos / ZEIT Design</title></svelte:head>

<main class="site-main site-main--component" id="inhalt">
	<PageHead
		crumbs={[{ label: 'Design-System', href: '/product' }, { label: 'Grundlagen' }]}
		title="Logos"
	>
		{#snippet lead()}
			Die Logos im Paket. Das ZEIT-Logo steckt im Icon-Sprite, die Partnerlogos in einem eigenen
			Sprite, damit das Icon-Sprite klein bleibt. Eingebunden wie Icons, über die id.
		{/snippet}
	</PageHead>

	<section class="section" id="logos" aria-labelledby="h-logos">
		<h2 id="h-logos">Im Paket</h2>
		<div class="logo-grid">
			{#each data.logos as l (l.id)}
				<figure class="logo-card">
					<div class="logo-card__stage">
						<svg style:aspect-ratio={ratio(l.viewBox)} role="img" aria-label={l.name}>
							<use href="/{l.sprite}-sprite.svg#{l.id}" />
						</svg>
					</div>
					<figcaption>
						<b>{l.name}</b><br /><code>{l.id}</code>
						<span class="meta"
							>{l.sprite === 'icons' ? 'icons-sprite.svg' : 'logos-sprite.svg'}</span
						>
					</figcaption>
				</figure>
			{/each}
		</div>
	</section>

	<section class="section" id="einbinden" aria-labelledby="h-einbinden">
		<h2 id="h-einbinden">Einbinden</h2>
		<pre class="code"><code
				>&lt;svg class="logo" role="img" aria-label="ZEIT ONLINE"&gt;&lt;use href="#svg-logo-zeit"&gt;&lt;/use&gt;&lt;/svg&gt;</code
			></pre>
		<p>
			Partnerlogos kommen nur ins Sprite, wenn man sie nennt, etwa <code
				>zds icon --sprite bookmark,logo-academics</code
			>.
		</p>
	</section>
</main>

<style>
	.logo-grid {
		display: grid;
		gap: 1rem;
		grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
	}
	.logo-card {
		margin: 0;
	}
	/* Logos auf hellem Grund wie auf zeit.de; das ZEIT-Logo ist schwarz und verschwände im Dunkelmodus. */
	.logo-card__stage {
		align-items: center;
		background: var(--site-stage-light);
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius-inner);
		color: var(--site-stage-light-text);
		display: flex;
		height: 120px;
		justify-content: center;
		padding: 1.5rem;
	}
	.logo-card__stage svg {
		display: block;
		max-height: 100%;
		max-width: 100%;
		width: 160px;
	}
	.logo-card figcaption {
		font-size: var(--site-type-s);
		margin-top: 0.5rem;
	}
	.logo-card figcaption .meta {
		display: block;
	}
</style>
