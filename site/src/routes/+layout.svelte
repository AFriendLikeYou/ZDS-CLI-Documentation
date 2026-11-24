<script>
	import SiteLogo from '$lib/SiteLogo.svelte';
	import '@zeitonline/zds/dist/tokens.css';
	import '@zeitonline/zds/dist/zds.css';
	import '@zeitonline/zds/dist/zds-forced-states.css';
	import '@zeitonline/zds/dist/stage-themes.css';
	import '../app.css';
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';

	// Navigation kommt aus den Serverdaten (+layout.server.js) — der Browser lädt
	// nicht das ganze Manifest, nur die Namen für die Menüs.
	let { data, children } = $props();
	const inBrand = $derived(page.url.pathname.startsWith('/brand'));
	const isHome = $derived(page.url.pathname === '/');
	// „Grundlagen“ steht vorn und beginnt mit der Icon-Übersicht.
	const groups = $derived(
		Object.entries(
			data.nav.components.reduce(
				(/** @type {Record<string, typeof data.nav.components>} */ acc, c) => {
					(acc[c.category] ??= []).push(c);
					return acc;
				},
				{ Grundlagen: [] }
			)
		)
	);

	// Leitfäden nach Bereich (Feld category), Reihenfolge wie im Paket.
	const docGroups = $derived(
		Object.entries(
			data.nav.docs.reduce((/** @type {Record<string, typeof data.nav.docs>} */ acc, d) => {
				(acc[d.category] ??= []).push(d);
				return acc;
			}, {})
		)
	);

	// Seitenleiste auf schmalen Bildschirmen: aufklappbar, nach jedem Seitenwechsel zu.
	let sideOpen = $state(false);
	afterNavigate(() => (sideOpen = false));

	// Verhalten der Komponenten (z. B. Accordion) — derselbe Einstieg, den jedes
	// Projekt importiert. Nur im Browser: Die Dateien hängen Listener ans Dokument.
	// Dazu das Icon-Sprite einmal pro Besuch einhängen, wie zeit.de es tut — dann
	// funktionieren alle <use href="#svg-…"> in Vorschauen und Beispielen.
	onMount(() => {
		import('@zeitonline/zds/dist/behaviors.js');
		fetch('/icons-sprite.svg')
			.then((r) => (r.ok ? r.text() : ''))
			.then((svg) => {
				if (!svg || document.getElementById('zds-icon-sprite')) return;
				const holder = document.createElement('div');
				holder.id = 'zds-icon-sprite';
				holder.hidden = true;
				holder.innerHTML = svg;
				document.body.prepend(holder);
			})
			.catch(() => {});
	});

	function toggleTheme() {
		const root = document.documentElement;
		const isDark =
			root.classList.contains('color-scheme-dark') ||
			(!root.classList.contains('color-scheme-light') &&
				matchMedia('(prefers-color-scheme: dark)').matches);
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
	<a class="site-logo" href={resolve('/')} aria-label="Startseite: Marke und Designsystem"
		><SiteLogo version={data.version} /></a
	>
	<span
		class="variant-badge variant-badge--cli"
		title="Variante C: Paket mit CLI, MCP und zds check">CLI-Version</span
	>
	<nav class="site-nav" aria-label="Bereiche">
		<a href="/brand" aria-current={inBrand ? 'page' : undefined}>Brandhub</a>
		<a href="/product" aria-current={!inBrand && !isHome ? 'page' : undefined}>Design-System</a>
	</nav>
	<a class="site-admin" href="/admin/index.html">Redaktion</a>
	<button
		type="button"
		class="theme-toggle"
		aria-label="Hell oder Dunkel umschalten"
		onclick={toggleTheme}
	>
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			aria-hidden="true"
			><circle cx="12" cy="12" r="4" /><path
				d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
			/></svg
		>
	</button>
</header>

<div class="site-shell" class:site-shell--home={isHome}>
	{#if !isHome}
		<button
			type="button"
			class="side-toggle"
			aria-expanded={sideOpen}
			aria-controls="seitenmenue"
			onclick={() => (sideOpen = !sideOpen)}
		>
			Menü
		</button>
		<nav
			id="seitenmenue"
			class="site-side"
			class:is-open={sideOpen}
			aria-label={inBrand ? 'Brandhub' : 'Design-System'}
		>
			{#if inBrand}
				<h3>Marke</h3>
				<a href="/brand" aria-current={page.url.pathname === '/brand' ? 'page' : undefined}
					>Übersicht</a
				>
				{#each data.nav.brand as p (p.slug)}
					<a
						href="/brand/{p.slug}"
						aria-current={page.url.pathname === `/brand/${p.slug}` ? 'page' : undefined}
						>{p.title}</a
					>
				{/each}
			{:else}
				{#each docGroups as [category, list] (category)}
					<h3>{category}</h3>
					{#each list as d (d.slug)}
						{@const href = resolve('/docs/[slug]', { slug: d.slug })}
						<a {href} aria-current={page.url.pathname === href ? 'page' : undefined}>{d.title}</a>
					{/each}
				{/each}
				{#each groups as [category, list] (category)}
					<h3>{category}</h3>
					{#if category === 'Grundlagen'}
						<a
							href="/product/tokens"
							aria-current={page.url.pathname === '/product/tokens' ? 'page' : undefined}>Tokens</a
						>
						<a
							href="/product/motion"
							aria-current={page.url.pathname === '/product/motion' ? 'page' : undefined}
							>Bewegung</a
						>
						<a
							href="/product/icons"
							aria-current={page.url.pathname === '/product/icons' ? 'page' : undefined}
							>Icon-Übersicht</a
						>
					{/if}
					{#each list as c (c.slug)}
						{@const href = resolve('/components/[slug]', { slug: c.slug })}
						<a {href} aria-current={page.url.pathname === href ? 'page' : undefined}>{c.name}</a>
					{/each}
				{/each}
			{/if}
		</nav>
	{/if}
	{@render children()}
</div>
