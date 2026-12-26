// Text someone else wrote, as a reader sees it: each character that shows as nothing, or turns the text around it, written
// out as \u{...}, so that what is read is what is there. The set is the realm's own. No DOM: the tests run on node.

// What the realm writes out of a text it shows (realms-gos core/pending.py, unsafe): every character of category C*
// (control, format such as the bidi controls and the tag characters, surrogate, private use, unassigned), the line and
// paragraph separators, and the printable characters that render as nothing (HIDDEN). Every other space stays.
const UNSEEN = /[\p{C}\p{Zl}\p{Zp}]/u;
const HIDDEN = new Set([0x034f, 0x115f, 0x1160, 0x17b4, 0x17b5, 0x180b, 0x180c, 0x180d, 0x180e, 0x180f, 0x3164, 0xffa0]);
const hidden = (code: number) =>
	HIDDEN.has(code) || (code >= 0xfe00 && code <= 0xfe0f) || (code >= 0xe0100 && code <= 0xe01ef);

export type Shown = {
	/** Keep line breaks and tabs, as code is read. */
	lines?: boolean;
	/** Write out every character but printable ASCII too, as an address is read: a letter of another script can look
	 *  like a Latin one. */
	ascii?: boolean;
};

/** Whether the character `ch`, of code point `code`, is one to write out. */
function writtenOut(ch: string, code: number, { lines = false, ascii = false }: Shown): boolean {
	if (lines && (code === 0x0a || code === 0x0d || code === 0x09)) return false;
	if (ascii && (code < 0x20 || code > 0x7e)) return true;
	return UNSEEN.test(ch) || hidden(code);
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
		out += writtenOut(ch, code, shown) ? `\\u{${code.toString(16).toUpperCase().padStart(4, '0')}}` : ch;
	}
	return out;
}
