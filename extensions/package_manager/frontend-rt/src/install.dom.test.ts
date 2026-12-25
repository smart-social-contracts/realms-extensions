// The one way to install (realms-gos, docs/architecture/trust-and-registry.md): an address and a checksum, for an extension
// and a codex, at once where one person decides and by a proposal otherwise. The real page on a small fake realm.
import { createHash, webcrypto } from 'node:crypto';
import { mount, unmount } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';
import PackageManager from './PackageManager.svelte';

const hexOf = (text: string) => createHash('sha256').update(text).digest('hex');
const REGISTRY = 'https://registry-id.icp0.io';

/** The files of a package at `folder`, and the arguments that install it. */
function packaged(folder: string, manifest: Record<string, unknown>) {
	const body = JSON.stringify(manifest);
	const list = JSON.stringify({ kind: 'realms-gos/package', format: 1, files: [{ path: 'manifest.json', sha256: hexOf(body), size: body.length }] });
	const url = `${folder}/realms-package.json`;
	return { files: { [url]: list, [`${folder}/manifest.json`]: body }, args: { url, checksum: `sha256:${hexOf(list)}` } };
}
const hello = packaged(`${REGISTRY}/ext/hello/1.0.0`, { id: 'hello', version: '1.0.0' });
const town = packaged('https://raw.githubusercontent.com/org/town/abc', { id: 'town', version: '2.0.0', kind: 'codex' });

let target: HTMLElement;
let page: ReturnType<typeof mount>;
let ran: [string, any][];
let toasts: [string, string][];

interface World {
	permissions?: string[];
	policy?: Record<string, unknown>;
	files?: Record<string, string>;
	job?: Record<string, unknown>;
	updateRules?: unknown;
}

async function open({ permissions = ['all'], policy = {}, files = {}, job = { status: 'done', step: 'switch', error: '' }, updateRules = null }: World = {}) {
	ran = [];
	toasts = [];
	const served: Record<string, string> = {
		[`${REGISTRY}/api/extensions`]: JSON.stringify([{ ext_id: 'hello', versions: ['1.0.0'], latest: '1.0.0', manifest: {} }]),
		[`${REGISTRY}/api/codices`]: '[]',
		...files,
	};
	window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as any; // jsdom has none
	vi.stubGlobal('crypto', webcrypto);
	vi.stubGlobal('fetch', async (url: string) => (url in served ? new Response(served[url]) : new Response('', { status: 404 })));
	const replies: Record<string, (args: any) => any> = {
		me: () => ({ ok: true, permissions }),
		extension_list: () => ({ ok: true, extensions: [], next: null }),
		codex_status: () => ({ ok: true, codex: null }),
		department_list: () => ({ ok: true, departments: [{ id: 'Realm', is_root: true }, { id: 'IT', is_root: false }], next: null }),
		department_get: ({ department }) => ({ ok: true, department: { id: department, policy: department === 'Realm' ? policy : {} } }),
		codex_update_rules: () => (updateRules ? { ok: true, rules: updateRules } : { ok: false }),
		install_job: ({ job: id }) => ({ ok: true, job: { id, ...job } }),
		package_seal: () => ({ ok: true, sealed: true, by: 'market-id', reason: '', required: true }),
		proposal_create: () => ({ ok: true, proposal: 'P-5' }),
	};
	const answer = async (name: string, args: any = {}) => replies[name]?.(args) ?? { ok: true, job: 'J-1' };
	const ctx = {
		config: { fileRegistryCanisterId: 'registry-id' },
		isAuthenticated: true,
		userProfiles: ['admin'],
		notify: (level: string, text: string) => toasts.push([level, text]),
		backend: { read: answer, run: (name: string, args: any) => (ran.push([name, args]), answer(name, args)) },
	};
	target = document.body.appendChild(document.createElement('div'));
	page = mount(PackageManager, { target, props: { ctx } });
	await press(/^Available/);
}

