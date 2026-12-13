/** What the official sets for a batch of registration letters, and what the letter's font can print. */

import { LETTER_LANGUAGES, type LetterLanguage } from './letterText.ts';

export type LetterSettings = {
	language: LetterLanguage;
	/** Who signs. Empty: the Civil Registry of the realm, in the letter's language. */
	office: string;
	contact: string;
	/** How many days after its date the code works. */
	days: number;
};

export const DEFAULT_LETTER_SETTINGS: LetterSettings = { language: 'en', office: '', contact: '', days: 15 };
export const MAX_LETTER_DAYS = 365;

/** What is wrong with ``settings``, or null. */
export function letterSettingsError(settings: LetterSettings): string | null {
	if (!LETTER_LANGUAGES.some((l) => l.id === settings.language)) return 'Choose the language of the letters';
	if (!Number.isInteger(settings.days) || settings.days < 1 || settings.days > MAX_LETTER_DAYS) {
		return `The code works for 1 to ${MAX_LETTER_DAYS} days`;
	}
	const missing = unprintable(settings.office + settings.contact);
	return missing ? cannotPrint(missing) : null;
}

/** The last moment of the last day the letter names, so that the code works until that day ends. */
export function letterExpiry(days: number, issuedAt: Date): Date {
	return new Date(issuedAt.getFullYear(), issuedAt.getMonth(), issuedAt.getDate() + days, 23, 59, 59);
}

/** The rest of WinAnsi, the alphabet of a PDF's standard fonts: it is Latin-1 and these. */
const WIN_ANSI_EXTRAS = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';

/** ``text`` as the font can print it: accents joined to their letter, and the Catalan ŀ as l·. */
export function printable(text: string): string {
	return text.normalize('NFC').replace(/ŀ/g, 'l·').replace(/Ŀ/g, 'L·');
}

/** The letters of ``text`` the letter's font cannot print, each once. */
export function unprintable(text: string): string {
	const missing = [...printable(text)].filter((ch) => !/[\s\x20-\x7e\xa0-\xff]/.test(ch) && !WIN_ANSI_EXTRAS.includes(ch));
	return [...new Set(missing)].join('');
}

export function cannotPrint(missing: string): string {
	return `the letter's font cannot print “${missing}”: write it another way`;
}

/** Whether the realm is a demo, as its website decides it: its own flag, or else a staging or demo network. */
export function isDemoRealm(realm: { network?: string; test_flags?: Record<string, unknown> | null }): boolean {
	const flag = realm.test_flags?.test_mode_demo_notice;
	if (typeof flag === 'boolean') return flag;
	return ['staging', 'demo'].includes(String(realm.network ?? '').trim().toLowerCase());
}
