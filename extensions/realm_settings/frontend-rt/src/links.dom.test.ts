// On the Treasury tab each token's card links its website, ledger and index. The real page on a small fake realm.
import { flushSync, mount, unmount } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';
import RealmSettings from './RealmSettings.svelte';

const id = (letter: string) => [1, 2, 3, 4].map(() => letter.repeat(5)).join('-') + '-cai';
const DASHBOARD = 'https://dashboard.internetcomputer.org/canister/';
const CATALOG = [
	{ symbol: 'TEST', name: 'Test money', ledger: id('a'), monetary: false, page: 'https://test.money' },
	{ symbol: 'ckUSDC', ledger: id('b'), indexer: id('c'), monetary: true, available: false },
];

let page: ReturnType<typeof mount>;

afterEach(async () => {
	await unmount(page);
	document.body.replaceChildren();
});

/** Opens the Treasury tab of a realm whose currency is `symbol` on `ledger`. */
async function openTreasury(symbol: string, ledger: string, registered: object[] = []) {
	const realm = { status: 'setup', accounting_currency: symbol, token_canister_id: ledger };
	const replies: Record<string, object> = {
		realm_export: { rows: [realm] },
		realm_info: { realm },
		token_catalog: { tokens: CATALOG },
		treasury_view: { tokens: registered },
	};
	const read = async (name: string) => (replies[name] ? { ok: true, ...replies[name] } : { ok: false, error: 'not here' });
	page = mount(RealmSettings, { target: document.body, props: { ctx: { read, run: read } } });
	[...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Treasury')!.click();
	await vi.waitFor(() => expect(radio('TEST')).toBeTruthy());
}

const radio = (value: string) => document.querySelector<HTMLInputElement>(`input[name="rs-token-choice"][value="${value}"]`)!;
const card = (value: string) => radio(value).closest('div.rounded-lg')!;
const links = (value: string) => [...card(value).querySelectorAll('a')].map((a) => [a.textContent, a.href]);

test('each card links what its token has, also where it cannot be chosen', async () => {
	await openTreasury('TEST', id('a'));
	expect(links('TEST')).toEqual([['Website ↗', 'https://test.money/'], ['Ledger ↗', DASHBOARD + id('a')]]);
	expect(radio('ckUSDC').disabled).toBe(true);
	expect(links('ckUSDC')).toEqual([['Ledger ↗', DASHBOARD + id('b')], ['Index ↗', DASHBOARD + id('c')]]);
	expect(links('custom')).toEqual([]);
});

test('a custom token links its ledger once the ID is valid, and the index the realm knows', async () => {
	await openTreasury('MINE', id('d'), [{ id: 'MINE', ledger: id('d'), indexer: id('e') }]);
	expect(links('custom')).toEqual([['Ledger ↗', DASHBOARD + id('d')], ['Index ↗', DASHBOARD + id('e')]]);
	const field = document.querySelector<HTMLInputElement>('#rs-token-ledger')!;
	for (const [typed, shown] of [['fffff-ff', []], [id('f'), [['Ledger ↗', DASHBOARD + id('f')]]]] as const) {
		field.value = typed;
		field.dispatchEvent(new Event('input', { bubbles: true }));
		flushSync();
		expect(links('custom')).toEqual(shown);
	}
});

test('a click on a link does not choose its token', async () => {
	await openTreasury('MINE', id('d'));
	const link = card('TEST').querySelector('a')!;
	link.addEventListener('click', (event) => event.preventDefault());
	link.click();
	flushSync();
	expect([radio('TEST').checked, radio('custom').checked]).toEqual([false, true]);
	radio('TEST').click();
	flushSync();
	expect(radio('TEST').checked).toBe(true);
});
