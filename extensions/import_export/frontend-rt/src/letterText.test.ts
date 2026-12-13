import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
	DEFAULT_LETTER_SETTINGS,
	isDemoRealm,
	letterExpiry,
	letterSettingsError,
	unprintable,
} from './letterSettings.ts';
import { LETTER_LANGUAGES, letterText, type LetterFacts } from './letterText.ts';

const facts: LetterFacts = {
	realm: 'València',
	name: 'Maria Sample',
	office: '',
	contact: 'registre@valencia.example',
	issuedAt: new Date(2026, 11, 13, 12),
	expiresAt: letterExpiry(15, new Date(2026, 11, 13, 12)),
	demo: true,
};
const all = (text: object): string => JSON.stringify(text);

describe('the words of a letter', () => {
	for (const { id } of LETTER_LANGUAGES) {
		it(`${id}: names the person, the office, the dates and the contact, and leaves no placeholder`, () => {
			const text = letterText(id, facts);
			assert.match(text.greeting, /Maria Sample/);
			assert.match(text.office, /València/);
			assert.match(text.date, /13.*2026/);
			assert.match(text.validUntil, /28.*2026/);
			assert.match(text.contact, /registre@valencia\.example/);
			assert.equal(text.steps.length, 3);
			assert.equal(text.elsewhere.length, LETTER_LANGUAGES.length - 1);
			assert.doesNotMatch(all(text), /[{}]\w+\}|undefined/);
			assert.equal(unprintable(Object.values(text).flat().join('')), '');
		});

		it(`${id}: says it is a demo letter only on a demo`, () => {
			assert.match(letterText(id, facts).demoTitle, /[Dd]emo/);
			assert.equal(letterText(id, { ...facts, demo: false }).demoTitle, '');
		});
	}

	it('is signed by the office the official names, and leaves the contact out when there is none', () => {
		const text = letterText('en', { ...facts, office: 'Population Office', contact: '' });
		assert.equal(text.office, 'Population Office');
		assert.equal(text.contact, '');
	});
});

describe('letter settings', () => {
	it('start at 15 days', () => {
		assert.equal(DEFAULT_LETTER_SETTINGS.days, 15);
		assert.equal(letterSettingsError(DEFAULT_LETTER_SETTINGS), null);
	});

	it('refuse days that are no whole number from 1 to 365, and an office the font cannot print', () => {
		for (const days of [0, -1, 1.5, 366, NaN, null as unknown as number]) {
			assert.match(letterSettingsError({ ...DEFAULT_LETTER_SETTINGS, days })!, /1 to 365 days/);
		}
		assert.match(letterSettingsError({ ...DEFAULT_LETTER_SETTINGS, office: '民政局' })!, /cannot print/);
	});

	it('let the code work until the end of the day the letter names, into the next year too', () => {
		const end = letterExpiry(20, new Date(2026, 11, 13, 9));
		assert.deepEqual([end.getFullYear(), end.getMonth(), end.getDate(), end.getHours()], [2027, 0, 2, 23]);
	});

	it('know a demo as its website does: its own flag first, then its network', () => {
		assert.equal(isDemoRealm({ network: 'demo' }), true);
		assert.equal(isDemoRealm({ network: 'staging', test_flags: {} }), true);
		assert.equal(isDemoRealm({ network: 'ic', test_flags: null }), false);
		assert.equal(isDemoRealm({ network: 'ic', test_flags: { test_mode_demo_notice: true } }), true);
		assert.equal(isDemoRealm({ network: 'demo', test_flags: { test_mode_demo_notice: false } }), false);
	});
});
