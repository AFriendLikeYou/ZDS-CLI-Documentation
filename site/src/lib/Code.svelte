<!--
  Codeblock der Website: eingefärbt, lange Zeilen brechen mit hängendem Einzug um.
  code: der Text; lang: html, css, js, sh … (siehe highlight.js).
  title: Mit Titel bekommt der Block eine Kopfzeile, die sagt, was es ist, und einen Kopierknopf.
-->
<script>
	import CopyButton from './CopyButton.svelte';
	import { highlight } from './highlight.js';

	/** @type {{ code: string, lang?: string, class?: string, title?: string }} */
	let { code, lang = '', class: className = '', title = '' } = $props();
	const html = $derived(highlight(code, lang));
</script>

<!-- highlight() maskiert den Text selbst; hier steht nur unser eigenes Markup. -->
{#if title}
	<div class="code-card {className}">
		<div class="code-card__head">
			<span>{title}</span>
			<CopyButton class="code-card__copy" text={code} />
		</div>
		<pre class="code"><code>{@html html}</code></pre>
	</div>
{:else}
	<pre class="code {className}"><code>{@html html}</code></pre>
{/if}
