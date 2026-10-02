/**
 * Kleines Markdown → HTML für die Redaktion (<slug>.md): Überschriften, Listen,
 * Absätze, **fett**, `code` — und „**Frage?**\nAntwort“ wird ein <details>.
 * Bewusst klein: Die Redaktion schreibt in diesem Umfang, mehr braucht es nicht.
 */
const esc = (/** @type {string} */ s) =>
	s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const inline = (/** @type {string} */ s) =>
	esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`(.+?)`/g, '<code>$1</code>');

/** @param {string} md */
export function mdToHtml(md) {
	return md
		.trim()
		.split(/\n\s*\n/)
		.map((block) => {
			const lines = block.split('\n');
			if (lines[0].startsWith('## ')) return `<h2>${inline(lines[0].slice(3))}</h2>`;
			if (lines.every((l) => l.startsWith('- ')))
				return `<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
			const question = lines[0].match(/^\*\*(.+)\*\*$/);
			if (question && lines.length > 1)
				return `<details><summary>${inline(question[1])}</summary><p>${inline(lines.slice(1).join(' '))}</p></details>`;
			return `<p>${inline(lines.join(' '))}</p>`;
		})
		.join('\n');
}
