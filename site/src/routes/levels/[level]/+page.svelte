<script>
	import PageHead from '$lib/PageHead.svelte';

	let { data } = $props();
</script>

<svelte:head><title>{data.meta.name} / ZEIT Design</title></svelte:head>

<main class="site-main site-main--component" id="inhalt">
	<PageHead
		crumbs={[{ label: 'Design-System', href: '/product' }, { label: 'Komponenten' }]}
		title={data.meta.name}
	>
		{#snippet lead()}{data.meta.rule}{/snippet}
	</PageHead>

	<nav class="level-nav" aria-label="Ebenen">
		{#each data.levels as l (l.level)}
			<a href="/levels/{l.level}" aria-current={l.level === data.meta.level ? 'page' : undefined}
				>{l.name}</a
			>
		{/each}
	</nav>

	{#each data.groups as g (g.title)}
		<section class="section" aria-labelledby="h-{g.title}">
			<h2 id="h-{g.title}" class="overview-group">{g.title}<span>{g.items.length}</span></h2>
			<div class="cards">
				{#each g.items as c (c.slug)}
					<article class="card">
						<div class="card__stage stage" inert aria-hidden="true">
							<div
								class="card__preview"
								class:card__preview--fill={c.preview === 'fill'}
								class:card__preview--frame={c.preview === 'frame'}
							>
								{@html c.html}
							</div>
						</div>
						<div class="card__body">
							<a class="card__title" href="/components/{c.slug}">{c.name}</a>
							<p class="card__summary">{c.summary}</p>
							{#if c.proposal}
								<span class="badge badge--warn card__badge">Entwurf ohne Figma-Vorlage</span>
							{/if}
						</div>
					</article>
				{/each}
			</div>
		</section>
	{/each}

	{#if data.embedded.length}
		<section class="section" id="eingebettet" aria-labelledby="h-eingebettet">
			<h2 id="h-eingebettet" class="overview-group">
				Atome in anderen Komponenten<span>{data.embedded.length}</span>
			</h2>
			<p>
				In Figma eigene Komponenten, im Paket Teil größerer: Die Klassen bleiben wie auf zeit.de, je
				Komponente eigene. Regeln und Varianten stehen bei der jeweiligen Komponente.
			</p>
			<div class="table-wrap">
				<table class="embedded">
					<thead>
						<tr><th>Atom</th><th>Figma</th><th>Im Paket</th><th>zeit.de</th></tr>
					</thead>
					<tbody>
						{#each data.embedded as a (a.id)}
							<tr>
								<td><b>{a.name}</b><br /><span class="embedded__purpose">{a.purpose}</span></td>
								<td>{a.figma}</td>
								<td>
									{#each a.classes as k (k.class)}
										<a href="/components/{k.slug}">{data.names[k.slug] ?? k.slug}</a>
										<code>.{k.class}</code><br />
									{:else}
										<span class="embedded__purpose">noch nicht umgesetzt</span>
									{/each}
								</td>
								<td
									>{#each a.zeitde as z (z)}<code>.{z}</code><br />{/each}</td
								>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>
	{/if}
</main>

<style>
	.level-nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-block: 0 1.5rem;
	}
	.level-nav a {
		border: 1px solid var(--site-border);
		border-radius: 999px;
		color: inherit;
		padding: 0.25rem 0.875rem;
		text-decoration: none;
	}
	.level-nav a[aria-current='page'] {
		background: var(--site-text);
		border-color: var(--site-text);
		color: var(--site-bg);
	}
	.table-wrap {
		overflow-x: auto;
	}
	.embedded {
		border-collapse: collapse;
		font-size: var(--site-type-m);
		width: 100%;
	}
	.embedded th,
	.embedded td {
		border-bottom: 1px solid var(--site-border);
		padding: 0.5rem 0.75rem 0.5rem 0;
		text-align: left;
		vertical-align: top;
	}
	.embedded__purpose {
		color: var(--site-muted);
	}
</style>
