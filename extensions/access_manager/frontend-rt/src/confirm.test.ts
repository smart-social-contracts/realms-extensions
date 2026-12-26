import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

describe('the confirmation of revoking and removing', () => {
	it('is never taken as given: the host dialog, or the browser one, and a word when neither shows', () => {
		const source = readFileSync(new URL('./AccessManager.svelte', import.meta.url), 'utf8');
		assert.doesNotMatch(source, /openModal !== 'function'\) return true/);
		assert.match(source, /const answer = await askToConfirm\(ctx, opts\);/);
		assert.match(source, /if \(answer === 'unavailable'\) notify\(NOT_SHOWN, 'error'\);/);
	});
});
