<script>
	import UsageTable from '$lib/UsageTable.svelte';
	import PageHead from '$lib/PageHead.svelte';
	import EasingCurve from '$lib/EasingCurve.svelte';
	import MotionDemo from '$lib/MotionDemo.svelte';

	let { data } = $props();
	const toc = [
		['vorschlag', 'Vorschlag'],
		['kurven', 'Kurven'],
		['komponenten', 'In den Komponenten'],
		['regeln', 'Regeln bis dahin']
	];
	const VERDICT = { standard: 'Standard', gezielt: 'Gezielt einsetzen', vermeiden: 'Vermeiden' };
	const proposedEaseOut = $derived(data.proposal.easings[0]);
	const durationDemo = $derived(
		data.proposal.durations.map((/** @type {any} */ d) => ({
			label: `${d.value}`,
			meta: d.token,
			duration: d.ms,
			easing: proposedEaseOut.value
		}))
	);
	// Zum Vergleichen verlangsamt: Bei 200 ms sieht man den Verlauf einer Kurve kaum.
	const SLOW = 900;
	const easingDemo = $derived(
		data.easings.map((/** @type {any} */ e) => ({
			label: e.label,
			meta: e.value,
			duration: SLOW,
			easing: e.value
		}))
	);
	const tokenCount = $derived(data.proposal.durations.length + data.proposal.easings.length);
	const short = (/** @type {string|null} */ token) => token?.replace(/^--z-ds-/, '') ?? '';
</script>

<svelte:head><title>Bewegung · ZDS</title></svelte:head>

