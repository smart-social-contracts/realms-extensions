import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, it } from 'node:test';
import { openingsOf, unopenedReasons, unopenedText, type SealedBid } from './openings.ts';

const sha256Hex = async (text: string) => createHash('sha256').update(text).digest('hex');
const sealed = async (id: string, price: number, nonce: string): Promise<SealedBid> => ({
	id,
	payload_hash: `sha256:${await sha256Hex(`${price}:${nonce}`)}`,
});

describe('the openings a reveal sends', () => {
	it('opens the bids whose price and nonce match their commitment and keeps a mismatched one sealed', async () => {
		const bids = [await sealed('B-1', 48000, 'n1'), await sealed('B-2', 52000, 'n2'), await sealed('B-3', 41000, 'n3')];
		const payloads: Record<string, unknown> = {
			'B-1': { price: 48000, nonce: 'n1' },
			'B-2': { price: 52000, nonce: 'n2' },
			'B-3': { price: 41000, nonce: 'wrong' }, // decrypts, but is not what the vendor committed to
		};
		const { openings, unopened } = await openingsOf(bids, async (b) => payloads[b.id] as any, sha256Hex);
		assert.deepEqual(openings, { 'B-1': { price: 48000, nonce: 'n1' }, 'B-2': { price: 52000, nonce: 'n2' } });
		assert.deepEqual(unopened, [{ bid: 'B-3', why: 'mismatch' }]);
		assert.equal(unopenedText(unopened), 'B-3: its price and nonce do not match its commitment');
		assert.deepEqual(unopenedReasons(unopened, ' vendor asked to resend '), {
			'B-3': 'its price and nonce do not match its commitment; vendor asked to resend',
		});
	});

	it('keeps a bid that cannot be read sealed, and says which of the two each one is', async () => {
		const bids = [await sealed('B-1', 1, 'a'), await sealed('B-2', 2, 'b'), await sealed('B-3', 3, 'c')];
		const read = async (b: SealedBid) => {
			if (b.id === 'B-1') throw new Error('not a recipient');
			return b.id === 'B-2' ? { price: 2.5, nonce: 'b' } : { price: 3, nonce: 'x' };
		};
		const { openings, unopened } = await openingsOf(bids, read, sha256Hex);
		assert.deepEqual(openings, {});
		assert.deepEqual(unopened, [
			{ bid: 'B-1', why: 'unreadable' },
			{ bid: 'B-2', why: 'unreadable' },
			{ bid: 'B-3', why: 'mismatch' },
		]);
		assert.equal(unopenedText(unopened), 'B-1, B-2 could not be read here; B-3: its price and nonce do not match its commitment');
	});

	it('opens a price sealed above 2^53 as its digits', async () => {
		const digits = '9007199254740993';
		const bid = { id: 'B-9', payload_hash: `sha256:${await sha256Hex(`${digits}:n9`)}` };
		const { openings, unopened } = await openingsOf([bid], async () => ({ price: digits, nonce: 'n9' }), sha256Hex);
		assert.deepEqual(openings, { 'B-9': { price: digits, nonce: 'n9' } });
		assert.deepEqual(unopened, []);
	});
});
