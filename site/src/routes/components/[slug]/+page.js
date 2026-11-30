// Läuft auf dem Server und im Browser: hängt derive (aus Werten berechnete Bausteine) an die
// Komponente. Das Manifest ist JSON und kann keine Funktion tragen; ohne derive zeigten Playground,
// Varianten und Anatomie Platzhalter wie {issueLine}. Die Funktion kommt aus der echten Definition
// im Paket (@zeitonline/zds/defs), geladen nur für diese eine Komponente.
import { loadDef } from '@zeitonline/zds/defs';

export async function load({ data }) {
	const derive = (await loadDef(data.component.slug))?.derive;
	return derive ? { ...data, component: { ...data.component, derive } } : data;
}
