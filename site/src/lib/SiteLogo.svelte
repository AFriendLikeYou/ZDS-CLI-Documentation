<!--
  Wortmarke im Seitenkopf: „ZEIT Design“ (Name seit 26.11.2026). Ein echtes Logo später hier als
  eingebettetes SVG mit fill="currentColor" einsetzen, damit es Hell/Dunkel übernimmt.
-->
<span class="site-logo__mark">ZEIT Design</span>

<style>
	.site-logo__mark {
		/* nah am Knopf der Seitenleiste: der Abstand im Kopf ist für die übrigen Teile gedacht */
		margin-left: -4px;
		display: inline-flex;
		align-items: center;
		height: 32px;
		font-size: var(--site-type-l);
		font-weight: 600;
		letter-spacing: var(--site-tracking-l);
		transition: color 150ms ease-out;
	}
	/* Hover zeigt nur über die Farbe, dass das Logo zur Startseite führt */
	@media (hover: hover) {
		:global(.site-logo:hover) .site-logo__mark {
			color: var(--site-muted);
		}
	}
	:global(.site-logo:active) .site-logo__mark {
		transform: scale(0.96);
	}
</style>
