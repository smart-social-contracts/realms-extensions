// An open document on this page is drawn by DocMarkdown with the page's classes: it looks as it did, and what a member
// wrote stays text.
import { readFileSync } from 'node:fs';
import { flushSync, mount, unmount } from 'svelte';
import { afterEach, expect, test } from 'vitest';
import DocMarkdown from '../../../_shared/frontend-rt/DocMarkdown.svelte';
import { DOC_CLASSES } from './doc-classes';

let shown: ReturnType<typeof mount>[] = [];

afterEach(() => {
	shown.forEach((component) => unmount(component));
	shown = [];
	document.body.replaceChildren();
});

function doc(text: string): HTMLElement {
	const target = document.body.appendChild(document.createElement('div'));
	shown.push(mount(DocMarkdown, { target, props: { text, classes: DOC_CLASSES } }));
	flushSync();
	return target;
}

const ALLOWED_ATTRIBUTES = ['class', 'href', 'target', 'rel'];

test('a document shows its headings, paragraphs, rules, quotes, lists, code and links with the page classes', () => {
	const target = doc(
		['# Budget 2027', '', 'The **treasury** holds', 'three `accounts`.', '---', '> Approved', '> on 3 March',
			'- one', '* two [notes](https://gos.earth/n)', '1. first', '```', 'total = 3 * 4', '```'].join('\n'),
	);
	const tags = [...target.children].map((el) => el.tagName.toLowerCase());
	expect(tags).toEqual(['h1', 'p', 'hr', 'blockquote', 'ul', 'ol', 'pre']);
	for (const [tag, cls] of [['h1', 'h1'], ['p', 'p'], ['hr', 'hr'], ['blockquote', 'quote'], ['ul', 'ul'], ['ol', 'ol'], ['pre', 'pre']]) {
		expect(target.querySelector(tag)?.className).toBe(DOC_CLASSES[cls as keyof typeof DOC_CLASSES]);
	}
	expect(target.querySelector('p')?.textContent).toBe('The treasury holds three accounts.');
	expect(target.querySelector('p strong')?.className).toBe(DOC_CLASSES.strong);
	expect(target.querySelector('p code')?.className).toBe(DOC_CLASSES.code);
	expect(target.querySelector('blockquote')?.innerHTML.replace(/<!---->/g, '')).toBe('Approved<br>on 3 March');
	expect([...target.querySelectorAll('ul li')].map((li) => [li.className, li.textContent])).toEqual([
		[DOC_CLASSES.li, 'one'], [DOC_CLASSES.li, 'two notes'],
	]);
	const link = target.querySelector('a') as HTMLAnchorElement;
	expect([link.href, link.className, link.target, link.rel]).toEqual([
		'https://gos.earth/n', DOC_CLASSES.link, '_blank', 'noopener noreferrer nofollow',
	]);
	expect(target.querySelector('pre code')?.textContent).toBe('\ntotal = 3 * 4\n');
});

test('markup and addresses that are not https in a document stay text', () => {
	const target = doc('# <img src=x onerror="f()">\n\n<script>g()</script> [a](javascript:void(0)) [b](http://x.example) "q" &amp;');
	expect(target.querySelectorAll('img, script, a').length).toBe(0);
	expect(target.querySelector('h1')?.textContent).toBe('<img src=x onerror="f()">');
	expect(target.querySelector('p')?.textContent).toBe('<script>g()</script> a b "q" &amp;');
	for (const element of target.querySelectorAll('*')) {
		for (const attribute of element.attributes) expect(ALLOWED_ATTRIBUTES).toContain(attribute.name);
	}
});

test('the page draws an open document with DocMarkdown, and puts no text of it into HTML', () => {
	const page = readFileSync('src/DepartmentDocs.svelte', 'utf8'); // vitest runs in the page's folder
	expect(page).toContain('<DocMarkdown text={openContent.body} classes={DOC_CLASSES} />');
	expect(page).not.toContain('{@html');
});
