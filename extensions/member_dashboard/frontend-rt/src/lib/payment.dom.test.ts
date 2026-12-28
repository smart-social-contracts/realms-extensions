// The payment window of an unpaid invoice offers the realm's test money page only for an invoice in test money.
import { flushSync, mount, unmount } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';

const ctx = vi.hoisted(() => ({
	read: vi.fn(),
	run: vi.fn(),
	navigate: vi.fn(),
	notify: vi.fn(),
	openModal: vi.fn(),
	reportHeight: vi.fn(),
	destroy: vi.fn(),
	onStateChange: (tell: (state: object) => void) => tell({ principal: 'alice', theme: 'light', locale: 'en' }),
}));
vi.mock('@realmsgos/extension-bridge', () => ({ createExtensionClient: async () => ctx }));
vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));

import App from '../App.svelte';
import { capabilities } from '../../../manifest.json';

let page: ReturnType<typeof mount>;
afterEach(() => {
	unmount(page);
	document.body.replaceChildren();
});

const button = (text: string) => [...document.querySelectorAll('button')].find((b) => b.textContent?.includes(text));

async function openInvoice(invoice: object) {
	const invoices = [{ id: 'INV-1', amount: '700000003', symbol: 'TEST', decimals: 8, status: 'pending', ...invoice }];
	ctx.read.mockImplementation(async (op: string) => ({ ok: true, ...(op === 'my_invoices' ? { invoices } : { user: {} }) }));
	page = mount(App, { target: document.body });
	(await vi.waitUntil(() => button('💳 Pay'))).click();
	flushSync();
	expect(document.querySelector('[data-testid="amount-to-send"]')?.textContent).toBe('7.00000003 TEST');
}

test('an invoice in test money opens the realm\'s payment page', async () => {
	await openInvoice({ page: 'https://test.money' });
	button('Pay with test money')?.click();
	expect(ctx.navigate.mock.calls).toEqual([['/pay?invoice=INV-1']]);
});

test('an invoice in another token has no such button', async () => {
	await openInvoice({ page: '' });
	expect(button('Pay with test money')).toBeUndefined();
});

test('an invoice found paid says so, in a window the manifest lets the page open', async () => {
	await openInvoice({});
	ctx.run.mockResolvedValue({ ok: true, status: 'paid' });
	button('↻ Refresh')?.click();
	await vi.waitUntil(() => ctx.openModal.mock.calls.length);
	expect(ctx.openModal.mock.calls[0][0].body).toContain('7.00000003 TEST');
	expect(capabilities).toContain('modal');
});
