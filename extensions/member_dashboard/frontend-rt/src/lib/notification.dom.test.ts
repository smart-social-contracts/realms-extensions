// A notification's message on this page is drawn by ChatMarkdown with the page's classes: bold, links and lines as
// before, and what the sender wrote stays text.
import { readFileSync } from 'node:fs';
import { flushSync, mount, unmount } from 'svelte';
import { afterEach, expect, test } from 'vitest';
import ChatMarkdown from '../../../../_shared/frontend-rt/ChatMarkdown.svelte';
import { NOTIFICATION_CLASSES } from './notification';

let shown: ReturnType<typeof mount>[] = [];

afterEach(() => {
	shown.forEach((component) => unmount(component));
	shown = [];
	document.body.replaceChildren();
});

function message(text: string): HTMLElement {
	const target = document.body.appendChild(document.createElement('div'));
	shown.push(mount(ChatMarkdown, { target, props: { text, classes: NOTIFICATION_CLASSES } }));
	flushSync();
	return target;
}

test('a letter keeps its lines, its bold, its list and its https link', () => {
	const target = message('Dear **Ada**,\nyour application is in.\n\n- passport: verified\n- invoice: `INV-7`\nSee [your page](https://gos.earth/r/syntropia).');
	expect(target.querySelector('strong')?.textContent).toBe('Ada');
	expect(target.querySelectorAll('br').length).toBe(5);
	expect([...target.querySelectorAll('li')].map((li) => [li.className, li.textContent])).toEqual([
		[NOTIFICATION_CLASSES.li, 'passport: verified'],
		[NOTIFICATION_CLASSES.li, 'invoice: INV-7'],
	]);
	expect(target.querySelector('code')?.className).toBe(NOTIFICATION_CLASSES.code);
	const link = target.querySelector('a') as HTMLAnchorElement;
	expect([link.href, link.textContent, link.className, link.target, link.rel]).toEqual([
		'https://gos.earth/r/syntropia', 'your page', NOTIFICATION_CLASSES.link, '_blank', 'noopener noreferrer nofollow',
	]);
});

test('markup and addresses that are not https in a message stay text', () => {
	const target = message('<img src=x onerror="f()"> [open](javascript:void(0)) [b](x" title="y) <a href="https://x.example">c</a>');
	expect(target.querySelectorAll('img, a').length).toBe(0);
	expect(target.textContent).toBe('<img src=x onerror="f()"> open [b](x" title="y) <a href="https://x.example">c</a>');
	for (const element of target.querySelectorAll('*')) {
		for (const attribute of element.attributes) expect(['class', 'href', 'target', 'rel']).toContain(attribute.name);
	}
});

test('the page draws a message with ChatMarkdown, and puts no text of it into HTML', () => {
	const page = readFileSync('src/App.svelte', 'utf8'); // vitest runs in the page's folder
	expect(page.match(/<ChatMarkdown text=\{notif\.message \|\| notif\.body \|\| ''\} classes=\{NOTIFICATION_CLASSES\} \/>/g)).toHaveLength(2);
	expect(page).not.toMatch(/mdToHtml/);
	// The only HTML the page writes is its own icons.
	expect(page.match(/\{@html [^}]*\}/g)?.every((use) => use.startsWith('{@html svgIcon('))).toBe(true);
});
