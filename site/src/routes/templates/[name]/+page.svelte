<!--
  Eine Vorlage: Zweck, Vorschau in den drei Stufen von zeit.de, Bausteine und das Markup, das
  `zds template` ausgibt. Die Vorschau läuft in einem eigenen Fenster, damit Regeln wie „ab 768 px“
  greifen.
-->
<script>
	import PageHead from '$lib/PageHead.svelte';
	import PageBar from '$lib/PageBar.svelte';
	import Code from '$lib/Code.svelte';
	import StageFrame from '$lib/StageFrame.svelte';
	import { resolve } from '$app/paths';

	let { data } = $props();
	const t = $derived(data.template);
	const mdHref = $derived(resolve('/templates/[name].md', { name: t.name }));
	const WIDTHS = [
		{ value: 360, label: 'Handy' },
		{ value: 768, label: 'Tablet' },
		{ value: 1000, label: 'Desktop' }
	];
	let width = $state(360);
</script>

<svelte:head>
	<title>{t.title} / Vorlagen / ZEIT Design</title>
	<link rel="alternate" type="text/markdown" href={mdHref} />
</svelte:head>

<main class="site-main site-main--wide" id="inhalt">
	<PageHead
		crumbs={[
			{ label: 'Design-System', href: '/product' },
			{ label: 'Vorlagen', href: '/templates' }
		]}
		title={t.title}
		summary={t.description}
	/>
	<PageBar md={mdHref} command="npx --no-install zds template {t.name}">
		<span>{t.kind === 'page' ? 'Seite' : 'Block'} / <b>{t.category}</b></span>
		<span>Stand <b>{t.status === 'draft' ? 'Entwurf' : t.status}</b></span>
	</PageBar>

	<section class="section" aria-labelledby="h-vorschau">
		<h2 id="h-vorschau">Vorschau</h2>
		<div class="template-widths" role="group" aria-label="Breite der Vorschau">
			{#each WIDTHS as w (w.value)}
				<button
					type="button"
					class="template-widths__option"
					aria-pressed={width === w.value}
					onclick={() => (width = w.value)}>{w.label} <span>{w.value} px</span></button
				>
			{/each}
		</div>
		{#key width}
			<StageFrame
				markup={t.html}
				{width}
				theme="light"
				fill
				title="Vorschau {t.title}, {width} px breit"
			/>
		{/key}
	</section>

	<section class="section" aria-labelledby="h-bausteine">
		<h2 id="h-bausteine">Besteht aus</h2>
		<ul class="template-parts">
			{#each data.components as c (c.slug)}
				<li><a href="/components/{c.slug}">{c.name}</a></li>
			{/each}
		</ul>
		{#if data.usedIn.length}
			<p>
				Steckt in den Seiten
				{#each data.usedIn as p, i (p.name)}{i ? ', ' : ''}<a href="/templates/{p.name}"
						>{p.title}</a
					>{/each}.
			</p>
		{/if}
		<p class="meta">Suchbegriffe: {t.keywords.join(', ')}</p>
	</section>

	<section class="section" aria-labelledby="h-markup">
		<h2 id="h-markup">Markup</h2>
		<p>
			Aufbau und Abstände übernehmen, nur die Inhalte tauschen. Platzhalter in eckigen Klammern
			ersetzen; <code>zds check</code> meldet die, die noch stehen.
		</p>
		<Code code={t.html} lang="html" />
	</section>
</main>

<style>
	.template-widths {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: 12px;
	}
	.template-widths__option {
		padding: 8px 12px;
		border: 1px solid var(--site-border);
		border-radius: 999px;
		background: var(--site-bg);
		color: var(--site-text);
		font: inherit;
		cursor: pointer;
	}
	.template-widths__option span {
		color: var(--site-muted);
	}
	.template-widths__option[aria-pressed='true'] {
		background: color-mix(in srgb, var(--site-text) 7%, transparent);
		font-weight: 600;
	}
	.template-parts {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 0 0 12px;
		padding: 0;
		list-style: none;
	}
	.template-parts a {
		display: inline-block;
		padding: 4px 12px;
		border: 1px solid var(--site-border);
		border-radius: 999px;
	}
</style>
