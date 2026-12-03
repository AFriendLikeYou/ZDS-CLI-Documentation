// @ts-check
// Erste Vorlage im Format v2 (Brief „ZDS als Grammatik“ 4.2): Der Vertrag (contract) sagt, welche Rolle
// an welcher Stelle steht, wie oft und in welcher Reihenfolge; checkContract prüft jeden Bauplan dagegen.
// Die vier Zustände baut dieselbe Funktion, damit sie nicht auseinanderlaufen.

/** Beispielangaben für die Zustände, in denen schon etwas im Formular steht. */
const FILLED = {
	name: 'Jana Petersen',
	email: 'jana.petersen',
	subject: 'Frage zum Artikel über die Elbfähren',
	message:
		'Guten Tag, im Artikel steht, die Fähre fahre ab 2027 im Zehn-Minuten-Takt. Gilt das auch am Wochenende?'
};

/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'contact-form',
	title: 'Kontaktformular',
	kind: 'block',
	category: 'Formular',
	// Entwurf, solange das mehrzeilige Feld (textarea) ein Entwurf ohne Figma-Vorlage ist.
	status: 'draft',
	keywords: [
		'kontakt',
		'kontaktformular',
		'nachricht',
		'schreiben',
		'redaktion',
		'leserservice',
		'feedback',
		'anfrage'
	],
	description:
		'Formular untereinander: Name, E-Mail-Adresse, Betreff und die Nachricht als mehrzeiliges Feld, danach das Häkchen für den Datenschutz, mit Abstand darunter die Knopfreihe aus „Nachricht senden“ (einzige Hauptaktion) und dem leisen „Abbrechen“. Vier Zustände: leer, Fehler an den Feldern, wird gesendet, gesendet (Bestätigung statt Formular).',
	uses: ['stack', 'input', 'textarea', 'checkbox', 'button', 'text-button', 'notice-box'],
	contract: {
		version: 2,
		mode: 'production',
		purpose: 'Leser:innen schreiben der Redaktion oder dem Service',
		slots: {
			fields: { role: 'field', slugs: ['input', 'textarea', 'select'], min: 2, max: 6 },
			consent: { role: 'legal', slugs: ['checkbox'], min: 0, max: 1 },
			primary: {
				role: 'primary-action',
				slugs: ['button'],
				values: { variant: 'primary', type: 'submit' },
				count: 1
			},
			secondary: {
				role: 'secondary-action',
				slugs: ['text-button', 'button'],
				values: { variant: ['default'] },
				max: 1
			}
		},
		order: ['fields', 'consent', 'primary', 'secondary'],
		texts: {
			'primary.label': { maxLength: 24, rule: 'Verb + Objekt', example: 'Nachricht senden' },
			'secondary.label': { maxLength: 16, rule: 'ein Wort', example: 'Abbrechen' }
		},
		states: ['empty', 'error', 'sending', 'success'],
		stateInfo: {
			empty: { label: 'Leer', note: 'Ausgangszustand: alle Felder leer, nichts markiert.' },
			error: {
				label: 'Fehler',
				note: 'Nach dem Absenden mit Lücken: Fehlertext direkt am Feld, Eingaben bleiben stehen.'
			},
			sending: {
				label: 'Wird gesendet',
				note: 'Zwischen Absenden und Antwort: Der Knopf sagt, was geschieht, und bleibt bedienbar.'
			},
			success: {
				label: 'Gesendet',
				note: 'Bestätigung an der Stelle des Formulars, mit dem Weg zurück.',
				slots: false
			}
		}
	},
	build: ({ render, nest }, { state = 'empty', knobs = {} } = {}) => {
		if (state === 'success')
			return nest(render('stack'), [
				render('notice-box', {
					text: 'Ihre Nachricht ist angekommen. Wir antworten in der Regel innerhalb von zwei Werktagen.'
				}),
				render('text-button', { label: 'Weitere Nachricht schreiben' })
			]);
		const filled = state !== 'empty';
		const error = state === 'error';
		const sending = state === 'sending';
		// Regler aus dem Vertrag: Anzahl je Stelle innerhalb von min und max (templateKnobs begrenzt sie).
		const count = knobs.fields ?? 4;
		const consent = (knobs.consent ?? 1) > 0;
		const secondary = (knobs.secondary ?? 1) > 0;
		/** Felder in der Reihenfolge der Seite; ab welcher Anzahl jedes dazukommt. */
		const fields = [
			{
				from: 3,
				node: () =>
					render('input', {
						id: 'contact-name',
						name: 'name',
						label: 'Name',
						placeholder: '',
						value: filled ? FILLED.name : '',
						errorText: 'Bitte geben Sie Ihren Namen ein.',
						required: true
					})
			},
			{
				from: 2,
				node: () =>
					render('input', {
						id: 'contact-email',
						name: 'email',
						label: 'E-Mail-Adresse',
						type: 'email',
						placeholder: 'name@beispiel.de',
						// Im Fehlerfall fehlt der Teil hinter dem @: ein Fehler, den der Text benennen kann.
						value: filled ? (error ? FILLED.email : `${FILLED.email}@beispiel.de`) : '',
						error,
						errorText:
							'Bitte geben Sie eine vollständige E-Mail-Adresse ein, etwa name@beispiel.de.',
						required: true
					})
			},
			{
				from: 5,
				node: () =>
					render('input', {
						id: 'contact-phone',
						name: 'phone',
						label: 'Telefon (freiwillig)',
						type: 'tel',
						placeholder: '',
						value: ''
					})
			},
			{
				from: 6,
				node: () =>
					render('input', {
						id: 'contact-customer',
						name: 'customer',
						label: 'Abonummer (freiwillig)',
						placeholder: '',
						value: ''
					})
			},
			{
				from: 4,
				node: () =>
					render('input', {
						id: 'contact-subject',
						name: 'subject',
						label: 'Betreff',
						placeholder: '',
						value: filled ? FILLED.subject : ''
					})
			},
			{
				from: 2,
				node: () =>
					render('textarea', {
						id: 'contact-message',
						name: 'message',
						label: 'Nachricht',
						value: filled && !error ? FILLED.message : '',
						error,
						errorText: 'Bitte schreiben Sie Ihre Nachricht.',
						required: true
					})
			}
		];
		return [
			`<form class="contact-form" action="#kontakt" method="post"${sending ? ' aria-busy="true"' : ''}>`,
			// Abstand nach Beziehung (grammar.js): Feld → Feld medium, letztes Feld → Knopfreihe large.
			nest(render('stack', { gap: 'large', stretch: true }), [
				nest(render('stack', { stretch: true }), [
					...fields.filter((f) => count >= f.from).map((f) => f.node()),
					...(consent
						? [
								render('checkbox', {
									name: 'consent',
									label: 'Ich habe die Datenschutzerklärung gelesen.',
									linkText: 'Datenschutzerklärung',
									href: '/datenschutz',
									checked: filled,
									required: true
								})
							]
						: [])
				]),
				nest(render('stack', { direction: 'horizontal', gap: 'small' }), [
					render('button', {
						type: 'submit',
						variant: 'primary',
						label: sending ? 'Wird gesendet …' : 'Nachricht senden'
					}),
					...(secondary ? [render('text-button', { label: 'Abbrechen' })] : [])
				])
			]),
			'</form>'
		].join('\n');
	}
};
