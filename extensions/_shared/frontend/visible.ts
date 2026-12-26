// Text someone else wrote, as a reader sees it: each character that shows as nothing, or turns the text around it, written
// out as \u{...}, so that what is read is what is there. No DOM: the tests run on node.

// The marks and embeddings of right-to-left text, the zero-width characters, the soft hyphen and the byte order mark.
const HIDDEN = new Set([0x00ad, 0x061c, 0x180e, 0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x202a, 0x202b, 0x202c, 0x202d,
	0x202e, 0x2060, 0x2061, 0x2062, 0x2063, 0x2064, 0x2066, 0x2067, 0x2068, 0x2069, 0xfeff]);

export type Shown = {
	/** Keep line breaks and tabs, as code is read. */
	lines?: boolean;
	/** Write out every character but printable ASCII too, as an address is read: a letter of another script can look
	 *  like a Latin one. */
	ascii?: boolean;
};

/** Whether the character of code point `code` is one to write out. */
function writtenOut(code: number, { lines = false, ascii = false }: Shown): boolean {
	if (lines && (code === 0x0a || code === 0x0d || code === 0x09)) return false;
	if (ascii && (code < 0x20 || code > 0x7e)) return true;
	return code < 0x20 || (code >= 0x7f && code <= 0x9f) || HIDDEN.has(code) || (code >= 0xd800 && code <= 0xdfff);
}

/**
 * `value` with every character a reader cannot see written out as \u{...}; a lone surrogate too. On one line unless
 * `lines`; with `ascii`, every character but printable ASCII as well. Anything but a string or a number gives ''.
 */
export function visibleText(value: unknown, shown: Shown = {}): string {
	if (typeof value !== 'string' && typeof value !== 'number') return '';
	let out = '';
	for (const ch of String(value)) {
		const code = ch.codePointAt(0)!;
		out += writtenOut(code, shown) ? `\\u{${code.toString(16).toUpperCase().padStart(4, '0')}}` : ch;
	}
	return out;
}
