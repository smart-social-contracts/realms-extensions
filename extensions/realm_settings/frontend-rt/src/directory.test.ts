import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { directorySettingOf } from './directory.ts';

const LOCALES = new URL('../../frontend/i18n/locales/extensions/realm_settings/', import.meta.url);
const LANGUAGES = ['en', 'es', 'de', 'fr', 'it', 'zh-CN', 'ca-valencia'];
const words = (locale: string): Record<string, string> => JSON.parse(readFileSync(new URL(`${locale}.json`, LOCALES), 'utf8'));

test('a realm that reports the setting offers it, as it stands', () => {
	assert.deepEqual(directorySettingOf({ unlisted: true }), { shown: true, unlisted: true });
	assert.deepEqual(directorySettingOf({ unlisted: false, is_quarter: false, is_capital: true }), { shown: true, unlisted: false });
});

test('a realm of a release before the setting does not offer it, so the screen never sends it', () => {
	for (const said of [undefined, null, 'true', 1]) {
		assert.deepEqual(directorySettingOf({ unlisted: said }), { shown: false, unlisted: false });
	}
	assert.equal(directorySettingOf({}).shown, false);
});

test('a quarter has no listing of its own: its capital is the listing', () => {
	assert.equal(directorySettingOf({ unlisted: false, is_quarter: true, is_capital: false }).shown, false);
	assert.equal(directorySettingOf({ unlisted: false, is_quarter: true, is_capital: true }).shown, true);
});

test('every language names the setting and says it is not private, in words of its own', () => {
	const english = words('en');
	const keys = ['section_directory', 'section_directory_desc', 'directory_unlisted', 'directory_unlisted_note',
		'directory_applies_now', 'directory_needs_vote'];
	for (const locale of LANGUAGES) {
		const said = words(locale);
		for (const key of keys) assert.ok(said[key]?.trim(), `${locale} lacks ${key}`);
		if (locale !== 'en') {
			for (const key of ['section_directory_desc', 'directory_unlisted_note']) {
				assert.notEqual(said[key], english[key], `${locale} ${key} is the English text`);
			}
		}
		assert.match(said.directory_needs_vote, /\{department\}/);
		assert.match(said.directory_needs_vote, /\{policy\}/);
	}
});
