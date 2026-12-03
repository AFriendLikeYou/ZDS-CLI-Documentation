// @ts-check
/**
 * Typen der Komponenten-Definition. Eine `<slug>.def.js` ist die EINZIGE Quelle
 * für alles Maschinelle an einer Komponente: Doku-Seite, Playground-Regler,
 * CLI-Ausgabe, MCP, Code Connect, Vorschau und Markup-Check leiten sich daraus ab.
 * Redaktioneller Text (Zweck ausführlich, FAQ) steht daneben in `<slug>.md`.
 */

/**
 * @typedef {object} EnumOption
 * @property {string} label    Anzeigename (auch der Figma-Wert, wenn `figma` fehlt)
 * @property {string} [class]  CSS-Klasse, die diese Option setzt
 * @property {Record<string, string>} [vars]  Platzhalter, die diese Option im Markup setzt (z. B. ein Tag-Name)
 * @property {string} [figma]  Wert der Figma-Property, falls abweichend vom Label
 * @property {string[]} [aliases]  Alte Schreibweisen dieses Werts; gelten weiter, render gibt einen Hinweis (normalizeValues)
 */

/**
 * @typedef {object} EnumProp
 * @property {'enum'} type
 * @property {string} default
 * @property {Record<string, EnumOption>} options
 * @property {string} description
 * @property {OnlyWith} [onlyWith]  Bedingung, siehe OnlyWith
 * @property {string[]} [aliases]  Alte Namen der Eigenschaft; gelten weiter, render gibt einen Hinweis
 * @property {string} [figma]   Name der Figma-Property
 */

/**
 * @typedef {object} BoolProp
 * @property {'boolean'} type
 * @property {boolean} default
 * @property {string} description
 * @property {string} [class]   Klasse, wenn wahr
 * @property {string} [attr]    HTML-Attribut, wenn wahr
 * @property {Record<string, [string, string]>} [vars]  Platzhalter → [Wert bei falsch, Wert bei wahr]
 * @property {OnlyWith} [onlyWith]  Bedingung, siehe OnlyWith
 * @property {string[]} [aliases]  Alte Namen der Eigenschaft; gelten weiter, render gibt einen Hinweis
 * @property {string} [figma]
 */

/**
 * @typedef {object} TextProp
 * @property {'text'} type
 * @property {string} default
 * @property {string} description
 * @property {boolean} [internal]  Technischer Wert (z. B. id), kein Regler
 * @property {'number'} [format]   Nur Zahlen erlaubt (wird beim Erzeugen geprüft)
 * @property {{ typical: number, max: number }} [length]  Zeichen auf zeit.de: üblich (Median) und Obergrenze, gezählt mit evals/content-measures.mjs
 * @property {OnlyWith} [onlyWith]  Bedingung, siehe OnlyWith
 * @property {string[]} [aliases]  Alte Namen der Eigenschaft; gelten weiter, render gibt einen Hinweis
 * @property {string[]} [list]  Liste: Namen der Felder je Eintrag (["Name", "Adresse"], bei reinen Texten ["Text"]). Im Bauplan als Array, als Text Einträge mit „;“ und Felder mit „|“ (listEntries)
 * @property {boolean} [legacyList]  Nimmt die alte Schreibweise „Text=wert|Text“ noch an (Hinweis beim Rendern)
 * @property {Record<string, string>} [valueAliases]  Alte Werte → heutige (button-group selected: first → 1)
 * @property {boolean} [example]  Vorgabe ist Beispielinhalt (Name, Zeit, Zahl), kein Bedientext; check meldet ihn, wenn er auf einer ganzen Seite stehen bleibt
 * @property {string} [figma]
 */

/**
 * Bedingung, unter der das Markup eine Eigenschaft zeigt (Feld onlyWith, bei allen drei Arten):
 * Name eines Schalters derselben Komponente, der an sein muss (bei einer Text-Eigenschaft: nicht
 * leer); `{ layout: 'ranked' }` oder `{ layout: ['poster', 'posterTiny'], image: true }` (alle
 * Angaben gelten); oder eine Liste davon (eine Alternative genügt). Ist sie nicht erfüllt, meldet
 * render den gesetzten Wert (ignoredValues), und Vorlagen setzen keinen Platzhalter dafür.
 * test/only-with.test.js hält fest: Wer in der Vorgabe nichts bewirkt, braucht onlyWith.
 * @typedef {string | Record<string, string | boolean | (string | boolean)[]> | (string | Record<string, string | boolean | (string | boolean)[]>)[]} OnlyWith
 */

/** @typedef {EnumProp | BoolProp | TextProp} PropDef */

/**
 * @typedef {object} StateDef
 * @property {string} label
 * @property {boolean} implemented   Steht der Zustand im CSS? (false = behauptet, nicht umgesetzt)
 * @property {string[]} [force]      Pseudoklassen, die die Vorschau erzwingen kann
 * @property {string} [class]        Zustandsklasse im CSS (z. B. 'z-text-button--active')
 * @property {string} [target]       Klasse des Elements, das die Pseudoklasse trägt (Default: Wurzel)
 * @property {Record<string, string|number|boolean>} [values]  Zustand über Props (z. B. disabled)
 * @property {string} [figma]        Ausprägung der Figma-Zustands-Property (z. B. 'Hover')
 * @property {string} [note]
 */

/**
 * @typedef {object} Finding
 * @property {string} rule
 * @property {'error'|'warn'} level
 * @property {string} message
 * @property {number} [line]
 * @property {string} [suggestion]
 */

