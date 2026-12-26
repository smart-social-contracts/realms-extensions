import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { visibleText } from './visible.ts';

describe('visibleText', () => {
	it('writes out the characters that turn text around or show as nothing', () => {
		assert.equal(visibleText('https://a.example/\u202Egnp.exe'), 'https://a.example/\\u{202E}gnp.exe');
		assert.equal(visibleText('he\u200Bllo\u2066x\u2069'), 'he\\u{200B}llo\\u{2066}x\\u{2069}');
		assert.equal(visibleText('\uFEFFbom'), '\\u{FEFF}bom');
		assert.equal(visibleText('lone \uD800 half'), 'lone \\u{D800} half');
	});

	it('keeps line breaks and tabs where code is read, and writes them out on one line', () => {
		assert.equal(visibleText('a\n\tb', { lines: true }), 'a\n\tb');
		assert.equal(visibleText('a\nb'), 'a\\u{000A}b');
		assert.equal(visibleText('x = 1 # \u202E', { lines: true }), 'x = 1 # \\u{202E}');
	});

	it('leaves visible text as it is, and shows nothing for what is no text', () => {
		assert.equal(visibleText('Agora 1.0.0 — ciudad'), 'Agora 1.0.0 — ciudad');
		assert.equal(visibleText('\u{1F600}'), '\u{1F600}');
		assert.equal(visibleText(7), '7');
		assert.equal(visibleText(null), '');
		assert.equal(visibleText({ toString: () => 'x' }), '');
	});
});

describe('visibleText of an address', () => {
	it('writes out every character but printable ASCII, so a letter of another script shows as one', () => {
		assert.equal(visibleText('https://p\u0430ypal.example/x', { ascii: true }), 'https://p\\u{0430}ypal.example/x');
		assert.equal(visibleText('https://café.example', { ascii: true }), 'https://caf\\u{00E9}.example');
		assert.equal(visibleText('https://a.example/?q=1&r=~', { ascii: true }), 'https://a.example/?q=1&r=~');
	});
});
