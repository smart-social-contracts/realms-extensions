import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { expiresIn } from './inviteExpiry.ts';

describe('how long an invitation lasts', () => {
	it('is a whole number of hours from 1, in seconds', () => {
		assert.equal(expiresIn('24'), 86_400);
		assert.equal(expiresIn(1), 3_600);
		assert.equal(expiresIn(' 2 '), 7_200);
	});

	it('is refused when it would make an invitation that never lapses, or is no number', () => {
		for (const text of ['', '  ', '0', 0, '-1', '1.5', 'abc', null, undefined]) assert.equal(expiresIn(text as any), null, String(text));
	});
});