const button = (name: RegExp) => [...target.querySelectorAll('button')].find((b) => name.test(b.textContent?.trim() ?? '')) as HTMLButtonElement;
async function press(name: RegExp) {
	await vi.waitFor(() => expect(button(name)?.disabled).toBe(false));
	button(name).click();
}
function type(id: string, value: string) {
	const field = target.querySelector(`#${id}`) as HTMLInputElement;
	field.value = value;
	field.dispatchEvent(new Event(field.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
}
const installed = () => ran.filter(([op]) => op !== 'package_seal');
const said = (text: RegExp) => vi.waitFor(() => expect(toasts.map(([, t]) => t).join('\n')).toMatch(text));

afterEach(() => {
	unmount(page);
	target.remove();
	vi.unstubAllGlobals();
});

test('a package of the registry installs at once by the address and checksum of its list', async () => {
	await open({ files: hello.files });
	await press(/^Install$/);
	await said(/^Installed Hello \(v1\.0\.0\)$/);
	expect(installed()).toEqual([['extension_install', { ...hello.args, extension: 'hello', version: '1.0.0' }]]);
});

test('one published before packages had a list installs by name and version', async () => {
	await open();
	await press(/^Install$/);
	await said(/Installed Hello/);
	expect(installed()).toEqual([['extension_install', { extension: 'hello', version: '1.0.0' }]]);
});

test('the same button files a proposal when it takes a vote', async () => {
	await open({ files: hello.files, policy: { m: 2, n: 3 } });
	await press(/^Install$/);
	await said(/^Proposal P-5 filed/);
	const [[op, args]] = installed();
	expect(op).toBe('proposal_create');
	expect(args.action).toEqual({ op: 'extension_install', args: { ...hello.args, extension: 'hello', version: '1.0.0' } });
});

test('an install that fails after it started says why', async () => {
	await open({ files: hello.files, job: { status: 'failed', step: 'fetch_package', error: 'nobody vouches for it' } });
	await press(/^Install$/);
	await said(/^nobody vouches for it$/);
});

test('any address installs the same way: a codex is read, its checksum filled in, its seal shown', async () => {
	await open({ files: town.files });
	await press(/^Install from an address$/);
	await vi.waitFor(() => expect(target.querySelector('#install-url')).not.toBeNull());
	type('install-url', town.args.url);
	await press(/^Check$/);
	await vi.waitFor(() => expect(target.querySelector('[data-testid="address-notes"]')?.textContent).toMatch(/Codex town, version 2\.0\.0.*Sealed: market-id/));
	expect((target.querySelector('#install-checksum') as HTMLInputElement).value).toBe(town.args.checksum);
	expect(target.querySelector('#install-department')).toBeNull(); // the codex in force has no update rules
	(target.querySelector('form') as HTMLFormElement).requestSubmit();
	await said(/^Installed town 2\.0\.0$/);
	expect(installed()).toEqual([['codex_install', town.args]]);
});

test('other bytes than the checksum’s are told before the install, and a department can be asked to decide', async () => {
	await open({ files: hello.files, policy: { m: 2, n: 3 } });
	await press(/^Install from an address$/);
	await vi.waitFor(() => expect(target.querySelector('#install-department')).not.toBeNull());
	type('install-url', hello.args.url);
	type('install-checksum', 'sha256:' + '0'.repeat(64));
	await press(/^Check$/);
	await vi.waitFor(() => expect(target.querySelector('[data-testid="address-notes"]')?.textContent).toMatch(/its bytes are not the checksum/));
	type('install-checksum', hello.args.checksum);
	type('install-department', 'IT');
	await vi.waitFor(() => expect(target.textContent).toContain('A department decides only'));
	(target.querySelector('form') as HTMLFormElement).requestSubmit();
	await said(/^Installed/);
	expect(installed()).toEqual([['extension_install', { ...hello.args, department: 'IT' }]]);
});
