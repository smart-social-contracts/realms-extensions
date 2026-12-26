import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatAmount, plainName, recipientText, transferOutcome } from './vault.ts';

describe('transferOutcome', () => {
	const said = (status: string) => transferOutcome({ transfer: 'T-7', status }, '5 REALM', 'abc');

	it('says a payment with no clear answer from the ledger may have left, and is not to be sent again', () => {
		const out = said('unconfirmed');
		assert.equal(out.tone, 'error');
		assert.match(out.text, /may have left/);
		assert.match(out.text, /Do not send it again/);
		assert.match(out.text, /transfer_revert/);
		assert.doesNotMatch(out.text, /the fund was refunded/);
	});

	it('names each status the realm answers', () => {
		assert.equal(said('completed').text, 'Sent 5 REALM to abc.');
		assert.match(said('failed').text, /did not accept transfer T-7; the fund was refunded/);
		assert.match(said('pending').text, /stays reserved/);
		assert.match(said('scheduled').text, /moves no money until it is paid/);
		assert.match(said('sending').text, /Do not send it again/);
		assert.match(said('cancelled').text, /was cancelled/);
	});

	it('shows a status it does not know as the realm gives it, and says no refund', () => {
		const out = said('held');
		assert.match(out.text, /"held"/);
		assert.doesNotMatch(out.text, /refunded/);
	});

	it('reports a payment filed for a vote', () => {
		assert.match(transferOutcome({ proposal: 'P-4' }, '5 REALM', 'abc').text, /proposal P-4/);
	});
});

describe('recipientText', () => {
	const labels = { 'aaaaa-aa': 'Alice', 'bbbbb-bb': 'alice ', 'ccccc-cc': 'Carla', 'ddddd-dd': '\u202eThis vault' };

	it('names the principal first and the nickname after it', () => {
		assert.equal(recipientText('ccccc-cc', labels), 'ccccc-cc ("Carla")');
		assert.equal(recipientText('eeeee-ee', labels), 'eeeee-ee');
	});

	it('flags a nickname another member also uses', () => {
		assert.equal(recipientText('aaaaa-aa', labels), 'aaaaa-aa ("Alice", a name another member also uses)');
	});

	it('shows a nickname without the characters that turn text around', () => {
		assert.equal(plainName(labels['ddddd-dd']), 'This vault');
		assert.equal(recipientText('ddddd-dd', labels), 'ddddd-dd ("This vault")');
	});
});

describe('formatAmount', () => {
	it('draws a token of 0 or 1 decimals', () => {
		assert.equal(formatAmount(5, 0), (5).toLocaleString(undefined, { maximumFractionDigits: 0 }));
		assert.equal(formatAmount(15, 1), (1.5).toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
	});

	it('keeps two decimals for a token of more', () => {
		assert.equal(formatAmount(150_000_000, 8), (1.5).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 8 }));
	});
});

describe('the payment confirmation', () => {
	it('is never taken as given: the host dialog, or the browser one, and a word when neither shows', async () => {
		const { readFileSync } = await import('node:fs');
		const source = readFileSync(new URL('./Vault.svelte', import.meta.url), 'utf8');
		assert.doesNotMatch(source, /openModal !== 'function'\) return true/);
		assert.match(source, /const answer = await askToConfirm\(ctx, opts\);/);
		assert.match(source, /if \(answer === 'unavailable'\) error = NOT_SHOWN;/);
	});
});
