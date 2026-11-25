/**
 * Passwortabfrage vor der ganzen Website (Netlify Edge Function, läuft vor jeder Anfrage).
 *
 * Name und Passwort kommen aus den Umgebungsvariablen ZUGANG_NAME und ZUGANG_PASSWORT in
 * Netlify, nie aus dem Repo. Fehlen sie, bleibt die Seite zu (lieber zu als offen).
 * Der Browser zeigt dafür sein eigenes Anmeldefenster (HTTP Basic Auth).
 */

/** Vergleich ohne früh abzubrechen, damit die Antwortzeit nichts über das Passwort verrät. */
function same(a, b) {
	const x = new TextEncoder().encode(a);
	const y = new TextEncoder().encode(b);
	let diff = x.length ^ y.length;
	for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
	return diff === 0;
}

/** Zugangsdaten aus dem Authorization-Kopf lesen (Basic, UTF-8). */
function credentials(request) {
	const [scheme, encoded] = (request.headers.get('authorization') ?? '').split(' ');
	if (scheme !== 'Basic' || !encoded) return null;
	try {
		const text = new TextDecoder().decode(Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)));
		const i = text.indexOf(':');
		return i < 0 ? null : { name: text.slice(0, i), password: text.slice(i + 1) };
	} catch {
		return null;
	}
}

export default async (request, context) => {
	const name = Netlify.env.get('ZUGANG_NAME');
	const password = Netlify.env.get('ZUGANG_PASSWORT');
	if (!name || !password) {
		return new Response('Zugang ist noch nicht eingerichtet.', { status: 503 });
	}
	const given = credentials(request);
	if (given && same(given.name, name) && same(given.password, password)) return context.next();
	return new Response('Bitte anmelden.', {
		status: 401,
		headers: { 'WWW-Authenticate': 'Basic realm="ZDS", charset="UTF-8"' }
	});
};
