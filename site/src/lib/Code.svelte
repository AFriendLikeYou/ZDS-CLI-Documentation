<!--
  Codeblock der Website: eingefärbt, lange Zeilen brechen mit hängendem Einzug um.
  code: der Text; lang: html, css, js, sh … (siehe highlight.js).
-->
<script>
	import { highlight } from './highlight.js';

	/** @type {{ code: string, lang?: string, class?: string }} */
	let { code, lang = '', class: className = '' } = $props();
	const html = $derived(highlight(code, lang));
</script>

<!-- highlight() maskiert den Text selbst; hier steht nur unser eigenes Markup. -->
<pre class="code {className}"><code>{@html html}</code></pre>
