<!--
  „So nutzt du …“ im Seitenkopf: je Zeile ein Zweck, der Befehl oder Link dazu und ein Satz,
  was passiert. Befehle lassen sich kopieren, Dateien und Links öffnen.
-->
<script>
	import CopyButton from './CopyButton.svelte';

	/**
	 * @type {{
	 *   title?: string,
	 *   rows: { label: string, command?: string, href?: string, text: string, note: string, missing?: boolean }[]
	 * }}
	 * command: wird kopiert; href: wird geöffnet; text: was in der Zeile steht;
	 * missing: es gibt nichts zu öffnen (z. B. keine Figma-Komponente), Zeile gedämpft.
	 */
	let { title = 'So nutzt du es', rows } = $props();
</script>

<section class="usage" aria-label={title}>
	<p class="usage__title">{title}</p>
	{#each rows as row (row.label)}
		<div class="usage__row">
			<span class="usage__label">{row.label}</span>
			<span class="usage__value">
				{#if row.command}
					<CopyButton text={row.command} class="action action--mono">{row.text}</CopyButton>
				{:else if row.href}
					<a class="action action--mono" href={row.href}>{row.text}</a>
				{:else if row.missing}
					<span class="usage__missing">{row.text}</span>
				{:else}
					<code class="action action--mono">{row.text}</code>
				{/if}
			</span>
			<span class="usage__note">{row.note}</span>
		</div>
	{/each}
</section>

<style>
	.usage {
		display: grid;
		grid-template-columns: max-content max-content minmax(0, 1fr);
		margin: 20px 0 0;
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius);
		overflow: hidden;
	}
	/* Nichts zu öffnen: gestrichelter Rahmen statt Knopf, damit die Lücke sichtbar bleibt */
	.usage__missing {
		display: inline-flex;
		align-items: center;
		height: 30px;
		padding: 0 10px;
		border: 1px dashed var(--site-border);
		border-radius: var(--site-radius-small);
		font-size: 13px;
		color: var(--site-muted);
	}
	.usage__title {
		grid-column: 1 / -1;
		margin: 0;
		padding: 10px 16px;
		border-bottom: 1px solid var(--site-border);
		background: var(--site-surface);
		font-size: 13px;
		font-weight: 600;
	}
	/* Zeile spannt das Raster, damit die Spalten über alle Zeilen fluchten */
	.usage__row {
		display: grid;
		grid-column: 1 / -1;
		grid-template-columns: subgrid;
		align-items: center;
		gap: 16px;
		padding: 10px 16px;
	}
	.usage__row + .usage__row {
		border-top: 1px solid var(--site-border);
	}
	.usage__label {
		font-size: 14px;
		font-weight: 600;
	}
	.usage__value :global(.action) {
		height: 32px;
		padding: 0 10px;
		text-decoration: none;
	}
	.usage__value code.action {
		overflow-wrap: normal;
	}
	.usage__note {
		font-size: 14px;
		color: var(--site-muted);
	}
	@media (max-width: 700px) {
		.usage {
			grid-template-columns: minmax(0, 1fr);
		}
		.usage__row {
			grid-template-columns: minmax(0, 1fr);
			gap: 6px;
		}
	}
</style>
