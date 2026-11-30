<!--
  Figma ↔ Code — zwei Ebenen.

  1) STRUKTUR (aus dem Paket berechnet): Properties, Ausprägungen, Zustände.
  2) SICHT (hier gemessen): Jede Figma-Variante wird auf ihre Code-Werte
     abgebildet, gerendert und per getComputedStyle vermessen — verglichen wird
     also, was der Browser zeigt, nicht was jemand abgeschrieben hat.
     Breiten fehlen bewusst: Sie hängen an der Schrift, die hier nicht geladen ist.
-->
<script>
	import { onMount } from 'svelte';
	import { instantiateState } from '@zeitonline/zds/instantiate';

	let { component } = $props();
	// svelte-ignore state_referenced_locally
	const c = component;
	const info = c.figma;
	const diff = info?.diff;
	const variants = diff ? diff.variants.filter((/** @type {any} */ v) => v.code) : [];

	/** @type {HTMLElement | undefined} */
	let probe = $state();
	/** @type {any[] | null} */
	let measured = $state(null);

	/** rgb()/rgba() → { hex, alpha } */
	const parseColor = (/** @type {string} */ value) => {
		const m = value.match(/rgba?\(([^)]+)\)/);
		if (!m) return { hex: value, alpha: 1 };
		const [r, g, b, a = '1'] = m[1].split(/[\s,/]+/).filter(Boolean);
		if (Number(a) === 0) return { hex: 'keine', alpha: 1 };
		const hex = `#${[r, g, b].map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
		return { hex, alpha: Number(a) };
	};

	onMount(() => {
		if (!probe) return;
		measured = [...probe.children].map((wrap) => {
			const el = /** @type {HTMLElement} */ (wrap.firstElementChild);
			const cs = getComputedStyle(el);
			const rect = el.getBoundingClientRect();
			return {
				fill: parseColor(cs.backgroundColor),
				text: parseColor(cs.color),
				opacity: Number(cs.opacity),
				h: Math.round(rect.height),
				radius: parseFloat(cs.borderTopLeftRadius),
				pad: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map((v) =>
					Math.round(parseFloat(v))
				),
				size: parseFloat(cs.fontSize),
				weight: Number(cs.fontWeight)
			};
		});
	});

	const padText = (/** @type {number[] | null} */ p) =>
		p ? (p[0] === p[2] && p[1] === p[3] ? `${p[0]} ${p[1]}` : p.join(' ')) : '—';

	/** Zellen einer Zeile: Figma-Wert, Code-Wert, gleich? */
	const cells = (/** @type {any} */ v, /** @type {any} */ m) => [
		{
			key: 'Fläche',
			figma: v.fill?.hex ?? 'keine',
			code: m ? `${m.fill.hex}${m.opacity < 1 ? ` · ${Math.round(m.opacity * 100)} %` : ''}` : '…',
			same: m && (v.fill?.hex ?? 'keine') === m.fill.hex && m.opacity === v.opacity,
			token: v.fill?.token
		},
		{
			key: 'Text',
			figma: v.label?.hex ?? '—',
			code: m ? `${m.text.hex}${m.opacity < 1 ? ` · ${Math.round(m.opacity * 100)} %` : ''}` : '…',
			same: m && v.label?.hex === m.text.hex && m.opacity === v.opacity,
			token: v.label?.token
		},
		{ key: 'Höhe', figma: `${v.h}`, code: m ? `${m.h}` : '…', same: m && v.h === m.h },
		{
			key: 'Radius',
			figma: `${v.radius}`,
			code: m ? `${m.radius}` : '…',
			// Ohne Fläche auf beiden Seiten sieht man keinen Radius — dann ist er kein Befund.
			same: m && (v.radius === m.radius || (!v.fill && m.fill.hex === 'keine'))
		},
		{
			key: 'Innenabstand',
			figma: padText(v.pad),
			code: m ? padText(m.pad) : '…',
			same: m && padText(v.pad) === padText(m.pad),
			note:
				m && v.h === m.h && padText(v.pad) !== padText(m.pad) ? 'gleiche Höhe, anderer Aufbau' : ''
		},
		{
			key: 'Schrift',
			figma: v.label ? `${v.label.size} / ${v.label.weight}` : '—',
			code: m ? `${m.size} / ${m.weight}` : '…',
			same: m && v.label?.size === m.size && v.label?.weight === m.weight
		}
	];

	const COLUMNS = ['Fläche', 'Text', 'Höhe', 'Radius', 'Innenabstand', 'Schrift'];
	const rows = $derived(
		variants.map((/** @type {any} */ v, /** @type {number} */ i) => ({
			v,
			cells: cells(v, measured?.[i])
		}))
	);
	// Weicht eine Spalte in ALLEN Varianten gleich ab, ist das ein Befund, nicht
	// neun — er steht einmal über der Tabelle statt in jeder Zeile.
	const systematic = $derived(
		measured && rows.length > 1
			? COLUMNS.map((key) => rows.map((r) => r.cells.find((c) => c.key === key)))
					.filter((col) =>
						col.every((c) => c && !c.same && c.figma === col[0]?.figma && c.code === col[0]?.code)
					)
					.map((col) => col[0])
			: []
	);
	const isSystematic = (/** @type {string} */ key) => systematic.some((s) => s?.key === key);
	const single = $derived(
		measured
			? rows.flatMap((r) => r.cells).filter((x) => !x.same && !isSystematic(x.key)).length
			: 0
	);
	const statusLabel = /** @type {Record<string, string>} */ ({
		ok: 'deckungsgleich',
		info: 'Hinweis',
		'nur-code': 'nur im Code',
		'nur-figma': 'nur in Figma',
		weder: 'weder noch',
		fehlt: 'fehlt',
		abweichend: 'abweichend'
	});
	const tone = (/** @type {string} */ s) =>
		s === 'ok' ? 'badge--ok' : ['info', 'nur-code'].includes(s) ? '' : 'badge--warn';
</script>

{#if !info}
	<div class="panel figma-empty">
		<p>
			<strong>Kein Figma-Gegenstück.</strong> Im Figma-Bestand gibt es für {c.name} keine Komponente.
		</p>
		<p class="meta">
			Verknüpfen: <code>figma.url</code> in der Definition setzen, dann
			<code>npm run figma:pull -- {c.slug}</code>.
		</p>
	</div>
{:else}
	<div class="panel">
		<div class="figma-head">
			<div>
				<strong>{info.snapshot?.set?.name ?? 'Figma'}</strong>
				<span class="meta"
					>Node {info.snapshot?.set?.id ?? '—'} · Momentaufnahme vom {info.snapshot?.fetchedAt ??
						'—'}</span
				>
			</div>
			<a class="action" href={info.url}>In Figma öffnen <span aria-hidden="true">↗</span></a>
		</div>

		{#if diff}
			<div class="figma-grid">
				<div>
					<p class="rail-title">Properties</p>
					<ul class="figma-list">
						{#each diff.props as p, i (i)}
							<li>
								<span><code>{p.code ?? '—'}</code> ↔ <code>{p.figma ?? '—'}</code></span>
								<span class="badge {tone(p.status)}">{statusLabel[p.status]}</span>
								{#if p.options?.length}
									<span class="figma-options">
										{#each p.options as o, j (j)}<span class:is-off={o.status !== 'ok'}
												>{o.code ?? '—'} = {o.figma}</span
											>{/each}
									</span>
								{:else if p.note && p.status !== 'ok'}
									<span class="figma-options">{p.note}</span>
								{/if}
							</li>
						{/each}
					</ul>
				</div>
				<div>
					<p class="rail-title">Zustände</p>
					<ul class="figma-list">
						{#each diff.states as s, i (i)}
							<li>
								<span>{s.label}{s.figma ? ` ↔ ${s.figma}` : ''}</span>
								<span class="badge {tone(s.status)}">{statusLabel[s.status]}</span>
							</li>
						{/each}
					</ul>
				</div>
			</div>

			<div class="figma-visual">
				<div class="figma-visual__head">
					<p class="rail-title">Sichtvergleich je Figma-Variante</p>
					<span class="meta">
						{#if !measured}wird gemessen …{:else if !single && !systematic.length}alles
							deckungsgleich{:else}{systematic.length} durchgängig · {single} in einzelnen Varianten{/if}
					</span>
				</div>
				{#if systematic.length}
					<ul class="systematic">
						{#each systematic as s (s?.key)}
							<li>
								<strong>{s?.key}</strong> in allen Varianten: Figma <code>{s?.figma}</code>, Code
								<code>{s?.code}</code>{s?.note ? ` — ${s.note}` : ''}
							</li>
						{/each}
					</ul>
				{/if}
				<div class="panel--scroll">
					<table class="table figma-table">
						<thead>
							<tr
								><th>Variante</th
								>{#each ['Fläche', 'Text', 'Höhe', 'Radius', 'Innenabstand', 'Schrift'] as h (h)}<th
										>{h}</th
									>{/each}</tr
							>
						</thead>
						<tbody>
							{#each rows as row, i (i)}
								<tr>
									<td
										>{Object.entries(row.v.values)
											.filter(([k]) => (info.snapshot?.props?.[k]?.options?.length ?? 2) > 1)
											.map(([, val]) => val)
											.join(' · ')}</td
									>
									{#each row.cells as cell (cell.key)}
										<td
											class:is-diff={measured && !cell.same && !isSystematic(cell.key)}
											class:is-systematic={isSystematic(cell.key)}
										>
											{#if cell.key === 'Fläche' || cell.key === 'Text'}
												<span class="swatch" style:background={cell.figma}></span>
											{/if}
											{#if !measured || cell.same || isSystematic(cell.key)}
												<span>{cell.figma}</span>
											{:else}
												<span class="pair"
													><span>F {cell.figma}</span><span>C {cell.code}</span></span
												>
											{/if}
										</td>
									{/each}
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</div>
		{/if}

		<div class="figma-connect">
			<div>
				<p class="rail-title">Verbindung in Figma</p>
				<p>Code Connect zeigt im Dev Mode das echte ZDS-Markup — auch dem Figma-MCP für Agenten.</p>
			</div>
			<ul class="figma-list">
				<li>
					<span><code>dist/figma/{c.slug}.figma.js</code></span><span class="badge">erzeugt</span>
				</li>
				<li>
					<span><code>npx figma connect publish</code></span><span class="badge badge--warn"
						>noch nicht veröffentlicht</span
					>
				</li>
				<li>
					<span><code>npm run figma:pull -- {c.slug}</code></span><span class="meta"
						>Momentaufnahme erneuern</span
					>
				</li>
			</ul>
		</div>
	</div>

	<!-- Messbühne: rendert jede Figma-Variante mit ihren Code-Werten, unsichtbar. -->
	<div class="probe zds-stage--light" bind:this={probe} aria-hidden="true" inert>
		{#each variants as v, i (i)}<div>
				{@html instantiateState(c, v.code.state, v.code.values)}
			</div>{/each}
	</div>
{/if}

<style>
	.figma-empty {
		padding: 16px;
	}
	.figma-empty p {
		margin: 0 0 8px;
	}
	.figma-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 12px 16px;
		border-bottom: 1px solid var(--site-border);
	}
	.figma-head > div {
		display: flex;
		flex-direction: column;
	}
	.figma-grid {
		display: grid;
		grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
		border-bottom: 1px solid var(--site-border);
	}
	.figma-grid > div {
		padding: 12px 16px;
	}
	.figma-grid > div + div {
		border-left: 1px solid var(--site-border);
	}
	.figma-list {
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--site-type-s);
	}
	.figma-list li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 4px 8px;
		padding: 8px 0;
	}
	.figma-list li + li {
		border-top: 1px solid var(--site-border);
	}
	.figma-list code {
		font-size: var(--site-type-s);
	}
	.figma-options {
		flex-basis: 100%;
		display: flex;
		flex-wrap: wrap;
		gap: 4px 12px;
		font-size: var(--site-type-s);
		color: var(--site-muted);
	}
	.figma-options .is-off {
		color: var(--site-warn);
	}
	.figma-visual {
		border-bottom: 1px solid var(--site-border);
	}
	.figma-visual__head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 8px;
		padding: 12px 16px 8px;
	}
	.figma-visual__head .rail-title {
		margin: 0;
	}
	.figma-table {
		min-width: 720px;
	}
	.figma-table td {
		font-family: var(--site-mono);
		font-size: var(--site-type-s);
		white-space: nowrap;
	}
	.figma-table td:first-child {
		font-family: var(--site-font);
		font-size: var(--site-type-s);
		font-weight: 600;
	}
	.figma-table td.is-diff {
		background: color-mix(in srgb, var(--site-warn) 10%, transparent);
	}
	.figma-table td.is-systematic {
		color: var(--site-muted);
	}
	.systematic {
		margin: 0 16px 8px;
		padding: 8px 12px;
		list-style: none;
		border-radius: 6px;
		background: color-mix(in srgb, var(--site-warn) 8%, transparent);
		font-size: var(--site-type-s);
	}
	.systematic code {
		font-size: var(--site-type-s);
	}
	.swatch {
		display: inline-block;
		width: 10px;
		height: 10px;
		margin-right: 8px;
		border-radius: 2px;
		box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.15);
		vertical-align: -1px;
	}
	.pair {
		display: inline-flex;
		flex-direction: column;
	}
	.pair span:last-child {
		color: var(--site-warn);
	}
	.figma-connect {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 16px;
		padding: 12px 16px;
	}
	.figma-connect p {
		margin: 0;
		font-size: var(--site-type-m);
		color: var(--site-muted);
	}
	.probe {
		position: absolute;
		left: -10000px;
		top: 0;
		visibility: hidden;
	}
	@media (max-width: 800px) {
		.figma-grid,
		.figma-connect {
			grid-template-columns: minmax(0, 1fr);
		}
		.figma-grid > div + div {
			border-left: 0;
			border-top: 1px solid var(--site-border);
		}
	}
</style>
