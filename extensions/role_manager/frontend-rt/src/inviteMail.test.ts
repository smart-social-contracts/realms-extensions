import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { bls12_381 } from '@noble/curves/bls12-381';
import { augmentedHashToG1, DerivedPublicKey, IbeCiphertext, VetKey } from '@dfinity/vetkeys';
import {
	bytesToHex,
	emailInvitation,
	hexToBytes,
	normalizeAddress,
	refusalKey,
	sealInvite,
	sendersIdentity,
	type Call,
} from './inviteMail.ts';

const LOCALES = new URL('../../frontend/i18n/locales/extensions/role_manager/', import.meta.url);
const LANGUAGES = ['en', 'es', 'de', 'fr', 'it', 'zh-CN', 'ca-valencia'];
const words = (locale: string): Record<string, string> => JSON.parse(readFileSync(new URL(`${locale}.json`, LOCALES), 'utf8'));

/** A canister's vetKD key made locally: its public key as the realm gives it (hex), and the vetKey of an identity. */
function canisterKey() {
	const bytes = crypto.getRandomValues(new Uint8Array(32));
	let sk = 0n;
	for (const b of bytes) sk = (sk << 8n) | BigInt(b);
	sk = (sk % (bls12_381.params.r - 1n)) + 1n;
	const dpk = new DerivedPublicKey(bls12_381.G2.ProjectivePoint.BASE.multiply(sk));
	const vetKey = (identity: Uint8Array) => new VetKey(augmentedHashToG1(dpk, identity).multiply(sk));
	return { publicKey: bytesToHex(dpk.publicKeyBytes()), vetKey };
}

function open(vetKey: VetKey, ciphertext: string) {
	return JSON.parse(new TextDecoder().decode(IbeCiphertext.deserialize(hexToBytes(ciphertext)).decrypt(vetKey)));
}

const INVITE = { id: 'f'.repeat(64), code: 'K7Q2M9XW' };

test('only the senders of the epoch it was sealed for can open the recipient and the code', () => {
	const { publicKey, vetKey } = canisterKey();
	const sealed = sealInvite(publicKey, 3, 'member@example.org', INVITE.code);
	assert.match(sealed, /^[0-9a-f]+$/);
	assert.deepEqual(open(vetKey(sendersIdentity(3)), sealed), { to: 'member@example.org', code: INVITE.code });
	assert.throws(() => open(vetKey(sendersIdentity(2)), sealed));
	assert.throws(() => open(vetKey(new TextEncoder().encode('aaaaa-aa')), sealed));
	assert.equal(new TextDecoder().decode(sendersIdentity(12)), 'email-senders:12');
});

test('the longest address and code still fit the realm', () => {
	const { publicKey } = canisterKey();
	const longest = `${'a'.repeat(64)}@${'b'.repeat(185)}.org`;
	assert.equal(normalizeAddress(longest), longest);
	assert.ok(sealInvite(publicKey, 1, longest, 'C'.repeat(64)).length <= 2048); // the realm's CIPHERTEXT_MAX
});

test('an address is trimmed and lower-cased, and refused when it is no address', () => {
	assert.equal(normalizeAddress('  Member@Example.ORG '), 'member@example.org');
	for (const wrong of ['', 'member', 'member@example', 'a b@example.org', 'member@example.org\r\nBcc: x@example.org',
		'"Name" <member@example.org>', 'member@example.org,other@example.org', 'mem\u0001ber@example.org', `${'a'.repeat(250)}@example.org`]) {
		assert.equal(normalizeAddress(wrong), null, wrong);
	}
});

/** A realm that answers the three operations, refusing the first ``stale`` sends as sealed for an old epoch. */
function realm(publicKey: string, epochs: number[], stale = 0) {
	const sent: Record<string, unknown>[] = [];
	let reads = 0;
	const call: Call = async (write, name, args = {}) => {
		if (name === 'crypto_public_key' && write) return { ok: true, public_key: publicKey };
		if (name === 'email_status' && !write) return { ok: true, epoch: epochs[Math.min(reads++, epochs.length - 1)], senders: [{}] };
		if (name === 'email_invite_send' && write) {
			sent.push(args);
			if (sent.length <= stale) return { ok: false, error: `[email_epoch_changed] encrypt for epoch ${epochs.at(-1)}` };
			return { ok: true, queued: 'MAIL-1' };
		}
		return { ok: false, error: `${name} is not declared` };
	};
	return { call, sent };
}

