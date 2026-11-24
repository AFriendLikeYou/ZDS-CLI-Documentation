<!--
  Platzhalter-Logo im Seitenkopf. Das echte Logo hier einsetzen (z. B. als
  eingebettetes SVG mit fill="currentColor", damit es Hell/Dunkel übernimmt).
-->
<script>
	/** @type {{ version: string }} */
	let { version } = $props();
</script>

<span class="site-logo__mark" aria-hidden="true">Logo</span>
<span class="site-logo__version">v{version}</span>

<style>
	.site-logo__mark {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		align-self: center;
		width: 56px;
		height: 28px;
		border: 1.5px dashed currentColor;
		border-radius: 6px;
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		opacity: 0.7;
	}
</style>
