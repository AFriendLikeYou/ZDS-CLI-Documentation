<!--
  Zeichnung einer Bewegungskurve (cubic-bezier): links unten der Start, rechts oben
  das Ziel; waagerecht die Zeit, senkrecht der zurückgelegte Weg. Die gestrichelte
  Diagonale ist die gleichmäßige Bewegung (linear) zum Vergleich.
-->
<script>
	/** @type {{ bezier: [number, number, number, number], label: string }} */
	let { bezier, label } = $props();

	const SIZE = 100;
	const PAD = 8;
	const point = (/** @type {number} */ x, /** @type {number} */ y) =>
		`${PAD + x * SIZE} ${PAD + (1 - y) * SIZE}`;
	const path = $derived(
		`M${point(0, 0)} C${point(bezier[0], bezier[1])} ${point(bezier[2], bezier[3])} ${point(1, 1)}`
	);
</script>

<svg
	class="easing-curve"
	viewBox="0 0 {SIZE + PAD * 2} {SIZE + PAD * 2}"
	role="img"
	aria-label="Kurve {label}: Weg über die Zeit"
>
	<rect class="easing-curve__frame" x={PAD} y={PAD} width={SIZE} height={SIZE} rx="2" fill="none" />
	<line
		class="easing-curve__linear"
		x1={PAD}
		y1={PAD + SIZE}
		x2={PAD + SIZE}
		y2={PAD}
		stroke-dasharray="3 3"
	/>
	<path class="easing-curve__line" d={path} fill="none" />
</svg>

<style>
	.easing-curve {
		display: block;
		width: 100%;
		max-width: 140px;
		height: auto;
		overflow: visible;
	}
	.easing-curve__frame,
	.easing-curve__linear {
		stroke: var(--site-border);
		stroke-width: 1;
	}
	.easing-curve__line {
		stroke: var(--site-focus);
		stroke-width: 2;
		stroke-linecap: round;
	}
</style>
