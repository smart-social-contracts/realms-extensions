import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
	ALL_TOPICS,
	NAME_MAX,
	SENDERS_MAX,
	TOPICS_MAX,
	configureArgs,
	emailSettingsOf,
	mailErrorKey,
	parseTopics,
	removedSenders,
	senderProblem,
	topicsProblem,
	type EmailSettings,
} from './emailSenders.ts';

const LOCALES = new URL('../../frontend/i18n/locales/extensions/realm_settings/', import.meta.url);
const LANGUAGES = ['en', 'es', 'de', 'fr', 'it', 'zh-CN', 'ca-valencia'];
const words = (locale: string): Record<string, string> => JSON.parse(readFileSync(new URL(`${locale}.json`, LOCALES), 'utf8'));

const SENDER = { principal: 'rrkah-fqaaa-aaaaa-aaaaq-cai', name: 'Mail service', since: 1_766_000_000 };
const OTHER = { principal: 'ryjl3-tyaaa-aaaaa-aaaba-cai', name: 'Backup sender', since: 1_766_100_000 };

test('email_status gives the senders and topics the panel edits', () => {
	const status = { ok: true, senders: [SENDER, { name: 'no principal' }], epoch: 2, topics: ['poa', 7], email: null };
	assert.deepEqual(emailSettingsOf(status), { senders: [SENDER], topics: ['poa'] });
	assert.deepEqual(emailSettingsOf(null), { senders: [], topics: [] });
});

test('a sender needs a one-line name and a principal not already listed, up to the realm limit', () => {
	assert.equal(senderProblem('Mail service', SENDER.principal, []), null);
	assert.equal(senderProblem('Mail', 'aaaaa-aa', []), null);
	assert.equal(senderProblem('  ', SENDER.principal, []), 'email_sender_name_invalid');
	assert.equal(senderProblem('x'.repeat(NAME_MAX + 1), SENDER.principal, []), 'email_sender_name_invalid');
	assert.equal(senderProblem('Mail\nservice', SENDER.principal, []), 'email_sender_name_invalid');
	assert.equal(senderProblem('Mail\u00a0service', SENDER.principal, []), 'email_sender_name_invalid');
	for (const wrong of ['', 'not a principal', 'RRKAH-FQAAA-AAAAA-AAAAQ-CAI', 'rrkah--fqaaa', 'rrkah-fqaaa-'])
		assert.equal(senderProblem('Mail', wrong, []), 'email_sender_principal_invalid', wrong);
	assert.equal(senderProblem('Again', SENDER.principal, [SENDER]), 'email_sender_listed');
	const full = Array.from({ length: SENDERS_MAX }, (_, i) => ({ principal: `aaaa${'abcde'[i]}-aa`, name: `S${i}` }));
	assert.equal(senderProblem('One more', SENDER.principal, full), 'email_senders_full');
});

test('topics are typed with commas or spaces, each once, and the realm limits are kept', () => {
	assert.deepEqual(parseTopics(' poa, justice.appeal  poa,,'), ['poa', 'justice.appeal']);
	assert.deepEqual(parseTopics('   '), []);
	assert.equal(topicsProblem([ALL_TOPICS]), null);
	assert.equal(topicsProblem([]), null);
	assert.equal(topicsProblem(['justicia·apelación']), 'email_topics_invalid');
	assert.equal(topicsProblem(Array.from({ length: TOPICS_MAX + 1 }, (_, i) => `t${i}`)), 'email_topics_invalid');
});

test('saving sends only what changed, and the whole senders list without since', () => {
	const saved: EmailSettings = { senders: [SENDER], topics: [ALL_TOPICS] };
	assert.equal(configureArgs(saved, { senders: [{ ...SENDER }], topics: [ALL_TOPICS] }), null);
	assert.deepEqual(configureArgs(saved, { senders: [SENDER, OTHER], topics: [ALL_TOPICS] }), {
		senders: [
			{ principal: SENDER.principal, name: SENDER.name },
			{ principal: OTHER.principal, name: OTHER.name },
		],
	});
	assert.deepEqual(configureArgs(saved, { senders: [SENDER], topics: ['poa'] }), { topics: ['poa'] });
	assert.deepEqual(configureArgs(saved, { senders: [], topics: [] }), { senders: [], topics: [] });
	const two: EmailSettings = { senders: [SENDER], topics: ['poa', 'justice'] };
	assert.equal(configureArgs(two, { senders: [SENDER], topics: ['justice', 'poa'] }), null);
});

test('removing a sender, and only that, raises the epoch', () => {
	const saved: EmailSettings = { senders: [SENDER, OTHER], topics: [ALL_TOPICS] };
	assert.deepEqual(removedSenders(saved, { senders: [OTHER], topics: [ALL_TOPICS] }), [SENDER]);
	assert.deepEqual(removedSenders(saved, { senders: [OTHER, SENDER], topics: [] }), []);
	assert.deepEqual(removedSenders({ senders: [], topics: [] }, { senders: [SENDER], topics: [] }), []);
});

test('the realm marks the mail refusals the panel words itself', () => {
	assert.equal(
		mailErrorKey('[email_daily_cap] the realm sends at most 5 of these a day: try again tomorrow'),
		'email_error_daily_cap',
	);
	assert.equal(mailErrorKey('[email_no_senders] the realm names no Email senders'), 'email_error_no_senders');
	assert.equal(mailErrorKey(' [email_test_needs_address] verify your own address first'), 'email_error_test_needs_address');
	assert.equal(mailErrorKey('[email_epoch_changed] encrypt for epoch 3'), null);
	assert.equal(mailErrorKey('aaaaa-aa needs realm.configure'), null);
	assert.equal(mailErrorKey(undefined), null);
});

test('every language has every Email senders string, in words of its own, with its placeholders', () => {
	const english = words('en');
	const keys = Object.keys(english).filter((key) => key.startsWith('email_') || key.startsWith('section_email_'));
	assert.ok(keys.length >= 39, `only ${keys.length} email keys in en.json`);
	const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
	for (const locale of LANGUAGES) {
		const said = words(locale);
		for (const key of [...keys, 'tab_notifications']) {
			assert.ok(said[key]?.trim(), `${locale} lacks ${key}`);
			assert.deepEqual(placeholders(said[key]), placeholders(english[key] ?? said[key]), `${locale} ${key}`);
		}
		if (locale !== 'en') {
			for (const key of ['section_email_senders_desc', 'email_epoch_note', 'section_email_test_desc']) {
				assert.notEqual(said[key], english[key], `${locale} ${key} is the English text`);
			}
		}
	}
	// The panel and the module only use keys the locales have.
	const used = [
		...readFileSync(new URL('./EmailSendersPanel.svelte', import.meta.url), 'utf8').matchAll(/\bt\('(\w+)'/g),
		...readFileSync(new URL('./emailSenders.ts', import.meta.url), 'utf8').matchAll(/'(email_\w+)'/g),
	].map((m) => m[1]);
	const codes = new Set(['email_daily_cap', 'email_no_senders', 'email_test_needs_address']);
	for (const key of used.filter((k) => !codes.has(k))) assert.ok(english[key], `en.json lacks ${key}`);
});
