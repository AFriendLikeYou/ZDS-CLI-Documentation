<!--
  Infokasten zur Variante — für das Gespräch mit der ganzen Runde (Entwicklung,
  Design, Stakeholder, POs, PMs). Alltagssprache; Fachbegriffe nur in der Zeile
  „Technisch“. Kein Produktinhalt, sondern Einordnung dieses Prototyps.
-->
<script>
	/**
	 * @type {{ componentCount: number }}
	 * componentCount: Zahl der Komponenten aus dem Manifest — nicht von Hand pflegen.
	 */
	let { componentCount } = $props();
</script>

<!-- Zuklappbar: Im Gespräch offen, im Alltag mit einem Klick aus dem Weg. -->
<details class="variant-info" open>
	<summary class="variant-info__head">
		<span class="variant-badge variant-badge--cli">CLI-Version</span>
		<strong id="variant-info-title">Ziel: ein Baukasten, den zeit.de direkt verwendet</strong>
	</summary>
	<p class="variant-info__goal">
		Das Designsystem wird ein Baukasten aus fertigen Komponenten. Diese Website, die Hilfen für
		Entwicklung und KI-Assistenten und die Verbindung zu Figma entstehen alle aus derselben Quelle.
		Der Brandhub ist ein eigener Teil der Website — er braucht den Baukasten nicht und wird ohne
		Release aktualisiert.
	</p>
	<div class="variant-info__cols">
		<div>
			<p class="variant-info__label">Pro</p>
			<ul>
				<li>Was hier steht, läuft auch auf zeit.de</li>
				<li>Unterschiede zu Figma werden automatisch angezeigt</li>
				<li>KI-Assistenten bauen nach unseren Regeln und prüfen das Ergebnis</li>
				<li>Texte lassen sich im Browser pflegen</li>
			</ul>
		</div>
		<div>
			<p class="variant-info__label">Contra</p>
			<ul>
				<li>Wirkt erst, wenn das Frontend-Team den Baukasten einsetzt</li>
				<li>Neue Fassungen müssen veröffentlicht werden, wie ein App-Update</li>
				<li>Bisher nur {componentCount} {componentCount === 1 ? 'Komponente' : 'Komponenten'}</li>
			</ul>
		</div>
	</div>
	<details class="variant-info__roles">
		<summary>Was heißt das für mich?</summary>
		<dl>
			<div>
				<dt>Design</dt>
				<dd>
					Figma bleibt der Arbeitsort. Abweichungen zum Code sieht man auf jeder Komponentenseite.
				</dd>
			</div>
			<div>
				<dt>Entwicklung</dt>
				<dd>Komponenten kommen fertig aus dem Baukasten; ein Prüfwerkzeug meldet Regelverstöße.</dd>
			</div>
			<div>
				<dt>Produkt (PO/PM)</dt>
				<dd>
					Weniger Abstimmung, weil es nur eine Quelle gibt — die Einführung braucht aber das
					Frontend-Team und Zeit.
				</dd>
			</div>
			<div>
				<dt>Marke & Stakeholder</dt>
				<dd>Ein Ort zum Nachschlagen; Inhalte lassen sich ohne Technikwissen bearbeiten.</dd>
			</div>
		</dl>
	</details>
	<p class="variant-info__question">
		<span
			><strong>Frage für die Runde:</strong> Soll zeit.de die Komponenten direkt aus dem Baukasten beziehen?</span
		>
		<span class="variant-info__links">
			<a href="/docs/loslegen">So arbeitest du damit →</a>
			<a href="http://localhost:5320/">Zum Vergleich: Doku-Version →</a>
		</span>
	</p>
	<p class="variant-info__tech">
		Technisch: Paket <code>@zeitonline/zds</code> mit CLI, MCP-Server, Code Connect und Prüfregeln.
	</p>
</details>

<style>
	.variant-info {
		margin: 0 0 32px;
		padding: 16px 18px;
		border: 1px solid color-mix(in srgb, #2563c9 35%, var(--site-border));
		border-radius: var(--site-radius);
		background: color-mix(in srgb, #2563c9 5%, transparent);
		font-size: 14px;
	}
	.variant-info__head {
		cursor: pointer;
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
		margin-bottom: 6px;
		font-size: 15px;
	}
	.variant-info__head::-webkit-details-marker {
		display: none;
	}
	.variant-info__head::after {
		content: 'Ausblenden';
		margin-left: auto;
		font-size: 12px;
		font-weight: 600;
		color: var(--site-muted);
	}
	.variant-info:not([open]) .variant-info__head::after {
		content: 'Einblenden';
	}
	.variant-info:not([open]) .variant-info__head {
		margin-bottom: 0;
	}
	.variant-info__goal {
		margin: 0 0 12px;
		max-width: 75ch;
		color: var(--site-muted);
	}
	.variant-info__cols {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
	}
	.variant-info__label {
		margin: 0 0 4px;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--site-muted);
	}
	.variant-info ul {
		margin: 0;
		padding-left: 18px;
	}
	.variant-info li {
		margin: 2px 0;
	}
	.variant-info__roles {
		margin-top: 12px;
	}
	.variant-info__roles summary {
		cursor: pointer;
		font-weight: 600;
	}
	.variant-info__roles dl {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px 16px;
		margin: 10px 0 0;
	}
	.variant-info__roles dt {
		font-weight: 700;
	}
	.variant-info__roles dd {
		margin: 2px 0 0;
		color: var(--site-muted);
	}
	.variant-info__question {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 4px 16px;
		margin: 12px 0 0;
		padding-top: 10px;
		border-top: 1px solid var(--site-border);
	}
	.variant-info__links {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 4px 16px;
	}
	.variant-info__tech {
		margin: 8px 0 0;
		font-size: 12px;
		color: var(--site-muted);
	}
	@media (max-width: 800px) {
		.variant-info__cols,
		.variant-info__roles dl {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
