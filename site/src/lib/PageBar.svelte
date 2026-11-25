<!--
  Kopfzeile unter der Einleitung: links die Angaben zur Seite (Stand, Fassung, Quelle …), rechts
  „Seite kopieren“. Die Angaben kommen als Kinder, je Angabe ein Element; die Trenner setzt das CSS.
-->
<script>
	import PageActions from './PageActions.svelte';

	/**
	 * @type {{ md?: string, command?: string, children?: import('svelte').Snippet }}
	 * md: Pfad der Markdown-Fassung (ohne gibt es keinen Knopf); command: Befehl für KI-Assistenten.
	 */
	let { md = '', command = '', children } = $props();
</script>

<div class="page-bar">
	<div class="page-bar__meta">{@render children?.()}</div>
	{#if md}<PageActions {md} {command} />{/if}
</div>

<style>
	.page-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px 24px;
		margin: 24px 0 56px;
	}
	.page-bar__meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		row-gap: 8px;
		min-width: 0;
		font-size: 14px;
		color: var(--site-muted);
		font-variant-numeric: tabular-nums;
	}
	.page-bar__meta > :global(*) {
		white-space: nowrap;
	}
	.page-bar__meta > :global(* + *)::before {
		content: '/';
		margin: 0 10px;
		color: var(--site-muted);
		opacity: 0.55;
	}
	.page-bar__meta > :global(.badge + *)::before {
		margin-left: 12px;
	}
	.page-bar__meta :global(b) {
		font-weight: normal;
		color: var(--site-text);
	}
	.page-bar__meta :global(a) {
		display: inline-flex;
		align-items: center;
		gap: 3px;
		color: var(--site-text);
		text-decoration-color: color-mix(in srgb, currentColor 30%, transparent);
		text-underline-offset: 3px;
		transition: text-decoration-color 150ms var(--site-ease);
	}
	@media (hover: hover) {
		.page-bar__meta :global(a:hover) {
			text-decoration-color: currentColor;
		}
	}
	.page-bar__meta :global(code) {
		font-family: var(--site-mono);
		font-size: 13px;
	}
	/* Schmal: Angaben umbrechen ohne Schrägstriche am Zeilenanfang, Knopf darunter. */
	@media (max-width: 640px) {
		.page-bar {
			flex-direction: column;
			align-items: flex-start;
			margin-bottom: 40px;
		}
		.page-bar__meta {
			column-gap: 16px;
		}
		.page-bar__meta > :global(* + *)::before {
			content: none;
		}
	}
</style>
