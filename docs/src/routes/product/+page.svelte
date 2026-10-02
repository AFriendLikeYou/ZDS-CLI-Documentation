<script>
	import { instantiate } from '@zeitonline/zds/instantiate';
	import { resolve } from '$app/paths';
	import { byCategory, COMPONENTS, DOCS, TEMPLATES, missingStates } from '$lib/data.js';

	let query = $state('');
	const groups = Object.entries(byCategory());
	const q = $derived(query.trim().toLowerCase());
	/** @param {(typeof COMPONENTS)[number]} c */
	const matches = (c) => !q || `${c.slug} ${c.name} ${c.category} ${c.summary}`.toLowerCase().includes(q);
	const visible = $derived(groups.map(([cat, list]) => [cat, list.filter(matches)]).filter(([, list]) => list.length));
</script>

<svelte:head><title>Design-System · ZDS CLI-Version</title></svelte:head>

<main class="site-main site-main--wide" id="inhalt">
	<div class="crumb">Design-System · @zeitonline/zds</div>
	<h1>Design-System</h1>
	<p class="lead">
		{COMPONENTS.length} Komponenten, jede aus einer einzigen Definition erzeugt: diese Seiten, die CLI, der MCP-Server
		und die Figma-Verknüpfung.
	</p>
	<label class="meta" for="suche">Komponenten durchsuchen</label>
	<input id="suche" class="search" type="search" placeholder="z. B. Aufklapper, Primary, Abo …" bind:value={query} />

	{#if !q}
		<section class="section" aria-labelledby="h-docs">
			<h2 id="h-docs">Leitfäden</h2>
			<div class="cards">
				{#each DOCS as d (d.slug)}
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
				{#each list as c (c.slug)}
					{@const missing = missingStates(c)}
					<article class="card">
						<div class="card__stage stage zds-stage--light" class:stage--fill={c.preview === 'fill'} inert aria-hidden="true">
							{@html instantiate(c)}
						</div>
						<div class="card__body">
							<a class="card__title" href={resolve('/components/[slug]', { slug: c.slug })}>{c.name}</a>
							<p class="card__summary">{c.summary}</p>
							{#if missing.length}
								<span class="badge badge--warn card__badge">{missing.length} Zustände fehlen im CSS</span>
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
		<p>Seitenbausteine aus mehreren Komponenten — für Menschen als Vorlage, für Agenten als Startpunkt.</p>
		<div class="cards">
			{#each TEMPLATES as t (t.name)}
				<article class="card">
					<div class="card__stage card__stage--template stage zds-stage--light stage--fill" inert aria-hidden="true">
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

	<section class="section" id="agenten" aria-labelledby="h-agenten">
		<h2 id="h-agenten">Für Agenten</h2>
		<p>Dieselben Inhalte maschinenlesbar und versionsgenau zur installierten Fassung — lokal, ohne Login.</p>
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
			<a href={resolve('/llms.txt')}>llms.txt</a> · <a href={resolve('/manifest.json')}>manifest.json</a>
		</p>
	</section>
</main>

<style>
	.card {
		position: relative;
		display: flex;
		flex-direction: column;
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius);
		overflow: hidden;
		transition:
			border-color 160ms var(--site-ease),
			transform 160ms var(--site-ease);
	}
	@media (hover: hover) and (pointer: fine) {
		.card:has(.card__title[href]):hover {
			border-color: color-mix(in srgb, var(--site-text) 30%, transparent);
			transform: translateY(-2px);
		}
	}
	.card:has(.card__title:active) {
		transform: scale(0.99);
	}
	.card__stage {
		height: 150px;
		min-height: 0;
		padding: 16px;
		overflow: hidden;
		pointer-events: none;
	}
	.card__stage--template {
		height: 220px;
		align-items: flex-start;
	}
	.template-scale {
		width: 161%;
		transform: scale(0.62);
		transform-origin: top left;
	}
	.card__body {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 14px 16px 16px;
		border-top: 1px solid var(--site-border);
	}
	.card__title {
		color: var(--site-text);
		font-weight: 700;
	}
	.card__title[href]::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	.card__title:hover {
		text-decoration: none;
	}
	.card__summary {
		margin: 0;
		font-size: 14px;
		color: var(--site-muted);
	}
	.card__badge {
		align-self: flex-start;
		margin-top: 6px;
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