/**
 * @typedef {object} RuleDef
 * @property {string} id
 * @property {'error'|'warn'} level
 * @property {string} text   Die Regel in einem Satz — für Menschen UND Agenten
 * @property {(ctx: import('./check.js').CheckContext) => Finding[]} [check]
 * @property {string} [fix]  Was stattdessen gilt, in einem Satz (steht in der Doku hinter der Regel)
 */

/**
 * @typedef {object} ComponentDef
 * @property {string} slug
 * @property {string} name
 * @property {string} category
 * @property {'atom'|'molecule'|'organism'|'layout'|'tool'} level  Ebene nach Atomic Design; ordnet die Doku. layout: Seitengerüst (Grundlagen › Layout), tool: Hilfsmittel wie gap-marker
 * @property {string} [replacedBy]  bei status deprecated: der Baustein, der ihn ersetzt (Doc Spec)
 * @property {{ figma: string, reason: string }} [proposal]  Entwurf ohne Figma-Vorlage: was in Figma zu bauen ist und warum es ihn gibt
 * @property {'draft'|'ready'|'deprecated'|'test'} status  test: zeigt nur den Aufbau im Paket, nicht in Produkten verwenden
 * @property {string} summary         Zweck in einem Satz
 * @property {string} root            Wurzel-Klasse, z. B. 'z-button'
 * @property {string[]} [extraClasses] Weitere erlaubte Klassen des Blocks (Elemente, Zustandsklassen)
 * @property {{ css: string, js?: string }} files
 * @property {string} template        HTML mit {classes} {attrs} {<prop>} {<var>}
 * @property {(values: Record<string, unknown>) => Record<string, string>} [derive] Bausteine, die aus Werten berechnet werden (z. B. Seitenzahlen aus current und total); läuft nach den Eigenschaften und kann deren Bausteine ersetzen. Werte sind bereits geprüft, aber nicht maskiert.
 * @property {'center'|'fill'|'frame'} [preview] Vorschau: Objekt zentriert, Ausschnitt über die volle Breite oder Rahmen für fest positionierte Elemente (position: fixed)
 * @property {Record<string, PropDef>} props
 * @property {Record<string, StateDef>} states
 * @property {RuleDef[]} rules
 * @property {{ topic: string, text: string }[]} a11y
 * @property {string[]} related
 * @property {{ url: string, stateProp?: string, key?: string, fill?: boolean, texts?: Record<string, string>, label?: { prop: string, place: 'above' | 'beside', link?: string } }} [figma]  Ob die Verknüpfung stimmt, berechnet src/core/figma.js; key und der Rest dienen „Nach Figma ablegen“ (src/core/figma-build.js)
 * @property {{ values?: Record<string, string|number|boolean>, parts: AnatomyPart[] }} [anatomy]
 * @property {{ source: string, measured?: string }} provenance
 * @property {string[]} [exampleTexts]  Beispieltexte, die fest im Markup stehen; check meldet sie auf fertigen Seiten
 * @property {BehaviorDef} [behavior]  Was Klick und Tasten bewirken, belegt im Skript des Pakets (source paket/beides) oder im Live-Skript von zeit.de (source zeit.de); test/behavior.test.js führt Fälle davon in Chrome aus
 */

/**
 * @typedef {object} BehaviorEntry
 * @property {string} trigger   Auslöser, z. B. 'Klick auf den Knopf' oder 'Taste Escape'
 * @property {string} effect    Wirkung, möglichst mit Klasse oder Attribut, z. B. 'aria-expanded="true" am Knopf'
 * @property {'paket'|'zeit.de'|'beides'} source  paket: nur das Skript des Pakets; zeit.de: nur das Live-Skript (fehlt im Paket); beides: beide
 * @property {string[]} [keys]  KeyboardEvent.key der Tasten, die den Auslöser bilden (' ' = Leertaste)
 */

/**
 * @typedef {object} BehaviorDef
 * @property {BehaviorEntry[]} entries
 * @property {string[]} [notHandled]  Was weder das Paket noch zeit.de tun (oder was die Seite selbst verdrahten muss)
 */

/**
 * @typedef {object} AnatomyPart
 * @property {string} selector        Element im gerenderten Markup
 * @property {'element'|'text'|'before'|'after'} [target]  'text' = der Textinhalt, 'before'/'after' = per CSS gezeichnetes Teil (::before/::after)
 * @property {string} label
 * @property {string} text
 * @property {string} [css]           Selektor im CSS, falls abweichend
 * @property {string[]} [properties]  Welche Deklarationen gezeigt werden
 */

/**
 * @typedef {object} TemplateDef
 * @property {string} name
 * @property {string} title
 * @property {'page' | 'block'} [kind]  Seite (ganzer Startpunkt) oder Block (Kombination weniger
 *   Komponenten, z. B. Newsletter-Anmeldung). Ohne Angabe: Seite, wenn page darin vorkommt.
 * @property {string[]} [keywords]  Wörter, die man tippt, bevor man den Namen kennt
 * @property {string} [category]  z. B. Formular, Liste, Übersicht
 * @property {'ready' | 'draft'} [status]
 * @property {string} description  Strukturelle Absicht: was wo steht und warum, nicht wie es aussieht
 * @property {string[]} uses
 * @property {import('./contract.js').TemplateContract} [contract]  Vorlagenformat v2: typisierte Stellen,
 *   Reihenfolge, Textregeln, Zustände; checkContract prüft jeden Bauplan dagegen
 * @property {(api: { render: (slug: string, values?: Record<string, string|number|boolean>) => string, nest: (outer: string, inner: string | string[]) => string, block: (name: string) => string }, opts?: { state?: string, knobs?: Record<string, number> }) => string} build
 */

export {};
