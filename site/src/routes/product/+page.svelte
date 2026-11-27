<script>
	import Code from '$lib/Code.svelte';
	import { resolve } from '$app/paths';
	import PageCover from '$lib/PageCover.svelte';
	import IconOverviewCard from '$lib/IconOverviewCard.svelte';
	import TokenOverviewCard from '$lib/TokenOverviewCard.svelte';
	import MotionOverviewCard from '$lib/MotionOverviewCard.svelte';

	let { data } = $props();
	let query = $state('');
	const q = $derived(query.trim().toLowerCase());
	// Komponenten als eine Liste, alphabetisch wie in der Seitenleiste; die Suche filtert sie.
	const components = $derived(
		data.components
			.filter((c) => !q || `${c.slug} ${c.name} ${c.summary}`.toLowerCase().includes(q))
			.toSorted((a, b) => a.name.localeCompare(b.name, 'de'))
	);
</script>

<svelte:head><title>Design-System / ZEIT Design</title></svelte:head>

<main class="site-main site-main--wide" id="inhalt">
	<PageCover
		tiles={data.tiles}
		meta={[
			`${data.components.length} Komponenten / ${data.docs.length} Leitfäden`,
			'@zeitonline/zds'
		]}
		crumbs={['Design-System']}
		title="Design-System"
		lead="Der Baukasten, aus dem Oberflächen entstehen. Jede Komponente kommt aus einer einzigen Definition: diese Seiten, die Werkzeuge für Entwicklung und KI-Assistenten und die Verknüpfung zu Figma."
	>
		{#snippet links()}
			<a class="cover-link" href="#grundlagen">Grundlagen <span aria-hidden="true">→</span></a>
			<a class="cover-link" href="#komponenten">Komponenten <span aria-hidden="true">→</span></a>
		{/snippet}
	</PageCover>
	<div class="overview-bar">
		<div class="overview-bar__search">
			<label class="meta" for="suche">Komponenten durchsuchen</label>
			<input
				id="suche"
				class="search"
				type="search"
				placeholder="z. B. Aufklapper, Primary, Abo …"
				bind:value={query}
			/>
		</div>
		<p class="meta overview-bar__count-line" role="status">
			{components.length} von {data.components.length} Komponenten
		</p>
	</div>

	{#if !q}
		<section class="section" id="grundlagen" aria-labelledby="h-grundlagen">
			<h2 id="h-grundlagen">Grundlagen</h2>
			<p>Die Werte, auf denen jede Komponente aufbaut: Tokens, Bewegung und Icons.</p>
			<div class="cards">
				<TokenOverviewCard href="/product/tokens" count={data.tokenCount} />
				<MotionOverviewCard href="/product/motion" tokens={data.motionTokens} />
				<IconOverviewCard href="/product/icons" count={data.iconCount} />
			</div>
		</section>
	{/if}

	<section class="section" id="komponenten" aria-labelledby="h-komponenten">
		<h2 id="h-komponenten" class="overview-group">Komponenten<span>{components.length}</span></h2>
		{#if components.length}
			<div class="cards">
				{#each components as c (c.slug)}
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
							{#if c.missingStates}
								<span class="badge badge--warn card__badge"
									>{c.missingStates}
									{c.missingStates === 1 ? 'Zustand fehlt' : 'Zustände fehlen'} im CSS</span
								>
							{/if}
						</div>
					</article>
				{/each}
			</div>
		{:else}
			<p>Keine Komponente passt zu „{query}“.</p>
		{/if}
	</section>

	<section class="section" id="templates" aria-labelledby="h-templates">
		<h2 id="h-templates">Templates</h2>
		<p>
			Seitenbausteine aus mehreren Komponenten — für Menschen als Vorlage, für Agenten als
			Startpunkt.
		</p>
		<div class="cards">
			{#each data.templates as t (t.name)}
				<article class="card">
					<div class="card__stage card__stage--template stage stage--fill" inert aria-hidden="true">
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
			<Code
				lang="sh"
				code={`npx zds search aufklapper --json
npx zds component button --detail compact
npx zds render button --set variant=primary --set label="Abo abschließen"
npx zds check src/seite.html
npx zds manifest --json

# MCP-Server
claude mcp add zds -- npx zds mcp`}
			/>
		</div>
		<p class="meta" style="margin-top: 12px">
			<a href={resolve('/llms.txt')}>llms.txt</a> /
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
	/* Vorschau wie bei Astryx: Die Komponente wird in einem schmalen Ausschnitt in echter Größe
	   gebaut und dann als Ganzes verkleinert. So passt auch Breites (Box, Modal) ganz hinein,
	   statt am Kartenrand abgeschnitten zu werden. zoom statt transform, damit sich die Größe
	   im Layout mit ändert und die Vorschau mittig bleibt. */
	.card__preview {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 400px;
		zoom: 0.6;
	}
	.card__preview--fill > :global(*) {
		flex: 1;
		min-width: 0;
	}
	/* Komponenten am Fensterrand (Toast Message, Modal) bekommen ein eigenes Mini-Fenster. */
	.card__preview--frame {
		position: relative;
		height: 240px;
		contain: layout;
		overflow: hidden;
	}
	/* Das Icon allein wäre verkleinert kaum zu sehen. */
	.card__preview :global(svg.z-icon) {
		width: 40px;
		height: 40px;
	}
	.overview-bar__count-line {
		margin: 0 0 12px;
	}
	/* Gruppenüberschrift mit Anzahl, wie im Entwurf nach Astryx */
	.overview-group {
		display: flex;
		align-items: baseline;
		gap: 10px;
	}
	.overview-group span {
		font-size: 14px;
		font-weight: 400;
		color: var(--site-muted);
		font-variant-numeric: tabular-nums;
	}
	.meta[for] {
		display: block;
		margin-bottom: 6px;
	}
</style>
