<!--
  Clamp — langer Text auf wenige Zeilen gekürzt, mit „Mehr“ zum Aufklappen. Der Knopf erscheint nur,
  wenn wirklich etwas abgeschnitten ist. Für Einleitungen, Beschreibungen von Eigenschaften und den
  Steckbrief: Die Texte sind für Agenten vollständig, Menschen überfliegen sie.
-->
<script>
	/**
	 * @type {{ lines?: number, block?: boolean, children: import('svelte').Snippet }}
	 * lines: sichtbare Zeilen; block: Inhalt mit Absätzen (div statt span)
	 */
	let { lines = 3, block = false, children } = $props();
	let open = $state(false);
	let cut = $state(false);

	/** Misst, ob der gekürzte Text überläuft; bei jeder Größenänderung neu. */
	const measure = (/** @type {HTMLElement} */ node) => {
		const check = () => {
			if (!open) cut = node.scrollHeight > node.clientHeight + 1;
		};
		check();
		const observer = new ResizeObserver(check);
		observer.observe(node);
		return () => observer.disconnect();
	};
</script>

<svelte:element
	this={block ? 'div' : 'span'}
	class="clamp"
	class:is-open={open}
	style:--clamp-lines={lines}
	{@attach measure}>{@render children()}</svelte:element
>{#if cut || open}<button
		type="button"
		class="clamp__toggle"
		aria-expanded={open}
		onclick={() => (open = !open)}>{open ? 'Weniger' : 'Mehr'}</button
	>{/if}

<style>
	.clamp {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: var(--clamp-lines);
		line-clamp: var(--clamp-lines);
	}
	.clamp.is-open {
		display: block;
		-webkit-line-clamp: none;
		line-clamp: none;
	}
	.clamp__toggle {
		margin-top: 4px;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		font-size: var(--site-type-m);
		color: var(--site-text);
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
</style>
