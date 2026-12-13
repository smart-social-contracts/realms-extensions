/** The words of a registration letter, in the language the official picks. letterPdf.ts only draws them. */

export const LETTER_LANGUAGES = [
	{ id: 'en', name: 'English' },
	{ id: 'es', name: 'Español' },
	{ id: 'ca-valencia', name: 'Valencià' },
] as const;

export type LetterLanguage = (typeof LETTER_LANGUAGES)[number]['id'];

export type LetterFacts = {
	realm: string;
	name: string;
	/** Who signs: an office, never a named person. */
	office: string;
	/** Where to ask; the letter leaves the line out when it is empty. */
	contact: string;
	issuedAt: Date;
	expiresAt: Date;
	/** Whether the realm is a demo: its letters say so in their first line, as its website does. */
	demo: boolean;
};

export type LetterText = {
	demoTitle: string;
	demoBody: string;
	date: string;
	subject: string;
	greeting: string;
	intro: string;
	stepsTitle: string;
	steps: string[];
	codeLabel: string;
	validUntil: string;
	notes: string[];
	office: string;
	contact: string;
	/** The letter in two sentences, in each of the other languages. */
	elsewhere: string[];
};

type Words = {
	dates: string;
	office: string;
	demoTitle: string;
	demoBody: string;
	subject: string;
	greeting: string;
	intro: string;
	stepsTitle: string;
	steps: string[];
	codeLabel: string;
	validUntil: string;
	notes: string[];
	contact: string;
	summary: string;
};

