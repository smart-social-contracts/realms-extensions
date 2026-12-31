/**
 * The small markdown of chat answers and documents, read into pieces that `_shared/frontend-rt/ChatMarkdown.svelte`
 * and `DocMarkdown.svelte` draw (the portal's assistant-markdown.js, gos-as-a-service). Nothing here is HTML:
 * everything a member or a model writes reaches the page as text, and a link keeps its target only when that target
 * is an `https:` address.
 *
 * Spans, the inline pieces: { type: 'text' | 'code', text }, { type: 'strong' | 'em', spans },
 * { type: 'link', href, spans }.
 */

export type Span =
	| { type: 'text' | 'code'; text: string }
	| { type: 'strong' | 'em'; spans: Span[] }
	| { type: 'link'; href: string; spans: Span[] };

/** A chat answer's blocks, in the order the page shows them (member_dashboard's notifications). */
export type ChatBlock =
	| { type: 'break' } // a line break (two for a blank line)
	| { type: 'pre'; text: string } // a ``` fenced block, shown as written
	| { type: 'h1' | 'h2' | 'h3' | 'li' | 'li-num' | 'line'; spans: Span[] };

/** A document's blocks (department_docs): paragraphs, lists and quotes gather their lines. */
export type DocBlock =
	| { type: 'pre'; text: string }
	| { type: 'hr' }
	| { type: 'h1' | 'h2' | 'h3' | 'p'; spans: Span[] }
	| { type: 'quote'; lines: Span[][] }
	| { type: 'ul' | 'ol'; items: Span[][] };

/** The class of each kind of piece, as the page that draws them gives it. */
export type MarkdownClasses = Partial<Record<string, string>>;

/**
 * The href for a link the page shows but did not write, or null when it is not an `https:` address. Relative and
 * other schemes (`javascript:`, `data:`, `http:` …) are refused: the caller then shows the words alone.
 */
export function httpsHref(target: unknown): string | null {
	if (typeof target !== 'string') return null;
	try {
		const url = new URL(target);
		return url.protocol === 'https:' ? url.href : null;
	} catch {
		return null;
	}
}

/**
 * At one position, the first alternative wins: code, then a link, then bold, then italics. A link's words hold no
 * square bracket, and its address no space and at most one pair of round brackets (as Wikipedia's do): a link that
 * does not close is given up at the next bracket, so the time to read a line grows with its length.
 */
