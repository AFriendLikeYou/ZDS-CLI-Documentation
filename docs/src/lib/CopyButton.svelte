<!--
  Kopier-Knopf mit kurzer Bestätigung. Die Bestätigung steht als Text im Knopf
  UND in einer Live-Region — sonst bliebe der Erfolg für Screenreader stumm.
-->
<script>
	/** @type {{ text: string, label?: string, class?: string, children?: import('svelte').Snippet }} */
	let { text, label = 'Kopieren', class: className = '', children } = $props();
	let copied = $state(false);
	/** @type {ReturnType<typeof setTimeout>} */
	let timer;

	async function copy() {
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			// Ohne Zwischenablage-Recht (z. B. eingebettet) bleibt nur die Anzeige.
		}
		copied = true;
		clearTimeout(timer);
		timer = setTimeout(() => (copied = false), 1400);
	}
</script>

<button type="button" class={className} onclick={copy}>
	{@render children?.()}
	<small>{copied ? 'Kopiert' : label}</small>
</button>
<span class="sr-only" role="status">{copied ? 'In die Zwischenablage kopiert' : ''}</span>

<style>
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
