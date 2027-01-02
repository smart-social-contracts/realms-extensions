// Next to each token, the vault links its website, ledger and index. The real page on a small fake realm.
import { flushSync, mount, unmount } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';
import Vault from './Vault.svelte';

const TEST = 'aaaaa-aaaaa-aaaaa-aaaaa-cai';
const COIN = 'bbbbb-bbbbb-bbbbb-bbbbb-cai';
const COIN_INDEX = 'ccccc-ccccc-ccccc-ccccc-cai';
const DASHBOARD = 'https://dashboard.internetcomputer.org/canister/';

let page: ReturnType<typeof mount>;

afterEach(async () => {
	await unmount(page);
	document.body.replaceChildren();
	vi.unstubAllGlobals();
});

/** Opens the vault of a realm with `tokens`, whose host offers `catalog`; gives each token's links as [words, address]. */
async function links(tokens: object[], catalog: object[]) {
	window.matchMedia ??= (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as any;
	const replies: Record<string, object> = {
		status: { canister: 'ddddd-ddddd-ddddd-ddddd-cai' },
		token_catalog: { tokens: catalog },
		treasury_view: { tokens, funds: { ROOT: {} } },
	};
	const read = async (name: string) => ({ ok: true, ...replies[name] });
	page = mount(Vault, { target: document.body, props: { ctx: { read, run: read } } });
	await vi.waitFor(() => expect(document.body.textContent).toContain('Booked balance'));
	return [...document.querySelectorAll('[data-testid="token-links"]')].map((row) =>
		[...row.querySelectorAll('a')].map((a) => [a.textContent, a.href]),
	);
}

test('a token shows the links it has, in a new tab, and none it lacks', async () => {
	const shown = await links(
		[{ id: 'TEST', ledger: TEST }, { id: 'COIN', ledger: COIN, indexer: COIN_INDEX }, { id: 'POINTS', ledger: '' }],
		[{ symbol: 'TEST', ledger: TEST, page: 'https://test.money' }, { symbol: 'COIN', ledger: COIN }],
	);
	expect(shown).toEqual([
		[['Website ↗', 'https://test.money/'], ['Ledger ↗', DASHBOARD + TEST]],
		[['Ledger ↗', DASHBOARD + COIN], ['Index ↗', DASHBOARD + COIN_INDEX]],
	]);
	for (const a of document.querySelectorAll('[data-testid="token-links"] a')) {
		expect([a.getAttribute('target'), a.getAttribute('rel')]).toEqual(['_blank', 'noopener noreferrer']);
	}
	const details = document.querySelector('details')!.textContent;
	expect([details?.includes(TEST), details?.includes('Decimals')]).toEqual([false, true]);
});

test('a website that is no https address is not linked, nor the one of a token on another ledger', async () => {
	const catalog = [{ symbol: 'TEST', ledger: TEST, page: 'javascript:alert(1)' }, { symbol: 'MINE', ledger: TEST, page: '' }];
	expect(await links([{ id: 'TEST', ledger: TEST, indexer: TEST }], catalog)).toEqual([[['Ledger ↗', DASHBOARD + TEST]]]);
	await unmount(page);
	document.body.replaceChildren();
	const offered = [{ symbol: 'TEST', ledger: TEST, page: 'https://test.money' }];
	expect(await links([{ id: 'TEST', ledger: COIN }], offered)).toEqual([[['Ledger ↗', DASHBOARD + COIN]]]);
});

test('the ID of a canister is copied, and the button says so for a moment', async () => {
	const writeText = vi.fn(async () => {});
	vi.stubGlobal('navigator', { clipboard: { writeText } });
	await links([{ id: 'TEST', ledger: TEST }], []);
	const button = document.querySelector<HTMLButtonElement>('[aria-label="Copy the Ledger canister ID"]')!;
	vi.useFakeTimers();
	button.click();
	await vi.advanceTimersByTimeAsync(0);
	flushSync();
	expect([writeText.mock.calls, button.textContent?.trim()]).toEqual([[[TEST]], 'Copied!']);
	await vi.advanceTimersByTimeAsync(2000);
	flushSync();
	expect(button.textContent?.trim()).toBe('Copy');
	vi.useRealTimers();
});
