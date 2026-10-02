// @ts-check
/**
 * Fehler mit stabilem Code. Agenten verzweigen auf `code`, nicht auf den Text;
 * `suggestions` nennt, was vermutlich gemeint war.
 */
export class ZdsError extends Error {
	/**
	 * @param {string} code
	 * @param {string} message
	 * @param {{ name: string, reason: string }[]} [suggestions]
	 */
	constructor(code, message, suggestions = []) {
		super(message);
		this.name = 'ZdsError';
		this.code = code;
		this.suggestions = suggestions;
	}
}

/** @param {string} a @param {string} b */
export function distance(a, b) {
	const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
	for (let j = 1; j <= b.length; j++) dp[0][j] = j;
	for (let i = 1; i <= a.length; i++)
		for (let j = 1; j <= b.length; j++)
			dp[i][j] = Math.min(
				dp[i - 1][j] + 1,
				dp[i][j - 1] + 1,
				dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
			);
	return dp[a.length][b.length];
}

/**
 * Ähnliche Namen für eine Fehlermeldung.
 * @param {string} input
 * @param {string[]} candidates
 */
export function similar(input, candidates) {
	const needle = input.toLowerCase();
	return candidates
		.map((name) => ({ name, d: distance(needle, name.toLowerCase()) }))
		.filter(({ name, d }) => d <= Math.max(2, Math.floor(name.length / 3)) || name.includes(needle))
		.sort((x, y) => x.d - y.d)
		.slice(0, 3)
		.map(({ name }) => ({ name, reason: 'ähnlicher Name' }));
}
