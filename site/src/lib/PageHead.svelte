<!--
  Seitenkopf der Inhaltsseiten: Pfad, Titel, Einleitung, darunter frei, was die Seite braucht
  (Stand, Aktionen, Zeile für Agenten). Übersichtsseiten nehmen stattdessen PageCover.
-->
<script>
	import Clamp from '$lib/Clamp.svelte';
	/**
	 * @type {{
	 *   crumbs?: { label: string, href?: string }[],
	 *   title: string,
	 *   summary?: string,
	 *   lead?: import('svelte').Snippet,
	 *   children?: import('svelte').Snippet
	 * }}
	 * summary: Einleitung als Text; lead: Einleitung mit Links oder Code (hat Vorrang).
	 */
	let { crumbs = [], title, summary = '', lead, children } = $props();
</script>

{#if crumbs.length}
	<div class="crumb">
		{#each crumbs as c, i (c.label)}
			{#if i}&nbsp;/&nbsp;{/if}{#if c.href}<a href={c.href}>{c.label}</a>{:else}{c.label}{/if}
		{/each}
	</div>
{/if}
<h1>{title}</h1>
{#if lead}
	<p class="lead">{@render lead()}</p>
{:else if summary}
	<p class="lead"><Clamp lines={3}>{summary}</Clamp></p>
{/if}
{@render children?.()}
