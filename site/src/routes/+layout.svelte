<script>
	import SiteLogo from '$lib/SiteLogo.svelte';
	import SiteSearch from '$lib/SiteSearch.svelte';
	import SiteSidebar from '$lib/SiteSidebar.svelte';
	import ThemeToggle from '$lib/ThemeToggle.svelte';
	import '@zeitonline/zds/dist/tokens.css';
	import '@zeitonline/zds/dist/zds.css';
	import '@zeitonline/zds/dist/zds-forced-states.css';
	import '@zeitonline/zds/dist/stage-themes.css';
	import '../app.css';
	import { onMount } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';

	// Navigation kommt aus den Serverdaten (+layout.server.js) — der Browser lädt
	// nicht das ganze Manifest, nur die Namen für die Menüs.
	let { data, children } = $props();
	const path = $derived(page.url.pathname);
	const isHome = $derived(path === '/');
	const inBrand = $derived(path.startsWith('/brand'));
	// Accessibility ist ein eigener Bereich: die Übersicht und alle Leitfäden dieser Kategorie.
	const inA11y = $derived(
		path.startsWith('/accessibility') || data.nav.a11y.some((d) => path === `/docs/${d.slug}`)
	);
	const area = $derived(inBrand ? 'brand' : inA11y ? 'a11y' : 'product');

	// Seitenleiste auf schmalen Bildschirmen: aufklappbar, nach jedem Seitenwechsel zu.
	let menuRequested = $state(false);
	afterNavigate(() => (menuRequested = false));
	// Schmal legt sich das Menü über den ganzen Bildschirm; breit klappt die Leiste ein und aus.
	const narrowQuery = new MediaQuery('(max-width: 800px)');
	const narrow = $derived(narrowQuery.current);
	// Das Vollbild-Menü gibt es nur schmal: wird das Fenster breit, ist es von selbst zu.
	const sideOpen = $derived(menuRequested && narrow);
	// Offenes Menü: Seite dahinter scrollt nicht mit (Esc schließt, siehe svelte:window).
	$effect(() => {
		document.documentElement.classList.toggle('menu-open', sideOpen);
		return () => document.documentElement.classList.remove('menu-open');
	});
	/** Höhe der Kopfzeile als Variable, damit das Menü genau darunter beginnt. @param {HTMLElement} header */
	function headerHeight(header) {
		const set = () =>
			document.documentElement.style.setProperty('--site-header-h', `${header.offsetHeight}px`);
		const ro = new ResizeObserver(set);
		ro.observe(header);
		return () => ro.disconnect();
	}

	// Auf breiten Bildschirmen lässt sich die Seitenleiste einklappen; die Wahl bleibt gespeichert.
	let sideCollapsed = $state(false);
	function toggleSide() {
		sideCollapsed = !sideCollapsed;
		try {
			localStorage.setItem('zds-side', sideCollapsed ? 'zu' : 'auf');
		} catch {
			// Ohne Speicher gilt die Wahl nur bis zum Neuladen.
		}
	}

	// Verhalten der Komponenten (z. B. Accordion) — derselbe Einstieg, den jedes
	// Projekt importiert. Nur im Browser: Die Dateien hängen Listener ans Dokument.
	// Dazu das Icon-Sprite einmal pro Besuch einhängen, wie zeit.de es tut — dann
	// funktionieren alle <use href="#svg-…"> in Vorschauen und Beispielen.
	onMount(() => {
		try {
			sideCollapsed = localStorage.getItem('zds-side') === 'zu';
		} catch {
			// Ohne Speicher bleibt die Seitenleiste offen.
		}
		import('@zeitonline/zds/dist/behaviors.js');
		// Icons und Partnerlogos als zwei Sprites, beide versteckt am Anfang von <body>.
		Promise.all(
			['/icons-sprite.svg', '/logos-sprite.svg'].map((url) =>
				fetch(url).then((r) => (r.ok ? r.text() : ''))
			)
		)
			.then((sprites) => {
				const svg = sprites.join('');
				if (!svg || document.getElementById('zds-icon-sprite')) return;
				const holder = document.createElement('div');
				holder.id = 'zds-icon-sprite';
				holder.hidden = true;
				holder.innerHTML = svg;
				document.body.prepend(holder);
			})
			.catch(() => {});
	});
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && sideOpen && (menuRequested = false)} />

<a class="skip-link" href="#inhalt">Zum Inhalt springen</a>
<header class="site-header" {@attach headerHeight}>
	<!-- Auf der Startseite gibt es keine Seitenleiste: Der Knopf wird dort schmal und unsichtbar,
	     das Logo rückt im selben Takt nach links, in dem die Leiste herausfährt. -->
	<button
		type="button"
		class="side-button"
		class:side-button--away={isHome}
		inert={isHome}
		aria-label={narrow
			? sideOpen
				? 'Menü schließen'
				: 'Menü öffnen'
			: sideCollapsed
				? 'Seitenleiste einblenden'
				: 'Seitenleiste ausblenden'}
		aria-expanded={narrow ? sideOpen : !sideCollapsed}
		aria-controls="seitenmenue"
		onclick={() => (narrow ? (menuRequested = !sideOpen) : toggleSide())}
	>
		<svg
			width="18"
			height="18"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="1.75"
			stroke-linejoin="round"
			stroke-linecap="round"
			aria-hidden="true"
			>{#if narrow && sideOpen}<path d="M6 6l12 12M18 6 6 18" />{:else}<rect
					x="3.5"
					y="4.5"
					width="17"
					height="15"
					rx="4"
				/><path d="M9.5 4.5v15" /><rect
					class="side-button__fill"
					x="4.4"
					y="5.4"
					width="4.2"
					height="13.2"
					rx="3"
					fill="currentColor"
					stroke="none"
				/>{/if}</svg
		>
	</button>
	<a class="site-logo" href={resolve('/')} aria-label="ZEIT Design, zur Startseite"><SiteLogo /></a>
	<nav class="site-nav" aria-label="Bereiche">
		<a href="/brand" aria-current={inBrand ? 'page' : undefined}>Brandhub</a>
		<a href="/product" aria-current={!inBrand && !inA11y && !isHome ? 'page' : undefined}
			>Design-System</a
		>
		<a href="/accessibility" aria-current={inA11y ? 'page' : undefined}>Accessibility</a>
	</nav>
	<SiteSearch nav={data.nav} />
	<a class="site-admin" href="/admin/index.html">Redaktion</a>
	<ThemeToggle />
</header>

<div
	class="site-shell"
	class:site-shell--home={isHome}
	class:site-shell--collapsed={sideCollapsed && !isHome}
>
	<SiteSidebar {area} open={sideOpen && !isHome} nav={data.nav} />
	{@render children()}
</div>
<!-- Rahmen des schwebenden Blatts: Er legt den grauen Grund mit runden Ecken über den Inhalt,
     das Fenster scrollt weiter wie gewohnt (Sprungmarken, Zurück, klebende Sprungliste). -->
<div class="site-frame" aria-hidden="true"></div>
