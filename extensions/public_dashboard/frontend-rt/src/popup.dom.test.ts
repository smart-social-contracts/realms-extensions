// A zone's popup on the map is built as elements: the name and description members wrote stay text, and the page hands
// Leaflet the element, not an HTML string.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { zonePopup } from './popup';

test('the popup shows the name in bold, then the description', () => {
	const box = zonePopup(document, 'Old town', 'Narrow streets');
	expect(box.querySelector('strong')?.textContent).toBe('Old town');
	expect(box.querySelectorAll('br').length).toBe(1);
	expect(box.textContent).toBe('Old townNarrow streets');
	expect(zonePopup(document, 'Old town', '').querySelectorAll('br').length).toBe(0);
});

test('markup in a name or description stays text', () => {
	const box = zonePopup(document, '<img src=x onerror="f()">', '<a href="https://x.example">here</a><script>g()</script>');
	expect(box.querySelectorAll('img, a, script').length).toBe(0);
	expect(box.querySelector('strong')?.textContent).toBe('<img src=x onerror="f()">');
	expect(box.textContent).toBe('<img src=x onerror="f()"><a href="https://x.example">here</a><script>g()</script>');
});

test('the page gives Leaflet the popup element', () => {
	const page = readFileSync('src/PublicDashboard.svelte', 'utf8'); // vitest runs in the page's folder
	expect(page).toContain('marker.bindPopup(zonePopup(document, name, desc));');
	expect(page).not.toMatch(/bindPopup\(`|\{@html|innerHTML/);
});
