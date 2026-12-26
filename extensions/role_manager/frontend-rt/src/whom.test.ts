import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { nicknameShared, plainNickname, whom } from './whom.ts';

describe('who an act is about', () => {
	it('is named by principal first, its nickname after it', () => {
		assert.equal(whom('abc-123', 'Ada'), 'abc-123 (Ada)');
		assert.equal(whom('abc-123', ''), 'abc-123');
		assert.equal(whom('abc-123', '  '), 'abc-123');
	});

	it('shows a nickname without the marks that reorder or hide text', () => {
		assert.equal(plainNickname('\u202Enimda\u202C'), 'nimda');
		assert.equal(whom('abc-123', 'Ada\u2066 xyz\u2069\u200B'), 'abc-123 (Ada xyz)');
	});

	it('flags a nickname another member also goes by', () => {
		const members = [
			{ principal: 'abc-123', nickname: 'Ada' },
			{ principal: 'def-456', nickname: ' ada ' },
			{ principal: 'ghi-789', nickname: 'Bo' },
		];
		assert.equal(nicknameShared('abc-123', 'Ada', members), true);
		assert.equal(nicknameShared('ghi-789', 'Bo', members), false);
		assert.equal(nicknameShared('ghi-789', '', members), false);
	});
});
