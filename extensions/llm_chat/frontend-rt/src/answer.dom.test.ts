// An assistant's answer on this page is drawn by ChatMarkdown with the page's classes: it looks as it did, and what the
// model writes stays text.
import { readFileSync } from 'node:fs';
import { flushSync, mount, unmount } from 'svelte';
import { afterEach, expect, test } from 'vitest';
import ChatMarkdown from '../../../_shared/frontend-rt/ChatMarkdown.svelte';
import { ANSWER_CLASSES } from './answer';

let shown: ReturnType<typeof mount>[] = [];

afterEach(() => {
	shown.forEach((component) => unmount(component));
	shown = [];
	document.body.replaceChildren();
});

function answer(text: string): HTMLElement {
	const target = document.body.appendChild(document.createElement('div'));
	shown.push(mount(ChatMarkdown, { target, props: { text, classes: ANSWER_CLASSES } }));
	flushSync();
	return target;
}

const ALLOWED_ATTRIBUTES = ['class', 'href', 'target', 'rel'];

test('an answer shows its headings, list items, code, emphasis and links with the page classes', () => {
	const target = answer(
		['## Your realms', 'You have **2 realms** and *one* draft:', '- see [its page](https://gos.earth/r/syntropia)',
			'1. Click `Join`', '```', 'a = 1', '```'].join('\n'),
	);
	expect(target.querySelector('h2')?.className).toBe(ANSWER_CLASSES.h2);
	expect(target.querySelector('h2')?.textContent).toBe('Your realms');
	expect(target.querySelector('strong')?.textContent).toBe('2 realms');
	expect(target.querySelector('em')?.textContent).toBe('one');
	const [bullet, numbered] = target.querySelectorAll('li');
	expect([bullet.className, numbered.className]).toEqual([ANSWER_CLASSES.li, ANSWER_CLASSES['li-num']]);
	const link = target.querySelector('a') as HTMLAnchorElement;
	expect([link.href, link.textContent, link.className, link.target, link.rel]).toEqual([
		'https://gos.earth/r/syntropia', 'its page', ANSWER_CLASSES.link, '_blank', 'noopener noreferrer nofollow',
	]);
	expect(numbered.querySelector('code')?.className).toBe(ANSWER_CLASSES.code);
	expect(target.querySelector('pre')?.className).toBe(ANSWER_CLASSES.pre);
	expect(target.querySelector('pre code')?.textContent).toBe('\na = 1\n');
	expect(target.querySelectorAll('br').length).toBe(4); // one at each newline before the code block
});

test('markup and addresses that are not https in an answer stay text', () => {
	const text = '<img src=x onerror="f()"> **<script>g()</script>** [here](javascript:void(0)) `<b>x</b>` <a href="https://x.example">y</a>';
	const target = answer(text);
	expect(target.querySelectorAll('img, script, b, a').length).toBe(0);
	expect(target.textContent).toBe('<img src=x onerror="f()"> <script>g()</script> here <b>x</b> <a href="https://x.example">y</a>');
	for (const element of target.querySelectorAll('*')) {
		for (const attribute of element.attributes) expect(ALLOWED_ATTRIBUTES).toContain(attribute.name);
	}
});

test('the page draws answers with ChatMarkdown, and puts no text of an answer into HTML', () => {
	const page = readFileSync('src/LlmChat.svelte', 'utf8'); // vitest runs in the page's folder
	expect(page).toContain('<ChatMarkdown text={message.text} classes={ANSWER_CLASSES} />');
	expect(page).not.toContain('{@html');
});
