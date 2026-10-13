<script>
	import { instantiate } from '@zeitonline/zds/instantiate';
	import { resolve } from '$app/paths';
	import IconOverviewCard from '$lib/IconOverviewCard.svelte';
	import TokenOverviewCard from '$lib/TokenOverviewCard.svelte';
	import MotionOverviewCard from '$lib/MotionOverviewCard.svelte';

	let { data } = $props();
	let query = $state('');
	const groups = $derived(
		Object.entries(
			data.components.reduce(
				(/** @type {Record<string, typeof data.components>} */ acc, c) => {
					(acc[c.category] ??= []).push(c);
					return acc;
				},
				{ Grundlagen: [] }
			)
		)
	);
	const q = $derived(query.trim().toLowerCase());
	/** @param {(typeof data.components)[number]} c */
	const matches = (c) =>
		!q || `${c.slug} ${c.name} ${c.category} ${c.summary}`.toLowerCase().includes(q);
	const visible = $derived(
		groups.map(([cat, list]) => [cat, list.filter(matches)]).filter(([, list]) => list.length)
	);
</script>

<svelte:head><title>Design-System · ZDS CLI-Version</title></svelte:head>

<main class="site-main site-main--wide" id="inhalt">
	<div class="crumb">Design-System · @zeitonline/zds</div>
	<h1>Design-System</h1>
	<p class="lead">
		{data.components.length} Komponenten, jede aus einer einzigen Definition erzeugt: diese Seiten, die
		CLI, der MCP-Server und die Figma-Verknüpfung.
	</p>
	<label class="meta" for="suche">Komponenten durchsuchen</label>
	<input
		id="suche"
		class="search"
		type="search"
		placeholder="z. B. Aufklapper, Primary, Abo …"
		bind:value={query}
	/>

	{#if !q}
		<section class="section" aria-labelledby="h-docs">
			<h2 id="h-docs">Leitfäden</h2>
			<div class="cards">
				{#each data.docs as d (d.slug)}
					<a class="doc-card" href={resolve('/docs/[slug]', { slug: d.slug })}>
						<span class="meta">{d.category}{d.updated ? ` · ${d.updated}` : ''}</span>
						<strong>{d.title}</strong>
						<span>{d.summary}</span>
					</a>
				{/each}
			</div>
		</section>
	{/if}

	{#each visible as [category, list] (category)}
		<section class="section" aria-labelledby="cat-{category}">
			<h2 id="cat-{category}">{category}</h2>
			<div class="cards">
				{#if category === 'Grundlagen'}<TokenOverviewCard
						href="/product/tokens"
						count={data.tokenCount}
					/><MotionOverviewCard
						href="/product/motion"
						tokens={data.motionTokens}
					/><IconOverviewCard href="/product/icons" count={data.iconCount} />{/if}
				{#each list as c (c.slug)}
					<article class="card">
						<div
							class="card__stage stage zds-stage--light"
							class:stage--fill={c.preview === 'fill'}
							class:stage--frame={c.preview === 'frame'}
							inert
							aria-hidden="true"
						>
							{@html instantiate(c)}
						</div>
						<div class="card__body">
							<a class="card__title" href={resolve('/components/[slug]', { slug: c.slug })}
								>{c.name}</a
							>
							<p class="card__summary">{c.summary}</p>
							{#if c.missingStates}
								<span class="badge badge--warn card__badge"
									>{c.missingStates} Zustände fehlen im CSS</span
								>
							{/if}
						</div>
					</article>
				{/each}
			</div>
		</section>
	{:else}
		<p class="section">Keine Komponente passt zu „{query}“.</p>
	{/each}

	<section class="section" id="templates" aria-labelledby="h-templates">
		<h2 id="h-templates">Templates</h2>
		<p>
			Seitenbausteine aus mehreren Komponenten — für Menschen als Vorlage, für Agenten als
			Startpunkt.
		</p>
		<div class="cards">
			{#each data.templates as t (t.name)}
				<article class="card">
					<div
						class="card__stage card__stage--template stage zds-stage--light stage--fill"
						inert
						aria-hidden="true"
					>
						<div class="template-scale">{@html t.html}</div>
					</div>
					<div class="card__body">
						<span class="card__title card__title--static">{t.title}</span>
						<p class="card__summary">{t.description}</p>
						<code class="meta">npx zds template {t.name}</code>
					</div>
				</article>
			{/each}
		</div>
	</section>

	{#if !q && data.live?.blocks.length}
		<section class="section" id="zeitde" aria-labelledby="h-live">
			<h2 id="h-live">Auf zeit.de im Einsatz</h2>
			<p>
				Alle z-*-Bausteine im Live-CSS von zeit.de, Stand {data.live.pulledAt}.
				{data.live.blocks.length - data.live.missing.length} von {data.live.blocks.length} sind hier beschrieben.
			</p>
			<div class="table-scroll">
				<table class="table">
					<thead>
						<tr>
							<th scope="col">Baustein</th>
							<th scope="col">Hier</th>
							<th scope="col">Regeln</th>
							<th scope="col">Stylesheets</th>
						</tr>
					</thead>
					<tbody>
						{#each data.live.blocks as b (b.block)}
							{@const owner = data.components.find((c) => c.slug === b.component)}
							<tr>
								<td><code>.{b.block}</code></td>
								<td>
									{#if owner}<a href={resolve('/components/[slug]', { slug: owner.slug })}
											>{owner.name}</a
										>{:else}<span class="meta">noch nicht beschrieben</span>{/if}
								</td>
								<td>{b.selectors}</td>
								<td>{b.stylesheets}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>
	{/if}

	<section class="section" id="agenten" aria-labelledby="h-agenten">
		<h2 id="h-agenten">Für Agenten</h2>
		<p>
			Dieselben Inhalte maschinenlesbar und versionsgenau zur installierten Fassung — lokal, ohne
			Login.
		</p>
		<div class="panel codeblock">
			<pre><code
					>npx zds search aufklapper --json
npx zds component button --detail compact
npx zds render button --set variant=primary --set label="Abo abschließen"
npx zds check src/seite.html
npx zds manifest --json

# MCP-Server
claude mcp add zds -- npx zds mcp</code
				></pre>
		</div>
		<p class="meta" style="margin-top: 12px">
			<a href={resolve('/llms.txt')}>llms.txt</a> ·
			<a href={resolve('/manifest.json')}>manifest.json</a>
		</p>
	</section>
</main>

<style>
	/* Karten, Suche und Seitenkarten kommen aus app.css; hier nur, was es nur hier gibt. */
	.card__stage--template {
		height: 220px;
		align-items: flex-start;
	}
	.template-scale {
		width: 161%;
		transform: scale(0.62);
		transform-origin: top left;
	}
	.doc-card {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 18px;
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius);
		color: var(--site-text);
		transition: background-color 160ms var(--site-ease);
	}
	.doc-card:hover {
		text-decoration: none;
		background: var(--site-surface);
	}
	.doc-card > span:last-child {
		font-size: 14px;
		color: var(--site-muted);
	}
	.meta[for] {
		display: block;
		margin-bottom: 6px;
	}
</style>
