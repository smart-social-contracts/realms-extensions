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

test('a member gets the same orb every time, and another member another', () => {
	assert.equal(fallbackAvatar(ALICE), fallbackAvatar(ALICE));
	assert.notEqual(fallbackAvatar(ALICE), fallbackAvatar(BOB));
});

test('the orb is drawn here: an SVG that names no other site and runs nothing', () => {
	for (const seed of [ALICE, BOB, '']) {
		const svg = svgOf(fallbackAvatar(seed)).replace('xmlns="http://www.w3.org/2000/svg"', '');
		assert.doesNotMatch(svg, /https?:|href|<image|<script|<foreignObject|\son[a-z]+=/i);
		for (const colour of svg.match(/(?:stop-color|fill)="#[^"]*"/g) ?? []) {
			assert.match(colour, /="#(?:[0-9a-f]{3}|[0-9a-f]{6})"$/);
		}
	}
});

test('the satellite sits at the end of the orbit', () => {
	for (const seed of [ALICE, BOB, 'a', 'b', 'c']) {
		const [, x, y] = svgOf(fallbackAvatar(seed)).match(/translate\(([\d.-]+) ([\d.-]+)\)/)!.map(Number);
		assert.ok(Math.abs(Math.hypot(x - 50, y - 50) - 38) < 0.5);
	}
});