<main class="site-main site-main--component" id="inhalt">
	<PageHead
		crumbs={[{ label: 'Design-System', href: '/product' }, { label: 'Grundlagen' }]}
		title="Bewegung"
	>
		{#snippet lead()}
			Wie lange etwas dauert und mit welcher Kurve es sich bewegt. Heute nutzt zeit.de
			{data.zeitde?.distinctDurations} verschiedene Dauern und {data.zeitde?.distinctEasings} Kurven.
			Der Vorschlag macht daraus {tokenCount} Tokens.
		{/snippet}
		<ul class="status-line" aria-label="Stand">
			<li>Vorschlag</li>
			<li>Noch nicht im Paket @zeitonline/design-system</li>
			<li>zeit.de ausgewertet am {data.pulledAt}</li>
		</ul>
		<UsageTable
			rows={[
				{
					label: 'KI-Assistent',
					text: 'dist/motion.json',
					note: 'heutige Werte, Zuordnung und Vorschlag als Daten'
				}
			]}
		/>
	</PageHead>

	<section class="section" id="vorschlag" aria-labelledby="h-vorschlag">
		<h2 id="h-vorschlag">Vorschlag</h2>
		<p>
			Drei Dauern und drei Kurven decken fast alles ab, was zeit.de heute bewegt. Die Spalte
			„ersetzt“ zeigt, welche heutigen Werte im Token aufgehen.
		</p>
		<h3 class="motion__title">Dauern</h3>
		<div class="panel panel--scroll">
			<table class="table">
				<thead>
					<tr><th>Token</th><th>Wert</th><th>Wofür</th><th>Ersetzt</th><th>Vorkommen</th></tr>
				</thead>
				<tbody>
					{#each data.proposal.durations as d (d.token)}
						<tr>
							<td><code>{d.token}</code></td>
							<td>{d.value}</td>
							<td>{d.use}</td>
							<td>{d.values.map((/** @type {number} */ ms) => `${ms} ms`).join(', ')}</td>
							<td>{d.replaces}×</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="meta motion__note">
			Ab {data.proposal.timerFrom / 1000} s ist es keine Bewegung mehr, sondern ein Zeitgeber oder eine
			Schleife (Countdown, Laden, Karussell). Dafür gibt es keinen Token.
		</p>
		<MotionDemo rows={durationDemo} label="Dauern abspielen" />

		<h3 class="motion__title">Kurven</h3>
		<div class="panel panel--scroll">
			<table class="table">
				<thead>
					<tr><th>Token</th><th>Wert</th><th>Wofür</th><th>Ersetzt</th><th>Vorkommen</th></tr>
				</thead>
				<tbody>
					{#each data.proposal.easings as e (e.token)}
						<tr>
							<td><code>{e.token}</code></td>
							<td><code>{e.value}</code></td>
							<td>{e.use}</td>
							<td>{e.covers.join(', ')}</td>
							<td>{e.replaces}×</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<h3 class="motion__title">Offen</h3>
		<ul class="motion__open">
			{#each data.proposal.open as question (question)}<li>{question}</li>{/each}
		</ul>
	</section>

	<section class="section" id="kurven" aria-labelledby="h-kurven">
		<h2 id="h-kurven">Kurven</h2>
		<p>
			Die Kurve bestimmt, wie sich die Geschwindigkeit verteilt. Waagerecht läuft die Zeit,
			senkrecht der Weg; die gestrichelte Linie ist gleichmäßige Bewegung.
		</p>
		<div class="easing-grid">
			{#each data.easings as e (e.value)}
				<figure class="easing-card">
					<EasingCurve bezier={e.bezier} label={e.label} />
					<figcaption>
						<span class="easing-card__head">
							<strong>{e.label}</strong>
							<span
								class="badge"
								class:badge--ok={e.verdict === 'standard'}
								class:badge--warn={e.verdict === 'vermeiden'}
								>{VERDICT[/** @type {keyof typeof VERDICT} */ (e.verdict)]}</span
							>
						</span>
						<span>{e.use}</span>
						<span class="meta"
							>auf zeit.de {e.zeitde}× · {e.token ? `wird ${short(e.token)}` : 'kein Token'}</span
						>
					</figcaption>
				</figure>
			{/each}
		</div>
		<p class="meta motion__note">Zum Vergleichen verlangsamt auf {SLOW} ms:</p>
		<MotionDemo rows={easingDemo} label="Kurven abspielen" />
	</section>

	<section class="section" id="komponenten" aria-labelledby="h-komponenten">
		<h2 id="h-komponenten">In den Komponenten</h2>
		<p>Was die Komponenten im Paket heute nutzen und welcher Token es künftig wäre.</p>
		<div class="panel panel--scroll">
			<table class="table">
				<thead>
					<tr><th>Komponente</th><th>Element</th><th>Dauer</th><th>Kurve</th><th>Künftig</th></tr>
				</thead>
				<tbody>
					{#each data.components as c, i (i)}
						<tr>
							<td><a href="/components/{c.component}">{c.component}</a></td>
							<td><code>{c.selector}</code></td>
							<td>{c.duration === null ? '—' : `${c.duration} ms`}</td>
							<td>{c.easing ?? '—'}</td>
							<td
								>{[
									c.durationToken ? short(c.durationToken) : c.duration ? 'Zeitgeber' : '',
									short(c.easingToken)
								]
									.filter(Boolean)
									.join(' · ')}</td
							>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section class="section" id="regeln" aria-labelledby="h-regeln">
		<h2 id="h-regeln">Regeln bis dahin</h2>
		<div class="panel">
			<ul class="checklist">
				<li>
					<strong>Standard</strong><span
						>200 ms mit ease-out für alles, was reagiert oder erscheint.</span
					>
				</li>
				<li>
					<strong>Kurz halten</strong><span
						>Oberflächen-Bewegung bleibt unter 300 ms; 500 ms nur für ganze Bildschirme.</span
					>
				</li>
				<li>
					<strong>Nie ease-in</strong><span>Es fängt langsam an und wirkt dadurch träge.</span>
				</li>
				<li>
					<strong>Hover nur mit Maus</strong><span
						>Hover-Effekte in @media (hover: hover) setzen, damit sie auf Touch-Geräten nicht hängen
						bleiben.</span
					>
				</li>
				<li>
					<strong>Weniger Bewegung</strong><span
						>Bei prefers-reduced-motion Bewegung abschalten; Farbwechsel dürfen bleiben.</span
					>
				</li>
			</ul>
		</div>
	</section>
</main>

<aside class="site-rail" aria-label="Auf dieser Seite">
	<div>
		<div>
			<p class="rail-title">Auf dieser Seite</p>
			<nav class="toc">
				{#each toc as [id, label] (id)}<a href="#{id}">{label}</a>{/each}
			</nav>
		</div>
	</div>
</aside>

<style>
	.table td:first-child code {
		white-space: nowrap;
	}
	.motion__title {
		margin: 32px 0 12px;
		font-size: 16px;
	}
	.motion__note {
		margin: 12px 0 16px;
	}
	.motion__open {
		margin: 0;
		padding-left: 18px;
		color: var(--site-muted);
	}
	.motion__open li + li {
		margin-top: 4px;
	}
	.easing-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
		gap: 12px;
		margin-bottom: 8px;
	}
	.easing-card {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 0;
		padding: 16px;
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius);
	}
	.easing-card figcaption {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 14px;
	}
	.easing-card__head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
</style>
