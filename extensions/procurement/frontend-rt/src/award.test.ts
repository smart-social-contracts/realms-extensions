import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { awardArgs, awardConfirmation, awardee, noAwardee, sealedPrice } from './award.ts';

describe('the price a bid seals', () => {
	it('is what the vendor typed in tokens, as base units of the currency', () => {
		assert.equal(sealedPrice('5000', 8), 500_000_000_000);
		assert.equal(sealedPrice('1500.50', 2), 150_050);
		assert.equal(sealedPrice(' 48000 ', 0), 48_000);
		assert.equal(sealedPrice('0.5', 6), 500_000);
	});

	it('refuses what does not read as one, rather than sealing another number', () => {
		for (const text of ['1.000,50', '1,000.50', '100 EUR', '€100', '', '  ', '-5', '1e3', '0.001']) {
			assert.equal(sealedPrice(text, 2), null, text);
		}
	});

	it('keeps every digit above 2^53', () => {
		assert.equal(sealedPrice('90071992547.40993', 5), '9007199254740993');
	});
});

describe('the award of a tender', () => {
	const bids = [
		{ id: 'B-1', vendor: 'buildco', sealed: false, score: 70, price: '4800000' },
		{ id: 'B-2', vendor: 'roadcorp', sealed: false, score: 86, price: '5200000' },
		{ id: 'B-3', vendor: 'lampco', sealed: false, score: 86, price: '100' },
		{ id: 'B-4', vendor: 'late', sealed: true, score: null },
		{ id: 'B-5', vendor: 'lots', sealed: false, score: 99, lot: '2', price: '1' },
	];

	it('goes to the chosen bid, or else to the first best-scored revealed one, as the realm picks it', () => {
		assert.equal(awardee(bids, '', 'B-1')?.id, 'B-1');
		assert.equal(awardee(bids, '')?.id, 'B-2');
		assert.equal(awardee(bids, '2')?.id, 'B-5');
		assert.equal(awardee(bids, '', 'B-4'), undefined); // a sealed bid is no candidate
	});

	it('is confirmed with the price of the contract it signs, in tokens and with its unit', () => {
		const text = awardConfirmation('T-1', bids[1], 'EUR', 2, '', 'en');
		assert.match(text, /roadcorp \(bid B-2\)/);
		assert.match(text, /worth 52,000 EUR/);
		assert.match(awardConfirmation('T-1', bids[4], 'EUR', 2, '2', 'en'), /lot 2 of T-1 .* worth 0\.01 EUR/);
	});

	it('names the confirmed bid, the best-scored one too, so that the realm awards it or refuses', () => {
		assert.deepEqual(awardArgs('T-1', bids[1]), { tender: 'T-1', bid: 'B-2' });
		assert.deepEqual(awardArgs('T-1', bids[4], '2', ' cheaper '), { tender: 'T-1', bid: 'B-5', lot: '2', justification: 'cheaper' });
	});

	it('says why it names none', () => {
		assert.equal(noAwardee(''), 'There is no revealed bid to award');
		assert.equal(noAwardee('3'), 'Lot 3 has no revealed bid to award');
		assert.equal(noAwardee('', 'B-4'), 'Bid B-4 is not a revealed bid: choose another');
	});
});
