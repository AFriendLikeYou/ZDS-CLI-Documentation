<!--
  Suche über alle drei Bereiche: Lupe in der Kopfzeile oder ⌘K / Strg+K. Ein natives <dialog>
  bringt Fokusfalle und Escape mit; Pfeiltasten wählen, Enter öffnet. Treffer sind echte Links
  (neuer Tab mit ⌘/Strg), das Feld folgt dem Combobox-Muster, damit Screenreader die Auswahl ansagen.
-->
<script>
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { searchIndex } from '$lib/nav.js';

	/** @type {{ nav: import('$lib/nav.js').SiteNav }} */
	let { nav } = $props();

	const index = $derived(searchIndex(nav));
	let query = $state('');
	let selected = $state(0);
	/** @type {HTMLDialogElement | undefined} */
	let dialog = $state();
	/** @type {HTMLInputElement | undefined} */
	let input = $state();
	// Kürzel so, wie die Tastatur es beschriftet: ⌘ auf dem Mac, Strg sonst
	let mod = $state('Strg');
	onMount(() => {
		if (/Mac|iPhone|iPad/.test(navigator.platform)) mod = '⌘';
	});

	const hits = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return index
			.filter((e) => !q || e.label.toLowerCase().includes(q) || e.area.toLowerCase().includes(q))
			.slice(0, 40);
	});

	function open() {
		query = '';
		selected = 0;
		dialog?.showModal();
		input?.focus();
	}
	/** @param {number} i @param {boolean} [newTab] */
	function choose(i, newTab = false) {
		const hit = hits[i];
		if (!hit) return;
		if (newTab) {
			window.open(hit.href, '_blank', 'noopener');
			return;
		}
		dialog?.close();
		goto(hit.href);
	}
	/** @param {KeyboardEvent} e */
	function onKey(e) {
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			selected = Math.min(selected + 1, hits.length - 1);
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			selected = Math.max(selected - 1, 0);
		} else if (e.key === 'Enter') {
			e.preventDefault();
			choose(selected, e.metaKey || e.ctrlKey);
		}
	}
	/** Ausgewählten Treffer sichtbar halten. @param {HTMLElement} el */
	function keepVisible(el) {
		$effect(() => {
			if (el.dataset.index === String(selected)) el.scrollIntoView({ block: 'nearest' });
		});
	}
</script>

<svelte:window
	onkeydown={(e) => {
		if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			if (dialog?.open) dialog.close();
			else open();
		}
	}}
/>

<button
	type="button"
	class="site-search-button"
	aria-label="Suchen"
	aria-keyshortcuts="Meta+K Control+K"
	title="Suchen ({mod} K)"
	onclick={open}
>
	<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"
		><circle
			cx="10.5"
			cy="10.5"
			r="6.25"
			fill="none"
			stroke="currentColor"
			stroke-width="1.75"
		/><path
			d="M15.25 15.25 20 20"
			stroke="currentColor"
			stroke-width="1.75"
			stroke-linecap="round"
		/></svg
	>
</button>

<dialog
	class="site-search"
	aria-label="Suchen"
	bind:this={dialog}
	onclick={(e) => e.target === dialog && dialog?.close()}
>
	<div class="site-search__box">
		<input
			bind:this={input}
			bind:value={query}
			oninput={() => (selected = 0)}
			onkeydown={onKey}
			type="search"
			role="combobox"
			placeholder="Seite suchen…"
			aria-label="Seite suchen"
			aria-expanded="true"
			aria-autocomplete="list"
			aria-controls="site-search-list"
			aria-activedescendant={hits.length ? `site-search-${selected}` : undefined}
			autocomplete="off"
			spellcheck="false"
		/>
		<div class="site-search__list" id="site-search-list" role="listbox" aria-label="Treffer">
			{#each hits as hit, i (hit.href + hit.label)}
				<!-- Echte Links: Klick mit ⌘/Strg oder Mittelklick öffnet einen neuen Tab -->
				<a
					href={hit.href}
					role="option"
					id="site-search-{i}"
					tabindex="-1"
					aria-selected={i === selected}
					data-index={i}
					{@attach keepVisible}
					onclick={(e) => {
						if (!(e.metaKey || e.ctrlKey || e.shiftKey)) dialog?.close();
					}}>{hit.label}<span>{hit.area}</span></a
				>
			{:else}
				<p class="site-search__empty">Nichts gefunden</p>
			{/each}
		</div>
		<p class="sr-only" aria-live="polite">{hits.length} Treffer</p>
		<p class="site-search__hint">Pfeiltasten wählen / Enter öffnet / {mod}+Enter im neuen Tab</p>
	</div>
</dialog>

<style>
	.site-search-button {
		touch-action: manipulation;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 36px;
		height: 36px;
		margin-left: auto;
		border: 0;
		border-radius: var(--site-radius);
		background: transparent;
		color: var(--site-muted);
		transition:
			background-color 150ms ease-out,
			transform 150ms ease-out;
	}
	.site-search-button:active {
		transform: scale(0.96);
	}
	@media (hover: hover) {
		.site-search-button:hover {
			background: color-mix(in srgb, var(--site-text) 6%, transparent);
			color: var(--site-text);
		}
	}
	.site-search {
		width: min(560px, calc(100vw - 32px));
		margin-top: 14vh;
		padding: 0;
		border: 0;
		background: none;
		overflow: visible;
	}
	.site-search::backdrop {
		background: rgb(0 0 0 / 0.18);
	}
	.site-search__box {
		overflow: hidden;
		border-radius: var(--site-radius-large);
		background: var(--site-popover);
		box-shadow: var(--site-pop);
	}
	@media (prefers-reduced-motion: no-preference) {
		.site-search[open] .site-search__box {
			animation: site-search-in 180ms var(--site-ease-panel);
		}
	}
	@keyframes site-search-in {
		from {
			opacity: 0;
			transform: scale(0.96);
		}
	}
	input {
		width: 100%;
		padding: 16px 16px;
		border: 0;
		border-bottom: 1px solid var(--site-border);
		outline: 0;
		background: none;
		color: var(--site-text);
		transition: box-shadow 150ms ease-out;
		font: inherit;
		font-size: var(--site-type-m);
	}
	/* Fokus im Feld: eine Linie in Fokusfarbe unter dem Feld statt eines Rings um den ganzen Kasten */
	input:focus-visible {
		box-shadow: inset 0 -2px 0 var(--site-focus);
	}
	.site-search__list {
		max-height: 340px;
		margin: 0;
		padding: 8px;
		overflow-y: auto;
		overscroll-behavior: contain;
		list-style: none;
	}
	a {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding: 8px 12px;
		border-radius: var(--site-radius-inner);
		color: var(--site-text);
		font-size: var(--site-type-m);
		text-decoration: none;
	}
	a span {
		color: var(--site-muted);
		font-size: var(--site-type-s);
	}
	@media (hover: hover) {
		a:hover {
			background: var(--site-popover-hover);
			text-decoration: none;
		}
	}
	a[aria-selected='true'] {
		background: var(--site-popover-hover);
	}
	.site-search__empty {
		margin: 0;
		padding: 8px 12px;
		color: var(--site-muted);
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	/* Auf Touch-Geräten gibt es keine Pfeiltasten */
	@media (hover: none) {
		.site-search__hint {
			display: none;
		}
	}
	.site-search__hint {
		margin: 0;
		padding: 8px 16px 12px;
		color: var(--site-muted);
		font-size: var(--site-type-s);
	}
</style>
