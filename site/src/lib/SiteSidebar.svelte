<!--
  Seitenleiste: je Bereich eine eigene Liste. Breit steht sie links neben dem Inhalt,
  schmal legt sie sich bei `open` über den ganzen Bildschirm (Stil in app.css).
-->
<script>
	import { page } from '$app/state';
	import { FOUNDATIONS } from '$lib/nav.js';

	/**
	 * @type {{
	 *   area: 'brand' | 'a11y' | 'product',
	 *   open: boolean,
	 *   nav: import('$lib/nav.js').SiteNav
	 * }}
	 */
	let { area, open, nav } = $props();

	/** @param {string} href */
	const current = (href) => (page.url.pathname === href ? 'page' : undefined);
	/** Ohne Sprungmarke gilt der erste Abschnitt der Token-Seite als aktiv. @param {string} path @param {string} hash */
	const currentFoundation = (path, hash) =>
		page.url.pathname === path &&
		(!hash || page.url.hash === `#${hash}` || (!page.url.hash && hash === 'farben'))
			? 'page'
			: undefined;
</script>

<nav
	id="seitenmenue"
	class="site-side"
	class:is-open={open}
	aria-label={area === 'brand' ? 'Brandhub' : area === 'a11y' ? 'Accessibility' : 'Design-System'}
>
	{#if area === 'brand'}
		<h3>Marke</h3>
		<a href="/brand" aria-current={current('/brand')}>Übersicht</a>
		{#each nav.brand as p (p.slug)}
			<a href="/brand/{p.slug}" aria-current={current(`/brand/${p.slug}`)}>{p.title}</a>
		{/each}
	{:else if area === 'a11y'}
		<h3>Accessibility</h3>
		<a href="/accessibility" aria-current={current('/accessibility')}>Übersicht</a>
		{#each nav.a11y as d (d.slug)}
			<a href="/docs/{d.slug}" aria-current={current(`/docs/${d.slug}`)}>{d.title}</a>
		{/each}
	{:else}
		<a href="/product" aria-current={current('/product')}>Übersicht</a>
		{#each nav.docGroups as g (g.title)}
			<h3>{g.title}</h3>
			{#each g.items as d (d.slug)}
				<a href="/docs/{d.slug}" aria-current={current(`/docs/${d.slug}`)}>{d.title}</a>
			{/each}
		{/each}
		<h3>Grundlagen</h3>
		{#each FOUNDATIONS as [path, hash, label] (label)}
			<a href={hash ? `${path}#${hash}` : path} aria-current={currentFoundation(path, hash)}
				>{label}</a
			>
		{/each}
		{#each nav.componentGroups.filter((g) => g.title === 'Layout') as g (g.title)}
			<h3>Layout</h3>
			{#each g.items as c (c.slug)}
				<a href="/components/{c.slug}" aria-current={current(`/components/${c.slug}`)}>{c.name}</a>
			{/each}
		{/each}
		<h3>Komponenten</h3>
		{#each nav.componentGroups.filter((g) => g.title !== 'Layout') as g (g.title)}
			<h4>{g.title}</h4>
			{#each g.items as c (c.slug)}
				<a href="/components/{c.slug}" aria-current={current(`/components/${c.slug}`)}>{c.name}</a>
			{/each}
		{/each}
		<h3>Vorlagen</h3>
		<a href="/templates" aria-current={current('/templates')}>Übersicht</a>
		<h4>Seiten</h4>
		{#each nav.templates.pages as t (t.name)}
			<a href="/templates/{t.name}" aria-current={current(`/templates/${t.name}`)}>{t.title}</a>
		{/each}
		<h4>Blocks</h4>
		{#each nav.templates.blocks as t (t.name)}
			<a href="/templates/{t.name}" aria-current={current(`/templates/${t.name}`)}>{t.title}</a>
		{/each}
	{/if}
</nav>
