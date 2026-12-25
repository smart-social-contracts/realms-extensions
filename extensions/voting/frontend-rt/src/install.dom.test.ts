// A codex_install proposal shows what the realm says it would put in place (proposal_get's `install`), as text, in place
// of the page's own reading of the action's arguments; a realm that does not say gets the page's own reading. These tests
// mount the real page on a small fake realm.
import { createHash, webcrypto } from 'node:crypto';
import { mount, unmount } from 'svelte';
import { writable } from 'svelte/store';
import { afterEach, expect, test, vi } from 'vitest';
import en from '../../frontend/i18n/locales/extensions/voting/en.json';
import Voting from './Voting.svelte';

const hexOf = (text: string) => createHash('sha256').update(text).digest('hex');
const quoted = (text: string) => `\u2068${JSON.stringify(text)}\u2069`; // the realm's quoting of a proposer's value

const CHECKSUM = `sha256:${'ab'.repeat(32)}`;
const LIST_URL = 'https://raw.example.org/commit/change.json';

const proposal = (args: Record<string, unknown>) => ({
	id: 'P-9',
	title: 'A codex',
	description: '',
	proposer: 'alice',
	status: 'voting',
	opens_at: 1,
	deadline: 4_102_444_800,
	action: { op: 'codex_install', args },
	tally: { yes: 0, no: 0, abstain: 0, eligible: 3, veto: [] },
});

let target: HTMLElement;
let page: ReturnType<typeof mount>;
let fetched: string[];

const settle = () => new Promise((resolve) => setTimeout(resolve, 150));
const lines = () =>
	[...target.querySelectorAll('[data-testid="install-lines"] > div')].map((row) => [
		row.querySelector('dt')?.textContent,
		row.querySelector('dd')?.textContent,
	]);

async function open(args: Record<string, unknown>, install?: unknown, files: Record<string, string> = {}) {
	fetched = [];
	window.matchMedia = (() => ({ matches: false })) as unknown as typeof window.matchMedia; // jsdom has none
	vi.stubGlobal('crypto', webcrypto);
	vi.stubGlobal('fetch', async (url: string) => {
		fetched.push(url);
		if (url.includes('/i18n/')) return { ok: true, json: async () => en };
		return url in files ? new Response(files[url]) : new Response('', { status: 404 });
	});
	history.pushState(null, '', '/extensions/voting/proposals/9');
	const { tally, ...row } = proposal(args);
	const replies: Record<string, (args: any) => unknown> = {
		proposal_list: () => ({ ok: true, proposals: [], next: null }),
		proposal_get: () => ({ ok: true, proposal: row, tally, eligible: 3, votes: [], next: null, ...(install ? { install } : {}) }),
		department_list: () => ({ ok: true, departments: [{ id: 'Realm', is_root: true }] }),
		realm_info: () => ({ ok: true, realm: { timezone: 'Europe/Madrid' } }),
		codex_status: () => ({ ok: true, codex: null, sync_sources: [] }),
	};
	const ctx = {
		read: async (op: string, a: any) => replies[op]?.(a) ?? { ok: false },
		run: async () => ({ ok: false }),
		principal: writable('carla'),
		locale: writable('en'),
	};
	target = document.body.appendChild(document.createElement('div'));
	page = mount(Voting, { target, props: { ctx } });
	await vi.waitFor(() => expect(target.textContent).toContain('Proposal action'), { timeout: 3000 });
	await settle();
}

afterEach(() => {
	unmount(page);
	target.remove();
	vi.unstubAllGlobals();
});

test('code sent with the proposal shows the realm lines, not a package and version', async () => {
	const install = [
		{ label: 'Codex source', value: 'the code sent with the proposal' },
		{ label: 'Codex checksum', value: CHECKSUM },
		{ label: 'Codex to install', value: quoted('test@1.0.0') },
	];
	await open({ manifest: { name: 'test', version: '1.0.0' }, code: 'x = 1\n' }, install);
	expect(target.textContent).toContain(en.install_described);
	expect(lines()).toEqual(install.map((l) => [l.label, l.value]));
	expect(target.textContent).not.toContain('Package');
	expect(target.textContent).not.toMatch(/Version\s*—/);
});

test('a package with a digest and no address shows the realm lines, and no change list is read', async () => {
	const install = [
		{ label: 'Codex to install', value: quoted('agora') },
		{ label: 'Codex version', value: quoted('1.0.1') },
		{ label: 'Package checksum', value: quoted(CHECKSUM) },
		{ label: 'Checked against', value: 'the realm hashes the manifest and code it fetches and installs nothing unless they have this digest' },
	];
	await open({ codex: 'agora', version: '1.0.1', checksum: CHECKSUM }, install);
	expect(lines()).toEqual(install.map((l) => [l.label, l.value]));
	expect(target.querySelector('[data-testid="change-failure"]')).toBeNull();
	expect(fetched.filter((url) => !url.includes('/i18n/'))).toEqual([]);
});

test('a change list the realm names is shown below its lines, read from the address and checked', async () => {
	const list = JSON.stringify({ kind: 'realms-gos/legislation-change', format: 1, realm: 'r', replaces: '', set: [], remove: [],
		release: null, report: null, summary: { en: 'A tidy-up' } });
	const checksum = `sha256:${hexOf(list)}`;
	const install = [
		{ label: 'Codex source', value: quoted(LIST_URL) },
		{ label: 'Codex checksum', value: quoted(checksum) },
	];
	await open({ url: LIST_URL, checksum }, install, { [LIST_URL]: list });
	await vi.waitFor(() => expect(target.querySelector('[data-testid="change-summary"]')).not.toBeNull(), { timeout: 3000 });
	expect(lines()).toEqual(install.map((l) => [l.label, l.value]));
	expect(target.querySelector('[data-testid="change-summary"]')?.textContent?.trim()).toBe('A tidy-up');
});

test('a release shows the realm lines', async () => {
	const install = [
		{ label: 'Release to install', value: quoted('valencia 2.0.0') },
		{ label: 'Installed from', value: "the record of the sync source that vouches for it, whole; the realm's own layer stays as it is" },
	];
	await open({ source: 'valencia', version: '2.0.0' }, install);
	expect(lines()).toEqual(install.map((l) => [l.label, l.value]));
});

test('values are shown as text: markup and addresses in them make no element or link', async () => {
	const install = [
		{ label: 'Codex to install', value: quoted('<img src=x onerror="f()"> [a](https://x.example) <a href="https://x.example">b</a>') },
		{ label: '<b>Codex version</b>', value: quoted('1.0.0') },
	];
	await open({ codex: 'x', version: '1.0.0' }, install);
	const shown = target.querySelector('[data-testid="install-lines"]') as HTMLElement;
	expect(shown.querySelectorAll('img, a, b').length).toBe(0);
	expect(lines()).toEqual(install.map((l) => [l.label, l.value]));
});

test('a realm that sends no lines gets the page reading of the arguments', async () => {
	await open({ codex: 'agora', version: '1.0.1' });
	expect(target.querySelector('[data-testid="install-lines"]')).toBeNull();
	expect(target.textContent).toMatch(/Package\s*agora/);
	expect(target.textContent).toMatch(/Version\s*1\.0\.1/);
});
