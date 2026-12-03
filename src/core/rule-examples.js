// @ts-check
// Gegenbeispiele zu den Prüfregeln: je Regel ein kurzes BAD und ein GOOD, wie in BELLAs AGENTS.md
// (github.com/emcdanie/bella). Agenten lernen aus einem falschen und einem richtigen Stück Code
// schneller als aus Prosa. Kein Beispiel ist nur behauptet: test/rule-examples.test.js prüft, dass
// BAD die Regel auslöst und GOOD nicht. Ändert sich eine Regel, fällt ein veraltetes Beispiel auf.

/**
 * @typedef {{ rule: string, type: 'html' | 'css', bad: string, good: string, note: string }} RuleExample
 */

/** @type {RuleExample[]} */
export const RULE_EXAMPLES = [
	{
		rule: 'zds/unknown-class',
		type: 'html',
		bad: '<div class="z-teaser-card">…</div>',
		good: '<article class="z-teaser">…</article>',
		note: 'Nur z-Klassen, die eine Komponente kennt; sonst Lücke melden.'
	},
	{
		rule: 'zds/rebuilt-element',
		type: 'html',
		bad: '<button>Speichern</button>',
		good: '<button type="button" class="z-button z-button--primary">Speichern</button>',
		note: 'Markup aus zds render statt nacktem Element.'
	},
	{
		rule: 'zds/fake-control',
		type: 'html',
		bad: '<div role="button" onclick="save()">Speichern</div>',
		good: '<button type="button" class="z-button">Speichern</button>',
		note: 'Handlungen sind <button>, Wege sind <a href>.'
	},
	{
		rule: 'zds/img-alt',
		type: 'html',
		bad: '<img src="/bild.jpg">',
		good: '<img src="/bild.jpg" alt="Demonstranten vor dem Reichstag">',
		note: 'alt beschreibt das Bild oder ist leer, wenn es nur schmückt.'
	},
	{
		rule: 'zds/duplicate-id',
		type: 'html',
		bad: '<p id="hinweis">A</p><p id="hinweis">B</p>',
		good: '<p id="hinweis-1">A</p><p id="hinweis-2">B</p>',
		note: 'Jede id einmal, sonst zeigen Label und aria-describedby ins Falsche.'
	},
	{
		rule: 'zds/placeholder-text',
		type: 'html',
		bad: '<h2>[TITEL]</h2>',
		good: '<h2>Die wichtigsten Nachrichten</h2>',
		note: 'Platzhalter aus dem Bauplan immer durch echten Text ersetzen.'
	},
	{
		rule: 'style/fixed-color',
		type: 'css',
		bad: '.hinweis { color: #444444; }',
		good: '.hinweis { color: var(--z-ds-color-text-70); }',
		note: 'Farben nur aus Rollen-Tokens; sie folgen dem Dunkelmodus.'
	},
	{
		rule: 'style/fixed-spacing',
		type: 'css',
		bad: '.hinweis { padding: 13px; }',
		good: '.hinweis { padding: var(--z-ds-space-m); }',
		note: 'Abstände nur aus der Skala.'
	},
	{
		rule: 'style/important',
		type: 'css',
		bad: '.z-button { margin-top: var(--z-ds-space-m) !important; }',
		good: '.z-button { margin-top: var(--z-ds-space-m); }',
		note: '!important überstimmt die Komponente; Platz über Layout geben.'
	},
	{
		rule: 'style/restyle-component',
		type: 'css',
		bad: '.z-button { background: var(--z-ds-color-accent-100); }',
		good: '.z-button { margin-top: var(--z-ds-space-m); }',
		note: 'An z-Klassen nur platzieren; Aussehen über Varianten.'
	}
];

/** Beispiele zu einer Regel. @param {string} rule */
export const examplesFor = (rule) => RULE_EXAMPLES.filter((e) => e.rule === rule);
