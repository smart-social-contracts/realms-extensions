import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadLibrary, loadStyles, ownFile } from './own-library.ts';

const ctx = { extensionId: 'land_registry', version: '1.6.3' };
const page = globalThis as any;
let head: any[];

/** The last element the page was given either arrives, with ``sets`` run as its script, or does not. */
const arrives = (sets = () => {}) => { sets(); head.at(-1).onload(); };
const fails = () => head.at(-1).onerror();

beforeEach(() => {
	head = [];
	page.window = { location: { origin: 'https://realm.example' } };
	page.document = {
		createElement: (tag: string) => ({ tag, remove() { head = head.filter((e) => e !== this); } }),
		head: { appendChild: (element: any) => head.push(element) },
	};
});
afterEach(() => { for (const name of ['window', 'document', 'lib', 'other']) delete page[name]; });

describe('a library of the extension', () => {
	it('is a file next to its bundle, at the realm\'s own address', () => {
		assert.equal(ownFile(ctx, 'h3-js.umd.js'), 'https://realm.example/ext/land_registry/1.6.3/frontend/dist/h3-js.umd.js');
	});

	it('is asked for once, whoever asks while it is on its way', async () => {
		const both = Promise.all([loadLibrary('/once.js', 'lib'), loadLibrary('/once.js', 'lib')]);
		assert.deepEqual(head.map((e) => [e.tag, e.src]), [['script', '/once.js']]);
		arrives(() => { page.lib = 'ready'; });
		assert.deepEqual(await both, ['ready', 'ready']);
	});

	it('is not asked for when another extension has loaded it', async () => {
		page.lib = 'ready';
		assert.equal(await loadLibrary('/again.js', 'lib'), 'ready');
		assert.equal(head.length, 0);
	});

	it('that did not arrive is asked for again', async () => {
		const first = loadLibrary('/retry.js', 'lib');
		fails();
		await assert.rejects(first, /Could not load \/retry\.js/);
		assert.equal(head.length, 0);
		const second = loadLibrary('/retry.js', 'lib');
		arrives(() => { page.lib = 'ready'; });
		assert.equal(await second, 'ready');
	});

	it('that is not the file it should be is an error, not a missing library later', async () => {
		const wrong = loadLibrary('/wrong.js', 'other');
		arrives();
		await assert.rejects(wrong, /\/wrong\.js did not set other/);
	});

	it('brings its styles', async () => {
		const styles = loadStyles('/lib.css');
		assert.deepEqual(head.map((e) => [e.tag, e.rel, e.href]), [['link', 'stylesheet', '/lib.css']]);
		arrives();
		await styles;
	});
});
