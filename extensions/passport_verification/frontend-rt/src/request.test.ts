import { test } from 'node:test';
import assert from 'node:assert/strict';
import { interpret, isRequestLink, qrImageUrl, rejectedReason, submitArgs } from './request.ts';

const LINK = 'ipp://request?c=p7rgz-myaaa-aaaac-qhraa-cai&r=7';

test('the page asks with an empty ref and checks with the request link', () => {
	assert.deepEqual(submitArgs(), { kind: 'passport', issuer: 'ic-passport-proof', ref: '' });
	assert.deepEqual(submitArgs(LINK), { kind: 'passport', issuer: 'ic-passport-proof', ref: LINK });
});

test('a request the realm made is a link to scan', () => {
	assert.deepEqual(interpret({ ok: true, identity: 'ID-3', status: 'pending', ref: LINK }), {
		state: 'pending', identity: 'ID-3', ref: LINK,
	});
	// a check that finds no answer yet keeps the link the page shows
	assert.deepEqual(interpret({ ok: true, identity: 'ID-3', status: 'pending', answer: 'Open' }, LINK), {
		state: 'pending', identity: 'ID-3', ref: LINK,
	});
});

test('verified and rejected answers, and a realm that trusts no verifier', () => {
	assert.deepEqual(interpret({ ok: true, identity: 'ID-3', status: 'verified' }), { state: 'verified', identity: 'ID-3' });
	assert.deepEqual(interpret({ ok: true, identity: 'ID-3', status: 'rejected', answer: 'Expired' }), {
		state: 'rejected', identity: 'ID-3', answer: 'Expired',
	});
	// a realm without the verifier keeps the identity for a review and gives no link: the page says so
	assert.equal(interpret({ ok: true, identity: 'ID-3' }).state, 'error');
	assert.deepEqual(interpret({ ok: false, error: 'this passport already proves the identity of another member' }), {
		state: 'error', error: 'this passport already proves the identity of another member',
	});
	assert.equal(interpret(undefined).state, 'error');
});

test('links, the QR code and the reasons', () => {
	assert.ok(isRequestLink(LINK) && !isRequestLink('https://example.com') && !isRequestLink(null));
	assert.ok(qrImageUrl(LINK).endsWith(encodeURIComponent(LINK)));
	assert.match(rejectedReason('Expired'), /expired/);
	assert.match(rejectedReason('Failed'), /could not prove/);
});