test('emailing an invitation sends its id and the sealed recipient for the current epoch', async () => {
	const { publicKey, vetKey } = canisterKey();
	const { call, sent } = realm(publicKey, [4]);
	const reply = await emailInvitation(call, INVITE, 'member@example.org');
	assert.equal(reply.ok, true);
	assert.equal(sent.length, 1);
	assert.equal(sent[0].invite, INVITE.id);
	assert.equal(sent[0].epoch, 4);
	assert.deepEqual(open(vetKey(sendersIdentity(4)), String(sent[0].ciphertext)), { to: 'member@example.org', code: INVITE.code });
});

test('when the senders change meanwhile it is sealed again once, for the new epoch', async () => {
	const { publicKey, vetKey } = canisterKey();
	const { call, sent } = realm(publicKey, [4, 5], 1);
	assert.equal((await emailInvitation(call, INVITE, 'member@example.org')).ok, true);
	assert.deepEqual(sent.map((s) => s.epoch), [4, 5]);
	assert.equal(open(vetKey(sendersIdentity(5)), String(sent[1].ciphertext)).to, 'member@example.org');

	const again = realm(publicKey, [4, 5], 2);
	const reply = await emailInvitation(again.call, INVITE, 'member@example.org');
	assert.equal(refusalKey(reply.error), 'invite_email_epoch_changed');
	assert.equal(again.sent.length, 2);
});

test('a realm that cannot give its key or its senders sends nothing', async () => {
	const sent: string[] = [];
	const call: Call = async (_write, name) => {
		sent.push(name);
		return { ok: false, error: `${name} is not declared` };
	};
	assert.equal((await emailInvitation(call, INVITE, 'member@example.org')).ok, false);
	assert.deepEqual(sent, ['crypto_public_key']);
});

test('the refusals an admin can meet are worded, the daily cap plainly', () => {
	assert.equal(refusalKey('[email_daily_cap] the realm sends at most 50 of these a day: try again tomorrow'),
		'invite_email_daily_cap');
	assert.equal(refusalKey('[email_no_senders] the realm names no Email senders'), 'invite_email_no_senders');
	assert.equal(refusalKey('[email_epoch_changed] encrypt for epoch 2'), 'invite_email_epoch_changed');
	assert.equal(refusalKey('this invite cannot be used'), 'invite_email_unusable');
	assert.equal(refusalKey('aaaaa-aa needs invite.manage'), null);
	assert.equal(refusalKey(undefined), null);
});

test('every language has every string of the invitation email, in words of its own, with its placeholders', () => {
	const english = words('en');
	const keys = Object.keys(english);
	const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
	for (const locale of LANGUAGES) {
		const said = words(locale);
		assert.deepEqual(Object.keys(said).sort(), [...keys].sort(), locale);
		for (const key of keys) {
			assert.ok(said[key]?.trim(), `${locale} lacks ${key}`);
			assert.deepEqual(placeholders(said[key]), placeholders(english[key]), `${locale} ${key}`);
			if (locale !== 'en' && key !== 'invite_email_sending') assert.notEqual(said[key], english[key], `${locale} ${key}`);
		}
	}
	const used = [
		...readFileSync(new URL('./InvitationManager.svelte', import.meta.url), 'utf8').matchAll(/\bt\('(\w+)'/g),
		...readFileSync(new URL('./inviteMail.ts', import.meta.url), 'utf8').matchAll(/'(invite_email_\w+)'/g),
	].map((m) => m[1]);
	assert.ok(used.length >= 10);
	for (const key of used) assert.ok(english[key], `en.json lacks ${key}`);
});
