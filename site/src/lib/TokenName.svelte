<!--
  Token-Name zum Kopieren: zeigt den kurzen Namen, kopiert ihn so, wie er im CSS
  steht (var(--z-ds-…)). Aussehen in app.css (.token-name), weil der Knopf in
  CopyButton liegt.
-->
<script>
	import CopyButton from '$lib/CopyButton.svelte';

	/** @type {{ name: string, label?: string }} */
	let { name, label = name.replace(/^--z-ds-/, '') } = $props();
</script>

<CopyButton text="var({name})" label="kopieren" class="token-name"><code>{label}</code></CopyButton>
