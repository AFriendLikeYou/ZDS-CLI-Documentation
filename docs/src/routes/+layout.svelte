<script>
	import '@zeitonline/zds/dist/tokens.css';
	import '@zeitonline/zds/dist/zds.css';
	import '@zeitonline/zds/dist/zds-forced-states.css';
	import '@zeitonline/zds/dist/stage-themes.css';
	import '../app.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { byCategory, DOCS, VERSION } from '$lib/data.js';

	let { data, children } = $props();
	const inBrand = $derived(page.url.pathname.startsWith('/brand'));
	const isHome = $derived(page.url.pathname === '/');
	const groups = byCategory();

	// Verhalten der Komponenten (z. B. Accordion) — derselbe Einstieg, den jedes
	// Projekt importiert. Nur im Browser: Die Dateien hängen Listener ans Dokument.
	onMount(() => {
		import('@zeitonline/zds/dist/behaviors.js');
	});

	function toggleTheme() {
		const root = document.documentElement;
		const isDark =
			root.classList.contains('color-scheme-dark') ||
			(!root.classList.contains('color-scheme-light') && matchMedia('(prefers-color-scheme: dark)').matches);
		root.classList.toggle('color-scheme-dark', !isDark);
		root.classList.toggle('color-scheme-light', isDark);
		try {
			localStorage.setItem('zds-theme', isDark ? 'light' : 'dark');
		} catch {
			// Ohne Speicher gilt die Wahl nur bis zum Neuladen.
		}
	}
</script>

<header class="site-header">
	<a class="site-logo" href={resolve('/')}><b>ZEIT</b> Designsystem <span>v{VERSION}</span></a>
	<span class="variant-badge variant-badge--cli" title="Variante C: Paket mit CLI, MCP und zds check">CLI-Version</span>
	<nav class="site-nav" aria-label="Bereiche">
		<a href="/brand" aria-current={inBrand ? 'page' : undefined}>Brandhub</a>
		<a href="/product" aria-current={!inBrand && !isHome ? 'page' : undefined}>Design-System</a>
	</nav>
	<a class="site-admin" href="/admin/index.html">Redaktion</a>
	<button type="button" class="theme-toggle" aria-label="Hell oder Dunkel umschalten" onclick={toggleTheme}>
		<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
	</button>
</header>

<div class="site-shell" class:site-shell--home={isHome}>
	{#if isHome}
		<!-- Startseite: zwei Welten, keine Seitenleiste. -->
	{:else if inBrand}
		<!-- Brandhub: eigener Teil der Website, eigene Navigation. -->
		<nav class="site-side" aria-label="Brandhub">
			<h3>Marke</h3>
			<a href="/brand" aria-current={page.url.pathname === '/brand' ? 'page' : undefined}>Übersicht</a>
			{#each data.brandNav as p (p.slug)}
				<a href="/brand/{p.slug}" aria-current={page.url.pathname === `/brand/${p.slug}` ? 'page' : undefined}>{p.title}</a>
			{/each}
		</nav>
	{:else}
	<nav class="site-side" aria-label="Komponenten">
		<h3>Leitfäden</h3>
		{#each DOCS as d (d.slug)}
			{@const href = resolve('/docs/[slug]', { slug: d.slug })}
			<a {href} aria-current={page.url.pathname === href ? 'page' : undefined}>{d.title}</a>
		{/each}
		{#each Object.entries(groups) as [category, list] (category)}
			<h3>{category}</h3>
			{#each list as c (c.slug)}
				{@const href = resolve('/components/[slug]', { slug: c.slug })}
				<a {href} aria-current={page.url.pathname === href ? 'page' : undefined}>{c.name}</a>
			{/each}
		{/each}
	</nav>
	{/if}
	{@render children()}
</div>
