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

describe("visibleText writes out the realm's set (core/pending.py, unsafe)", () => {
	it('writes out one character of each group', () => {
		const groups: [string, string][] = [
			['\u0007', 'a control'],
			['\u200B', 'a format character'],
			['\u{E0041}', 'a tag character'],
			['\uD800', 'a lone surrogate'],
			['\uE000', 'a private use character'],
			['\u0378', 'an unassigned code point'],
			['\u2028', 'the line separator'],
			['\u2029', 'the paragraph separator'],
			['\u3164', 'a Hangul filler'],
			['\uFE0F', 'a variation selector'],
			['\u{E0100}', 'a variation selector past U+FFFF'],
			['\u034F', 'the combining grapheme joiner'],
			['\u17B4', 'a Khmer inherent vowel'],
			['\u180B', 'a Mongolian free variation selector'],
			['\uFFA0', 'the halfwidth Hangul filler'],
		];
		for (const [ch, what] of groups) {
			const code = ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0');
			assert.equal(visibleText(`a${ch}b`), `a\\u{${code}}b`, what);
			assert.equal(visibleText(`a${ch}b`, { lines: true }), `a\\u{${code}}b`, what);
		}
	});

	it('leaves accented and Chinese text, and every space, as they are', () => {
		for (const text of ['Ångström, café, niño, Ærøskøbing', '瓦伦西亚官方公报 第3期', 'a\u00A0b\u3000c\u2009d e']) {
			assert.equal(visibleText(text), text);
		}
		assert.equal(visibleText('a\nb\tc\r', { lines: true }), 'a\nb\tc\r');
	});
});
