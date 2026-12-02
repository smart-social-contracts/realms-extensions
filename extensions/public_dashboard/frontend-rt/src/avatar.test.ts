import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fallbackAvatar } from './avatar.ts';

const ALICE = 'x2u5m-qaaaa-aaaaa-aaaaa-aaaaa-aaaaa-aaaaa-aaaaa-aaaaa-aaaaa-lae';
const BOB = 'rrkah-fqaaa-aaaaa-aaaaq-cai';
const PREFIX = 'data:image/svg+xml;utf8,';

function svgOf(url: string): string {
	assert.ok(url.startsWith(PREFIX));
	return decodeURIComponent(url.slice(PREFIX.length));
}

test('a member gets the same pattern every time, and another member another', () => {
	assert.equal(fallbackAvatar(ALICE), fallbackAvatar(ALICE));
	assert.notEqual(fallbackAvatar(ALICE), fallbackAvatar(BOB));
});

test('the pattern is drawn here and names no other site', () => {
	const svg = svgOf(fallbackAvatar(ALICE)).replace('xmlns="http://www.w3.org/2000/svg"', '');
	assert.doesNotMatch(svg, /https?:|href|<image|<script/);
});

test('the pattern is mirrored left to right and never blank', () => {
	for (const seed of [ALICE, BOB, '', 'a', 'b', 'c']) {
		const cells = new Set(
			[...svgOf(fallbackAvatar(seed)).matchAll(/<rect x="(\d)" y="(\d)" width="1"/g)].map(([, x, y]) => `${x},${y}`)
		);
		assert.ok(cells.size > 0);
		for (const cell of cells) {
			const [x, y] = cell.split(',').map(Number);
			assert.ok(cells.has(`${6 - x},${y}`), `${cell} has no mirror`);
		}
	}
});
