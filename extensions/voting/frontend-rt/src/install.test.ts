import assert from 'node:assert/strict';
import { test } from 'node:test';
import { installLinesOf, linesName } from './install.ts';

test('the realm lines are read only in their shape', () => {
	const lines = [{ label: 'Codex to install', value: '\u2068"agora"\u2069' }];
	assert.deepEqual(installLinesOf(lines), lines);
	assert.deepEqual(installLinesOf([{ label: 'A', value: 'b', extra: 1 }]), [{ label: 'A', value: 'b' }]);
	for (const other of [undefined, null, [], {}, 'x', [{ label: 'A' }], [{ label: '', value: 'b' }], [{ label: 1, value: 'b' }], [null]]) {
		assert.equal(installLinesOf(other), null, JSON.stringify(other));
	}
});

test('the lines name an address and a checksum only when a value holds each', () => {
	const lines = [
		{ label: 'Codex source', value: '\u2068"https://x.example/list.json"\u2069' },
		{ label: 'Codex checksum', value: '\u2068"sha256:ab"\u2069' },
	];
	assert.equal(linesName(lines, 'https://x.example/list.json', 'sha256:ab'), true);
	assert.equal(linesName(lines, '', 'sha256:ab'), false);
	assert.equal(linesName(lines, 'https://y.example/list.json', 'sha256:ab'), false);
});
