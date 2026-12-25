import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LISTING_PAGES_MAX, RegistryListingError, compareCodePoints, listAllPages } from './registry-listing.ts';

type Page = { items: { ext_id: string }[]; next?: string };

/** A registry's listing served a page at a time: ``pages`` maps the ``after`` asked for to the page and its header. */
function served(pages: Record<string, Page>) {
	const asked: string[] = [];
	const get = (async (url: string) => {
		const after = new URL(url).searchParams.get('after') ?? '';
		asked.push(after);
		const page = pages[after];
		if (!page) return new Response('no such page', { status: 404 });
		const headers: Record<string, string> = {};
		if (page.next !== undefined) headers['X-Next-After'] = encodeURIComponent(page.next);
		return new Response(JSON.stringify(page.items), { status: 200, headers });
	}) as typeof fetch;
	return { get, asked };
}

const ids = (items: { ext_id: string }[]) => items.map((i) => i.ext_id);

describe('a file registry listing read to its end', () => {
	it('reads a registry that lists in one page, as today\'s does: no X-Next-After', async () => {
		const { get, asked } = served({ '': { items: [{ ext_id: 'a' }, { ext_id: 'b' }] } });
		assert.deepEqual(ids(await listAllPages('https://reg', '/api/extensions', undefined, get)), ['a', 'b']);
		assert.deepEqual(asked, ['']);
	});

	it('follows X-Next-After to the last page, an id that needs percent-encoding among them', async () => {
		const { get, asked } = served({
			'': { items: [{ ext_id: 'a' }, { ext_id: 'b c' }], next: 'b c' },
			'b c': { items: [{ ext_id: 'b/d' }], next: 'b/d' },
			'b/d': { items: [{ ext_id: 'z' }] }
		});
		assert.deepEqual(ids(await listAllPages('https://reg', '/api/codices', undefined, get)), ['a', 'b c', 'b/d', 'z']);
		assert.deepEqual(asked, ['', 'b c', 'b/d']);
	});

	it('ends with an error when the next page does not move past the one before', async () => {
		const { get } = served({ '': { items: [{ ext_id: 'a' }], next: 'a' }, a: { items: [{ ext_id: 'b' }], next: 'a' } });
		await assert.rejects(listAllPages('https://reg', '/api/extensions', undefined, get), (e: unknown) =>
			e instanceof RegistryListingError && /does not move past "a"/.test(e.message));
	});

	it('stops at the cap and says so: a listing that never ends holds up no page', async () => {
		let calls = 0;
		const endless = (async (url: string) => {
			calls++;
			const next = String(Number(new URL(url).searchParams.get('after') ?? '0') + 1).padStart(6, '0');
			return new Response(JSON.stringify([{ ext_id: next }]), { headers: { 'X-Next-After': next } });
		}) as typeof fetch;
		await assert.rejects(listAllPages('https://reg', '/api/extensions', undefined, endless), (e: unknown) =>
			e instanceof RegistryListingError && new RegExp(`runs past ${LISTING_PAGES_MAX} pages`).test(e.message));
		assert.equal(calls, LISTING_PAGES_MAX);
	});

	it('orders ids by code point, as the registry sorts them: U+FF5E before U+1F600, which UTF-16 orders the other way', async () => {
		const tilde = '\uff5e';
		const smile = '\u{1f600}';
		assert.equal(smile < tilde, true); // UTF-16 units: the surrogate pair 0xD83D 0xDE00 comes first
		assert.ok(compareCodePoints(tilde, smile) < 0);
		assert.ok(compareCodePoints('ab', 'a') > 0);
		assert.equal(compareCodePoints(smile, smile), 0);
		const pages: Record<string, Page> = {
			'': { items: [{ ext_id: 'a' }], next: 'a' },
			a: { items: [{ ext_id: tilde }], next: tilde },
			[tilde]: { items: [{ ext_id: smile }] }
		};
		assert.deepEqual(ids(await listAllPages('https://reg', '/api/extensions', undefined, served(pages).get)), ['a', tilde, smile]);
		const { get, asked } = served(pages);
		assert.deepEqual(ids(await listAllPages('https://reg', '/api/extensions', smile, get)), ['a', tilde, smile]);
		assert.deepEqual(asked, ['', 'a', tilde]); // until U+1F600 stops no earlier than its page
	});

	it('with until, reads no page past the one that passes that id', async () => {
		const { get, asked } = served({
			'': { items: [{ ext_id: 'a' }, { ext_id: 'c' }], next: 'c' },
			c: { items: [{ ext_id: 'e' }], next: 'e' },
			e: { items: [{ ext_id: 'g' }] }
		});
		assert.deepEqual(ids(await listAllPages('https://reg', '/api/extensions', 'd', get)), ['a', 'c', 'e']);
		assert.deepEqual(asked, ['', 'c']);
	});

	it('a page the registry does not serve is an error, no listing error', async () => {
		const { get } = served({});
		await assert.rejects(listAllPages('https://reg', '/api/extensions', undefined, get), (e: unknown) =>
			e instanceof Error && !(e instanceof RegistryListingError) && /HTTP 404/.test(e.message));
	});
});