const WORDS: Record<LetterLanguage, Words> = {
	en: {
		dates: 'en-GB',
		office: 'The Civil Registry of {realm}',
		demoTitle: 'Demo letter with simulated data.',
		demoBody: '{realm} here is simulated, not a service of any real city or public body.',
		subject: 'Your personal code to join {realm}',
		greeting: 'Dear {name},',
		intro:
			'{realm} now runs its public services on Realms GOS. You are in our census, so we are sending you a ' +
			'personal code. When you join with it, your account is marked as verified: we confirm it is yours.',
		stepsTitle: 'How to join',
		steps: [
			'Scan the QR code with your phone, or open the address printed below the code.',
			'Sign in with Internet Identity. If you do not have one, you can create it there. There is no password.',
			'Follow the steps on the page. Your code is already filled in.',
		],
		codeLabel: 'Your personal code',
		validUntil: 'Valid until {expires}',
		notes: [
			'The code works once, and whoever holds this letter can use it. Do not show it to anyone.',
			'If you lose this letter, or if it is not for you, tell us and we will cancel the code.',
			'Our office can see which account is yours. Other members cannot.',
		],
		contact: 'Questions: {contact}',
		summary:
			'In English: this letter brings your personal code to join {realm} on Realms GOS. Scan the QR code and sign ' +
			'in with Internet Identity by {expires}. The code works once: do not show it to anyone.',
	},
	es: {
		dates: 'es-ES',
		office: 'Registro Civil de {realm}',
		demoTitle: 'Carta de demostración con datos simulados.',
		demoBody: 'Aquí {realm} es simulado, no un servicio de ninguna ciudad ni organismo público real.',
		subject: 'Su código personal para unirse a {realm}',
		greeting: 'Hola, {name}:',
		intro:
			'{realm} presta ahora sus servicios públicos con Realms GOS. Usted figura en nuestro censo, por eso le ' +
			'enviamos un código personal. Cuando se una con él, su cuenta quedará verificada: confirmamos que es suya.',
		stepsTitle: 'Cómo unirse',
		steps: [
			'Escanee el código QR con el móvil o abra la dirección impresa debajo.',
			'Inicie sesión con Internet Identity. Si no tiene una, puede crearla allí. No hay contraseña.',
			'Siga los pasos de la página. Su código ya aparece escrito.',
		],
		codeLabel: 'Su código personal',
		validUntil: 'Válido hasta el {expires}',
		notes: [
			'El código sirve una sola vez y puede usarlo quien tenga esta carta. No se lo enseñe a nadie.',
			'Si pierde esta carta o no es para usted, avísenos y anularemos el código.',
			'Nuestra oficina puede ver qué cuenta es la suya. Los demás miembros no.',
		],
		contact: 'Consultas: {contact}',
		summary:
			'En español: esta carta trae su código personal para unirse a {realm} en Realms GOS. Escanee el código QR e ' +
			'inicie sesión con Internet Identity hasta el {expires}. El código sirve una sola vez: no se lo enseñe a nadie.',
	},
	'ca-valencia': {
		dates: 'ca-ES',
		office: 'Registre Civil de {realm}',
		demoTitle: 'Carta de demostració amb dades simulades.',
		demoBody: 'Ací {realm} és simulat, no un servei de cap ciutat ni organisme públic real.',
		subject: 'El seu codi personal per a unir-se a {realm}',
		greeting: 'Hola, {name}:',
		intro:
			'{realm} presta ara els seus servicis públics amb Realms GOS. Vosté figura en el nostre cens, i li ' +
			'enviem un codi personal. Quan s\'unisca amb ell, el seu compte quedarà verificat: confirmem que és seu.',
		stepsTitle: 'Com unir-se',
		steps: [
			'Escanege el codi QR amb el mòbil o òbriga l\'adreça impresa davall.',
			'Inicie sessió amb Internet Identity. Si no en té, pot crear-la allí. No hi ha contrasenya.',
			'Seguisca els passos de la pàgina. El seu codi ja apareix escrit.',
		],
		codeLabel: 'El seu codi personal',
		validUntil: 'Vàlid fins al {expires}',
		notes: [
			'El codi servix una sola vegada i el pot usar qui tinga esta carta. No l\'ensenye a ningú.',
			'Si perd esta carta o no és per a vosté, avise\'ns i anul·larem el codi.',
			'La nostra oficina pot vore quin compte és el seu. Els altres membres no.',
		],
		contact: 'Consultes: {contact}',
		summary:
			'En valencià: esta carta porta el seu codi personal per a unir-se a {realm} en Realms GOS. Escanege el codi QR ' +
			'i inicie sessió amb Internet Identity fins al {expires}. El codi servix una sola vegada: no l\'ensenye a ningú.',
	},
};

function fill(template: string, values: Record<string, string>): string {
	return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');
}

/** The office that signs when the official names none. */
export function defaultOffice(language: LetterLanguage, realm: string): string {
	return fill(WORDS[language].office, { realm });
}

export function letterText(language: LetterLanguage, facts: LetterFacts): LetterText {
	const words = WORDS[language];
	const day = (date: Date, dates: string) => date.toLocaleDateString(dates, { day: 'numeric', month: 'long', year: 'numeric' });
	const say = (template: string, dates = words.dates) =>
		fill(template, { realm: facts.realm, name: facts.name, contact: facts.contact, expires: day(facts.expiresAt, dates) });
	const others = LETTER_LANGUAGES.filter((l) => l.id !== language).map((l) => WORDS[l.id]);
	return {
		demoTitle: facts.demo ? say(words.demoTitle) : '',
		demoBody: facts.demo ? say(words.demoBody) : '',
		date: day(facts.issuedAt, words.dates),
		subject: say(words.subject),
		greeting: say(words.greeting),
		intro: say(words.intro),
		stepsTitle: words.stepsTitle,
		steps: words.steps.map((s) => say(s)),
		codeLabel: words.codeLabel,
		validUntil: say(words.validUntil),
		notes: words.notes.map((n) => say(n)),
		office: facts.office || defaultOffice(language, facts.realm),
		contact: facts.contact ? say(words.contact) : '',
		elsewhere: others.map((w) => say(w.summary, w.dates)),
	};
}
