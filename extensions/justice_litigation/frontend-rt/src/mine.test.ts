import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { byKeys, myDisputes, type RawRead } from './mine.ts';

const PREFIX = 'user:alice:dispute:';
const fence = { id: 'D-1', claimant: 'alice', respondent: 'User:mallory', title: 'Fence', description_ref: '' };
const permit = { id: 'D-3', claimant: 'bob', respondent: 'User:alice', title: 'Permit', description_ref: '{"ciphertext":"x"}' };

/** A realm whose reads answer from ``replies``; every call is kept in ``asked``. */
function realm(replies: Record<string, (args: any) => any>) {
	const asked: [string, any][] = [];
	const read: RawRead = async (name, args) => {
		asked.push([name, args]);
		return replies[name]?.(args) ?? { ok: false, error: `unknown operation '${name}'` };
	};
	return { read, asked };
}

describe("a member's disputes, on a realm with dispute_list_mine", () => {
	it('are every page of it, a short or empty one too, with or without a description', async () => {
		const pages: Record<number, any> = {
			1: { ok: true, disputes: [fence], next: 501 },
			501: { ok: true, disputes: [], next: 1001 },
			1001: { ok: true, disputes: [permit], next: null },
		};
		const { read, asked } = realm({ dispute_list_mine: (a) => pages[a.from] });
		assert.deepEqual(await myDisputes(read, PREFIX), [fence, permit]);
		assert.deepEqual(asked.map(([, a]) => a.from), [1, 501, 1001]);
		assert.ok(asked.every(([name, a]) => name === 'dispute_list_mine' && a.count === 500));
	});

	it('stop at the most the page shows', async () => {
		const { read } = realm({ dispute_list_mine: (a) => ({ ok: true, disputes: [{ ...fence, id: `D-${a.from}` }], next: a.from + 1 }) });
		assert.equal((await myDisputes(read, PREFIX, 3)).length, 3);
	});

	it('need no key, and a refusal is said, not shown as no case', async () => {
		const { read, asked } = realm({ dispute_list_mine: () => ({ ok: false, error: 'you lack dispute.view' }) });
		await assert.rejects(myDisputes(read, PREFIX), /you lack dispute\.view/);
		await assert.rejects(myDisputes(async () => null, PREFIX), /dispute_list_mine was refused/);
		assert.ok(!asked.some(([name]) => name === 'crypto_scopes'));
	});
});

describe("a member's disputes, on an older realm without dispute_list_mine", () => {
	it('are those whose description they hold a key to, each read with dispute_get', async () => {
		const scopes: Record<number, any> = {
			1: { ok: true, scopes: [`${PREFIX}D-3`, 'user:alice:private', 7], next: 501 },
			501: { ok: true, scopes: [`${PREFIX}D-9`], next: null },
		};
		const { read, asked } = realm({
			crypto_scopes: (a) => scopes[a.from],
			dispute_get: (a) => (a.dispute === 'D-3' ? { ok: true, dispute: permit } : { ok: false, error: 'not your dispute' }),
		});
		assert.deepEqual(await myDisputes(read, PREFIX), [permit]);
		assert.deepEqual(asked.filter(([name]) => name === 'dispute_get').map(([, a]) => a.dispute), ['D-3', 'D-9']);
	});

	it('are none when the member is not known or their scopes cannot be read', async () => {
		const { read, asked } = realm({ crypto_scopes: () => ({ ok: false, error: 'refused' }) });
		assert.deepEqual(await byKeys(read, ''), []);
		assert.equal(asked.length, 0);
		assert.deepEqual(await byKeys(read, PREFIX), []);
		assert.deepEqual(asked.map(([name]) => name), ['crypto_scopes']);
	});
});
