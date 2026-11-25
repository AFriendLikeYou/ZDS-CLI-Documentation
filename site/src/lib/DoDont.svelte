<!--
  Eine Do/Don’t-Karte: oben das Beispiel, darunter das Schild und die Begründung.
  example und note sind HTML, das der Server aus Markdown gemacht hat (vertrauenswürdig).
  variant „complete“: Das Bild zeigt die ganze Karte, der Text bleibt nur für Screenreader.
  variant „text“: Karte ohne Beispiel, nur mit Liste (Wann verwenden, wann nicht).
-->
<script>
	/** @type {import('$lib/server/blocks.js').Card} */
	let { tone, label, note, example, variant } = $props();
</script>

<div
	class="do-dont do-dont--{tone}"
	class:do-dont--complete={variant === 'complete'}
	class:do-dont--text={variant === 'text'}
>
	{#if example !== undefined}
		<div class="do-dont__example">{@html example}</div>
	{/if}
	<div class="do-dont__note">
		<span class="do-dont__badge">{label}</span>
		{@html note}
	</div>
</div>
