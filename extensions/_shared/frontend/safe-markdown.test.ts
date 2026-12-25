import assert from 'node:assert/strict';
import { test } from 'node:test';
import { httpsHref, parseChatMarkdown, parseDocMarkdown } from './safe-markdown.ts';

const text = (t: string) => ({ type: 'text', text: t });
const line = (...spans: unknown[]) => ({ type: 'line', spans });

test('a link keeps its target only when it is an https: address', () => {
	assert.equal(httpsHref('https://gos.earth/r/syntropia'), 'https://gos.earth/r/syntropia');
	assert.equal(httpsHref('https://gos.earth/a?b=1&c="2"'), 'https://gos.earth/a?b=1&c=%222%22');
	for (const target of [
		'javascript:void(0)',
		' JaVaScRiPt:void(0)',
		'java\tscript:void(0)',
		'data:text/html,<b>x</b>',
		'vbscript:msgbox(1)',
		'http://gos.earth',
		'/r/syntropia',
		'//elsewhere.example',
		'x" title="y',
		42,
		null,
	]) {
		assert.equal(httpsHref(target), null, String(target));
	}
});

test('a link to anything but https: shows its words alone', () => {
	assert.deepEqual(parseChatMarkdown('see [the ballot](javascript:void(0)) now'), [
		line(text('see '), text('the ballot'), text(' now')),
	]);
	assert.deepEqual(parseChatMarkdown('[**vote**](data:text/html,<b>x</b>)'), [
		line({ type: 'strong', spans: [text('vote')] }),
	]);
	// An address with a space in it is no link at all.
	assert.deepEqual(parseChatMarkdown('[**vote**](x" title="y)'), [
		line(text('['), { type: 'strong', spans: [text('vote')] }, text('](x" title="y)')),
	]);
});

test('quotes and angle brackets stay text wherever they appear', () => {
	assert.deepEqual(parseChatMarkdown('<img src=x onerror="f()"> **"a" & <b>** `<i>`'), [
		line(
			text('<img src=x onerror="f()"> '),
			{ type: 'strong', spans: [text('"a" & <b>')] },
			text(' '),
			{ type: 'code', text: '<i>' },
		),
	]);
});

test('an answer reads into headings, list items, code, emphasis and https links', () => {
	const answer = [
		'## Your realms',
		'',
		'You have **2 realms** and *one* draft:',
		'- see [its page](https://staging.gos.earth/r/syntropia)',
		'1. Click **Join**',
		'```json',
		'{"slug": "syntropia"}',
		'```',
	].join('\n');
	assert.deepEqual(parseChatMarkdown(answer), [
		{ type: 'h2', spans: [text('Your realms')] },
		{ type: 'break' },
		{ type: 'break' },
		line(
			text('You have '),
			{ type: 'strong', spans: [text('2 realms')] },
			text(' and '),
			{ type: 'em', spans: [text('one')] },
			text(' draft:'),
		),
		{ type: 'break' },
		{
			type: 'li',
			spans: [text('see '), { type: 'link', href: 'https://staging.gos.earth/r/syntropia', spans: [text('its page')] }],
		},
		{ type: 'break' },
		{ type: 'li-num', spans: [text('Click '), { type: 'strong', spans: [text('Join')] }] },
		{ type: 'break' },
		{ type: 'pre', text: 'json\n{"slug": "syntropia"}\n' },
	]);
});

test('a code block is shown as written, and a heading or list marker counts only at the start of a line', () => {
	assert.deepEqual(parseChatMarkdown('```\n- **a** [b](https://x.example)\n```'), [
		{ type: 'pre', text: '\n- **a** [b](https://x.example)\n' },
	]);
	assert.deepEqual(parseChatMarkdown('a - b # c'), [line(text('a - b # c'))]);
	assert.deepEqual(parseChatMarkdown('```x```- b'), [{ type: 'pre', text: 'x' }, line(text('- b'))]);
	assert.deepEqual(parseChatMarkdown(''), []);
	assert.deepEqual(parseChatMarkdown(undefined), []);
});

test('a link may hold bold or code in its words, and one pair of brackets in its address', () => {
	assert.deepEqual(parseChatMarkdown('[Commons](https://en.wikipedia.org/wiki/Commons_(disambiguation)).'), [
		line({ type: 'link', href: 'https://en.wikipedia.org/wiki/Commons_(disambiguation)', spans: [text('Commons')] }, text('.')),
	]);
});

test('a document reads into headings, rules, quotes, lists, paragraphs and code', () => {
	const doc = [
		'# Budget 2027',
		'',
		'The **treasury** holds',
		'three accounts.',
		'---',
		'> Approved by the council',
		'> on 3 March',
		'- one',
		'* two [notes](https://gos.earth/n)',
		'1. first',
		'2. second',
		'```',
		'total = 3 * 4',
		'```',
		'After [it](http://gos.earth).',
	].join('\n');
	assert.deepEqual(parseDocMarkdown(doc), [
		{ type: 'h1', spans: [text('Budget 2027')] },
		{ type: 'p', spans: [text('The '), { type: 'strong', spans: [text('treasury')] }, text(' holds three accounts.')] },
		{ type: 'hr' },
		{ type: 'quote', lines: [[text('Approved by the council')], [text('on 3 March')]] },
		{
			type: 'ul',
			items: [[text('one')], [text('two '), { type: 'link', href: 'https://gos.earth/n', spans: [text('notes')] }]],
		},
		{ type: 'ol', items: [[text('first')], [text('second')]] },
		{ type: 'pre', text: '\ntotal = 3 * 4\n' },
		{ type: 'p', spans: [text('After '), text('it'), text('.')] },
	]);
});

test('in a document, markup and addresses that are not https stay text', () => {
	assert.deepEqual(parseDocMarkdown('<script>x()</script> [a](javascript:void(0)) "q" &amp;'), [
		{ type: 'p', spans: [text('<script>x()</script> '), text('a'), text(' "q" &amp;')] },
	]);
	assert.deepEqual(parseDocMarkdown('## <img src=x onerror=f()>'), [
		{ type: 'h2', spans: [text('<img src=x onerror=f()>')] },
	]);
});

test('reading takes time in proportion to the length, even where nothing closes', () => {
	for (const opener of ['[', '[a](', '[a](b', '**a', '*', '`', '```', '> ', '- ']) {
		const input = opener.repeat(20_000 / opener.length + 1).slice(0, 20_000);
		const started = performance.now();
		parseChatMarkdown(input);
		parseDocMarkdown(input);
		const took = performance.now() - started;
		assert.ok(took < 500, `${JSON.stringify(opener)} x 20,000 characters took ${Math.round(took)} ms`);
	}
});
