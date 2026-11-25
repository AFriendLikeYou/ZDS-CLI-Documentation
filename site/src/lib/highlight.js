// @ts-check
/**
 * Code einfärben und umbrechbar machen — eine Stelle für die ganze Website (Playground,
 * Icons, Schrift, Markdown-Codeblöcke). Ohne Bibliothek: Die Website zeigt nur HTML, CSS,
 * JavaScript und Befehle, dafür reichen ein paar Muster.
 *
 * Jede Zeile wird ein eigener Block mit ihrem Einzug als --indent. So bricht eine lange Zeile
 * um und läuft eingerückt unter ihrem eigenen Anfang weiter (hängender Einzug).
 */

/** @param {string} s */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** @param {string} kind @param {string} s */
const tok = (kind, s) => `<span class="tok-${kind}">${esc(s)}</span>`;

/**
 * Text nach Mustern zerlegen; was kein Muster trifft, bleibt ungefärbt.
 * @param {string} text
 * @param {[RegExp, string | ((m: RegExpExecArray) => string)][]} rules  Muster mit /y
 */
function scan(text, rules) {
	let out = '';
	let i = 0;
	let plain = '';
	while (i < text.length) {
		let hit = false;
		for (const [re, kind] of rules) {
			re.lastIndex = i;
			const m = re.exec(text);
			if (!m || !m[0]) continue;
			out += esc(plain);
			plain = '';
			out += typeof kind === 'string' ? tok(kind, m[0]) : kind(m);
			i += m[0].length;
			hit = true;
			break;
		}
		if (!hit) plain += text[i++];
	}
	return out + esc(plain);
}

/** @param {string} attrs */
const htmlAttrs = (attrs) =>
	scan(attrs, [
		[/"[^"]*"|'[^']*'/y, 'string'],
		[/[^\s=/>"']+/y, 'attr'],
		[/[=/]/y, 'punct']
	]);

/** @param {string} code */
const html = (code) =>
	scan(code, [
		[/<!--[\s\S]*?-->/y, 'comment'],
		[
			/<(\/?)([A-Za-z][\w:-]*)([^>]*?)(\/?)>/y,
			(m) =>
				tok('punct', `<${m[1]}`) + tok('tag', m[2]) + htmlAttrs(m[3]) + tok('punct', `${m[4]}>`)
		],
		[/&[a-z#0-9]+;/y, 'attr']
	]);

/** @param {string} code */
const css = (code) =>
	scan(code, [
		[/\/\*[\s\S]*?\*\//y, 'comment'],
		[/"[^"]*"|'[^']*'/y, 'string'],
		[/--[\w-]+/y, 'var'],
		[/[a-z-]+(?=\s*:[^:])/y, 'prop'],
		[/#[0-9a-fA-F]{3,8}\b|-?\d*\.?\d+(px|rem|em|ms|s|%|vh|vw|ch|deg)?\b/y, 'number'],
		[/[.#][A-Za-z_][\w-]*/y, 'tag'],
		[/[{}();:,]/y, 'punct']
	]);

const KEYWORDS =
	/\b(const|let|var|function|return|if|else|for|of|in|import|from|export|default|new|await|async|true|false|null|undefined)\b/y;

/** @param {string} code */
const js = (code) =>
	scan(code, [
		[/\/\/[^\n]*|\/\*[\s\S]*?\*\//y, 'comment'],
		[/`[^`]*`|"[^"]*"|'[^']*'/y, 'string'],
		[KEYWORDS, 'keyword'],
		[/\b\d+(\.\d+)?\b/y, 'number'],
		[/[{}()[\];,.=>]/y, 'punct']
	]);

/** @param {string} code */
const sh = (code) =>
	scan(code, [
		[/#[^\n]*/y, 'comment'],
		[/"[^"]*"|'[^']*'/y, 'string'],
		[/(?<=^|\n|&&\s|\|\s)(npx|npm|node|claude|git|cd)\b/y, 'keyword'],
		[/--?[\w-]+/y, 'attr']
	]);

const LANGS = /** @type {Record<string, (code: string) => string>} */ ({
	html,
	svelte: html,
	xml: html,
	svg: html,
	css,
	js,
	javascript: js,
	json: js,
	sh,
	bash: sh,
	shell: sh
});

/**
 * Code als HTML: eingefärbt, eine Zeile je Block mit hängendem Einzug.
 * @param {string} code
 * @param {string} [lang]  html, css, js, sh … (unbekannt: nur umbrechen)
 */
export function highlight(code, lang = '') {
	const paint = LANGS[lang.toLowerCase()] ?? esc;
	// Ganzen Text färben (Kommentare über mehrere Zeilen), dann an Zeilenenden trennen.
	// Offene <span> werden am Zeilenende geschlossen und in der nächsten Zeile wieder geöffnet.
	const painted = paint(code.replace(/\s+$/, ''));
	/** @type {string[]} */
	let open = [];
	return painted
		.split('\n')
		.map((line) => {
			const prefix = open.join('');
			for (const m of line.matchAll(/<span class="tok-[a-z]+">|<\/span>/g))
				if (m[0] === '</span>') open.pop();
				else open.push(m[0]);
			const body = prefix + line + '</span>'.repeat(open.length);
			const raw = body.replace(/<[^>]+>/g, '');
			const lead = /^[\t ]*/.exec(raw)?.[0] ?? '';
			const indent = [...lead].reduce((n, ch) => n + (ch === '\t' ? 2 : 1), 0);
			return `<span class="code-line" style="--indent:${indent}">${body.replace(/^((?:<span[^>]*>)*)[\t ]+/, '$1') || ' '}</span>`;
		})
		.join('');
}
