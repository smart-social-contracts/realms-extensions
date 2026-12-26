import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { coverCss, coverUrl } from './cover.ts';

describe('coverUrl', () => {
	it('draws an https address, a path of the realm site and a raster data URL', () => {
		assert.equal(coverUrl(' https://img.example/cover.jpg '), 'https://img.example/cover.jpg');
		assert.equal(coverUrl('/custom/background.png'), '/custom/background.png');
		assert.equal(coverUrl('data:image/png;base64,iVBORw0KGgo='), 'data:image/png;base64,iVBORw0KGgo=');
	});

	it('draws nothing that could close the CSS url or reach elsewhere', () => {
		for (const bad of [
			"https://img.example/a.png');position:fixed;inset:0;background:red;('",
			'https://img.example/a.png"),url("x',
			'https://img.example/a b.png',
			'http://img.example/cover.jpg',
			'//img.example/cover.jpg',
			'javascript:alert(1)',
			'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
			'data:image/png;base64,abc"def',
			'',
			42,
		]) {
			assert.equal(coverUrl(bad), '', String(bad));
		}
	});
});

describe('coverCss', () => {
	it('quotes the cover as a CSS string', () => {
		assert.equal(coverCss('/custom/background.png'), 'url("/custom/background.png")');
	});
});

describe('the page', () => {
	it('sets the hero background through the style directive, not inside a style attribute', () => {
		const source = readFileSync(new URL('./PublicDashboard.svelte', import.meta.url), 'utf8');
		assert.doesNotMatch(source, /background-image:\s*url\('\{/);
		assert.match(source, /style:background-image=\{coverCss\(heroCover\)\}/);
	});
});