const INLINE = /`([^`]+)`|\[([^[\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)|\*\*(.+?)\*\*|\*(.+?)\*/g;

export function inlineSpans(text: string): Span[] {
	const spans: Span[] = [];
	let last = 0;
	for (const match of text.matchAll(INLINE)) {
		const at = match.index ?? 0;
		if (at > last) spans.push({ type: 'text', text: text.slice(last, at) });
		const [, code, label, target, strong, em] = match;
		if (code !== undefined) {
			spans.push({ type: 'code', text: code });
		} else if (label !== undefined) {
			const href = httpsHref(target);
			if (href) spans.push({ type: 'link', href, spans: inlineSpans(label) });
			else spans.push(...inlineSpans(label));
		} else if (strong !== undefined) {
			spans.push({ type: 'strong', spans: inlineSpans(strong) });
		} else {
			spans.push({ type: 'em', spans: inlineSpans(em) });
		}
		last = at + match[0].length;
	}
	if (last < text.length) spans.push({ type: 'text', text: text.slice(last) });
	return spans;
}

/** The text between code fences, and each fence's content, in order. */
function fenced(text: string, fence: RegExp): Array<{ code: boolean; text: string; first: boolean }> {
	const parts: Array<{ code: boolean; text: string; first: boolean }> = [];
	let last = 0;
	for (const match of text.matchAll(fence)) {
		const at = match.index ?? 0;
		parts.push({ code: false, text: text.slice(last, at), first: last === 0 });
		parts.push({ code: true, text: match[1], first: false });
		last = at + match[0].length;
	}
	parts.push({ code: false, text: text.slice(last), first: last === 0 });
	return parts;
}

// ---------------------------------------------------------------------------
// Chat answers
// ---------------------------------------------------------------------------

const CHAT_FENCE = /```([^`]*?)```/g;
const CHAT_LINES: Array<[RegExp, 'h1' | 'h2' | 'h3' | 'li' | 'li-num']> = [
	[/^### (.+)$/, 'h3'],
	[/^## (.+)$/, 'h2'],
	[/^# (.+)$/, 'h1'],
	[/^- (.+)$/, 'li'],
	[/^\d+\. (.+)$/, 'li-num'],
];
const BREAK: ChatBlock = Object.freeze({ type: 'break' }) as ChatBlock;

export function parseChatMarkdown(text: string | null | undefined): ChatBlock[] {
	if (!text) return [];
	const blocks: ChatBlock[] = [];
	for (const part of fenced(text, CHAT_FENCE)) {
		if (part.code) blocks.push({ type: 'pre', text: part.text });
		else blocks.push(...chatLines(part.text, part.first));
	}
	return blocks;
}

/** A stretch of text between code fences; its first line starts a line only at the start of the answer. */
function chatLines(part: string, startsLine: boolean): ChatBlock[] {
	const blocks: ChatBlock[] = [];
	// Even indexes are lines, odd ones the newlines between them.
	part.split(/(\n+)/).forEach((piece, i) => {
		if (i % 2 === 1) {
			blocks.push(BREAK);
			if (piece.length > 1) blocks.push(BREAK);
		} else if (piece) {
			blocks.push(chatLine(piece, startsLine || i > 0));
		}
	});
	return blocks;
}

function chatLine(line: string, startsLine: boolean): ChatBlock {
	if (startsLine) {
		for (const [pattern, type] of CHAT_LINES) {
			const match = line.match(pattern);
			if (match) return { type, spans: inlineSpans(match[1]) };
		}
	}
	return { type: 'line', spans: inlineSpans(line) };
}

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

const DOC_FENCE = /```([\s\S]*?)```/g;
const RULE = (line: string) => /^---+$/.test(line.trim()) || /^\*\*\*+$/.test(line.trim());
const HEADING = /^(#{1,3})\s+(.+)$/;
const QUOTE = /^>\s?/;
const BULLET = /^[-*]\s+(.+)$/;
const NUMBERED = /^\d+\.\s+(.+)$/;
const STARTS_BLOCK = (line: string) =>
	/^(#{1,3})\s/.test(line) || QUOTE.test(line) || /^[-*]\s/.test(line) || /^\d+\.\s/.test(line) || RULE(line);

export function parseDocMarkdown(text: string | null | undefined): DocBlock[] {
	if (!text) return [];
	const blocks: DocBlock[] = [];
	for (const part of fenced(text, DOC_FENCE)) {
		if (part.code) blocks.push({ type: 'pre', text: part.text });
		else blocks.push(...docLines(part.text.split('\n')));
	}
	return blocks;
}

function docLines(lines: string[]): DocBlock[] {
	const out: DocBlock[] = [];
	let i = 0;
	const gather = (pattern: RegExp, take: (line: string) => string) => {
		const got: Span[][] = [];
		while (i < lines.length && pattern.test(lines[i])) got.push(inlineSpans(take(lines[i++])));
		return got;
	};
	while (i < lines.length) {
		const line = lines[i];
		const heading = line.match(HEADING);
		if (RULE(line)) {
			out.push({ type: 'hr' });
			i++;
		} else if (heading) {
			out.push({ type: `h${heading[1].length}` as 'h1' | 'h2' | 'h3', spans: inlineSpans(heading[2]) });
			i++;
		} else if (QUOTE.test(line)) {
			out.push({ type: 'quote', lines: gather(QUOTE, (l) => l.replace(QUOTE, '')) });
		} else if (BULLET.test(line)) {
			out.push({ type: 'ul', items: gather(BULLET, (l) => (l.match(BULLET) as RegExpMatchArray)[1]) });
		} else if (NUMBERED.test(line)) {
			out.push({ type: 'ol', items: gather(NUMBERED, (l) => (l.match(NUMBERED) as RegExpMatchArray)[1]) });
		} else if (line.trim() === '') {
			i++;
		} else {
			const paragraph: string[] = [];
			while (i < lines.length && lines[i].trim() !== '' && (paragraph.length === 0 || !STARTS_BLOCK(lines[i]))) {
				paragraph.push(lines[i++]);
			}
			out.push({ type: 'p', spans: inlineSpans(paragraph.join(' ')) });
		}
	}
	return out;
}
