// A zone's popup on the map is built as elements: what the realm's members named the zone stays text, and the page hands
// MapLibre the element, not an HTML string.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { zonePopup } from './zone-popup';

test('the popup shows the name, the kind in its colour, and the id', () => {
	const box = zonePopup(document, { id: 'seafront', name: 'Seafront', kind: 'planning' }, '#10b981');
	expect(box.textContent).toBe('SeafrontType: planningNot tied to a parcelH3: seafront');
	expect(box.querySelector('strong')?.textContent).toBe('Seafront');
	const [kind, id] = box.querySelectorAll('span');
	expect([kind.textContent, kind.style.color]).toEqual(['planning', 'rgb(16, 185, 129)']);
	expect([id.style.fontSize, id.style.color]).toEqual(['10px', 'rgb(156, 163, 175)']);
	expect(zonePopup(document, { id: 'x' }, '#000').querySelector('strong')?.textContent).toBe('Zone');
});

test('markup in a zone stays text, and a colour that is not one is not set', () => {
	const box = zonePopup(
		document,
		{ id: '<b>id</b>', name: '<img src=x onerror="f()">', kind: '<script>g()</script>' },
		'red;background:url(https://x.example/a)',
	);
	expect(box.querySelectorAll('img, script, b').length).toBe(0);
	expect(box.querySelector('strong')?.textContent).toBe('<img src=x onerror="f()">');
	expect(box.querySelectorAll('span')[0].getAttribute('style')).toBeNull();
	expect(box.querySelectorAll('span')[1].textContent).toBe('H3: <b>id</b>');
});

test('the page gives MapLibre the popup element', () => {
	const page = readFileSync('src/LandRegistry.svelte', 'utf8'); // vitest runs in the page's folder
	expect(page).toContain('.setDOMContent(zonePopup(document, zone, landColor(zone.kind)))');
	expect(page).not.toMatch(/setHTML|\{@html|innerHTML/);
});
