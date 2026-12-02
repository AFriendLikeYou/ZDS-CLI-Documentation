<!--
  Beispielkasten der Komponenten-Redaktion: ein Kasten mit den Reitern Vorschau, Befehl und HTML.
  preview und markup stammen vom Server aus dem Paket (lib/server/doc-blocks.js).
-->
<script>
	import Code from './Code.svelte';
	import CopyButton from './CopyButton.svelte';

	/** @type {{ preview: string, command: string, markup: string, note?: string, values?: unknown, action?: string }} */
	let { preview, command, markup, note = '', ...rest } = $props();
	void rest; // values und action braucht nur die Bühne im Seitenkopf
	const TABS = /** @type {const} */ (['Vorschau', 'Befehl', 'HTML']);
	let tab = $state(0);
	const uid = $props.id();

	/** @param {KeyboardEvent} e */
	function keys(e) {
		const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
		if (!step) return;
		tab = (tab + step + TABS.length) % TABS.length;
		/** @type {HTMLElement | null} */ (document.getElementById(`${uid}-t${tab}`))?.focus();
	}
</script>

<div class="example">
	<div class="example__bar">
		<div class="example__tabs" role="tablist" aria-label="Ansicht des Beispiels">
			{#each TABS as name, i (name)}
				<button
					type="button"
					role="tab"
					id="{uid}-t{i}"
					aria-selected={tab === i}
					aria-controls="{uid}-p"
					tabindex={tab === i ? 0 : -1}
					onclick={() => (tab = i)}
					onkeydown={keys}>{name}</button
				>
			{/each}
		</div>
		{#if tab > 0}
			<CopyButton class="example__copy" text={tab === 1 ? command : markup} />
		{/if}
	</div>
	<div class="example__panel" id="{uid}-p" role="tabpanel" aria-labelledby="{uid}-t{tab}">
		{#if tab === 0}
			<div class="example__stage">{@html preview}</div>
		{:else if tab === 1}
			<Code lang="sh" code={command} />
			{#if note}<p class="example__note">{note}</p>{/if}
		{:else}
			<Code lang="html" code={markup} />
		{/if}
	</div>
</div>
