// The one way to install (realms-gos, docs/architecture/trust-and-registry.md): an address and a checksum, for an extension
// and a codex. The realm installs at once or files a proposal, and says which. The real page on a small fake realm.
import { createHash, webcrypto } from 'node:crypto';
import { mount, unmount } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';
import { operations } from '../../manifest.json';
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
let jobReads: string[];
let toasts: [string, string][];
let dialogs: { title: string; body: string }[];

interface World {
	permissions?: string[];
	/** The realm takes a vote on an install: the operation files a proposal instead of running. */
	votes?: boolean;
	files?: Record<string, string>;
	codices?: unknown[];
	job?: Record<string, unknown>;
	seal?: Record<string, unknown>;
	updateRules?: unknown;
	/** The realm is of release 0.8.2: it takes no address, and knows no `install_job`, `package_seal` or update rules. */
	earlier?: boolean;
	/** What the member answers the confirmation of an install from the registry. */
	confirmWith?: 'install' | 'cancel';
}

async function open({
	permissions = ['all'],
	votes = false,
	files = {},
	codices = [],
	job = { status: 'done', step: 'switch', error: '' },
	seal = { sealed: true, by: 'market-id', reason: '', required: true },
	updateRules = null,
	earlier = false,
	confirmWith = 'install',
}: World = {}) {
	ran = [];
	jobReads = [];
	toasts = [];
	dialogs = [];
	// What the realm runs once an install is done, as its own rows say: compared with what the confirmation showed.
	const extensions: { id: string; version: string; manifest: Record<string, unknown> }[] = [];
	let codex: { id: string; version: string } | null = null;
	const served: Record<string, string> = {
		[`${REGISTRY}/api/extensions`]: JSON.stringify([{ ext_id: 'hello', versions: ['1.0.0'], latest: '1.0.0', manifest: {} }]),
		[`${REGISTRY}/api/codices`]: JSON.stringify(codices),
		...files,
	};
	window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as any; // jsdom has none
	vi.stubGlobal('crypto', webcrypto);
	vi.stubGlobal('fetch', async (url: string) => (url in served ? new Response(served[url]) : new Response('', { status: 404 })));
	const replies: Record<string, (args: any) => any> = {
		me: () => ({ ok: true, permissions }),
		extension_list: () => ({ ok: true, extensions, next: null }),
		codex_status: () => ({ ok: true, codex }),
		department_list: () => ({ ok: true, departments: [{ id: 'Realm', is_root: true }, { id: 'IT', is_root: false }], next: null }),
		codex_update_rules: () => (updateRules ? { ok: true, rules: updateRules } : { ok: false }),
		install_job: ({ job: id }) => (jobReads.push(id), id ? { ok: true, job: { id, ...job } } : { ok: false, error: "unknown InstallJob ''" }),
		package_seal: () => ({ ok: true, ...seal }),
		proposal_create: () => ({ ok: true, proposal: 'P-6' }),
	};
	const LATER = ['install_job', 'package_seal', 'codex_update_rules'];
	const answer = async (name: string, args: any = {}) => {
		if (!operations.includes(name)) throw new Error(`the realm refuses '${name}': the manifest does not declare it`);
		if (earlier && LATER.includes(name)) return { ok: false, error: `unknown operation '${name}'` };
		if (/^(extension|codex)_install$/.test(name)) {
			if (votes) return { ok: true, proposal: 'P-5' };
			if (job.status === 'done' || !args.checksum) {
				if (name === 'extension_install') extensions.push({ id: args.extension, version: args.version, manifest: {} });
				else codex = { id: `${args.codex}@${args.version}`, version: args.version };
			}
			return args.checksum ? { ok: true, job: 'J-1' } : { ok: true };
		}
		return replies[name]?.(args) ?? { ok: false, error: `unknown operation '${name}'` };
	};
	const ctx = {
		config: { fileRegistryCanisterId: 'registry-id' },
		isAuthenticated: true,
		userProfiles: ['admin'],
		notify: (level: string, text: string) => toasts.push([level, text]),
		openModal: async (dialog: { title: string; body: string }) => (dialogs.push(dialog), { actionId: confirmWith }),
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
async function openAddress() {
	await press(/^Install from an address$/);
	await vi.waitFor(() => expect(target.querySelector('#install-url')).not.toBeNull());
}
/** What the check says of the address, one note after another. */
const notes = (text: RegExp) => vi.waitFor(() => expect(target.querySelector('[data-testid="address-notes"]')?.textContent).toMatch(text));
const installed = () => ran.filter(([op]) => op !== 'package_seal');
const said = (text: RegExp) => vi.waitFor(() => expect(toasts.map(([, t]) => t).join('\n')).toMatch(text));

function closePage() {
	if (!target.isConnected) return; // the test closed it
	unmount(page);
	target.remove();
}

afterEach(() => {
	closePage();
	vi.unstubAllGlobals();
});

test('a package of the registry installs at once by the address and checksum of its list', async () => {
	await open({ files: hello.files });
	await press(/^Install$/);
	await said(/^Installed Hello \(v1\.0\.0\)$/);
	expect(installed()).toEqual([['extension_install', { ...hello.args, extension: 'hello', version: '1.0.0' }]]);
});

test('one published before packages had a list installs by name and version', async () => {
	await open({ files: { [`${REGISTRY}/ext/hello/1.0.0/manifest.json`]: JSON.stringify({ id: 'hello', version: '1.0.0' }) } });
	await press(/^Install$/);
	await said(/Installed Hello/);
	expect(installed()).toEqual([['extension_install', { extension: 'hello', version: '1.0.0' }]]);
});

test('a package of the registry is installed only once the member confirms what its manifest names', async () => {
	await open({ files: hello.files, confirmWith: 'cancel' });
	await press(/^Install$/);
	await vi.waitFor(() => expect(dialogs).toHaveLength(1));
	expect(dialogs[0].title).toBe('Install the extension hello v1.0.0?');
	expect(dialogs[0].body).toMatch(/Package: hello\. Version: 1\.0\.0\./);
	await new Promise((resolve) => setTimeout(resolve, 50));
	expect(installed()).toEqual([]);
});

test('the realm files the proposal of whoever holds the permission when it takes a vote, and the page says so', async () => {
	await open({ files: hello.files, votes: true, permissions: ['extension.install'] });
	await press(/^Install$/);
	await said(/^Proposal P-5 filed/);
	expect(installed()).toEqual([['extension_install', { ...hello.args, extension: 'hello', version: '1.0.0' }]]);
	expect(jobReads.filter(Boolean)).toEqual([]);
});

test('whoever does not hold the permission proposes the same install', async () => {
	await open({ files: hello.files, permissions: ['proposal.create'] });
	await press(/^Install$/);
	await said(/^Proposal P-6 filed/);
	const args = { ...hello.args, extension: 'hello', version: '1.0.0' };
	const description = `From ${args.url}, checksum ${args.checksum}.`;
	expect(installed()).toEqual([
		['proposal_create', { title: 'Install the extension Hello (v1.0.0)', description, action: { op: 'extension_install', args } }],
	]);
});

test('an install that fails after it started says why', async () => {
	await open({ files: hello.files, job: { status: 'failed', step: 'fetch_package', error: 'nobody vouches for it' } });
	await press(/^Install$/);
	await said(/^nobody vouches for it$/);
});

test('any address installs the same way: a codex is read, its checksum filled in, its seal shown', async () => {
	await open({ files: town.files });
	await openAddress();
	type('install-url', town.args.url);
	await press(/^Check$/);
	await notes(/Codex town, version 2\.0\.0.*Sealed: market-id/);
	expect((target.querySelector('#install-checksum') as HTMLInputElement).value).toBe(town.args.checksum);
	expect(target.querySelector('#install-department')).toBeNull(); // the codex in force has no update rules
	(target.querySelector('form') as HTMLFormElement).requestSubmit();
	await said(/^Installed town 2\.0\.0$/);
	// The name and the version read here: the realm installs no other package at that address.
	expect(installed()).toEqual([['codex_install', { ...town.args, codex: 'town', version: '2.0.0' }]]);
});

test('what an address names, and who seals it, show each character the member could not see', async () => {
	const odd = packaged('https://pkg.example/odd/1', { id: 'he\u202Ello', version: '1\u200B' });
	await open({ files: odd.files, seal: { sealed: true, by: 'market\u2066-id', reason: '', required: true } });
	await openAddress();
	type('install-url', odd.args.url);
	await press(/^Check$/);
	await notes(/Extension he\\u\{202E\}llo, version 1\\u\{200B\}: 1 files\..*Sealed: market\\u\{2066\}-id vouches/);
	expect(target.querySelector('[data-testid="address-notes"]')?.textContent).not.toMatch(/[\u202E\u200B\u2066]/);
});

test('an address with a user or password, or not in ASCII, is refused before it is read', async () => {
	await open({ files: hello.files });
	await openAddress();
	for (const address of ['https://user:secret@registry-id.icp0.io/ext/hello/1.0.0/realms-package.json', 'https://p\u0430ypal.example/x']) {
		type('install-url', address);
		await vi.waitFor(() => expect(target.querySelector('[data-testid="address-refused"]')?.textContent).toMatch(/no user or password/));
		expect(button(/^Check$/).disabled).toBe(true);
	}
	type('install-url', hello.args.url);
	await vi.waitFor(() => expect(target.querySelector('[data-testid="address-refused"]')).toBeNull());
});

test('what this page cannot read is not said to fail: the realm reads it again and may still install it', async () => {
	const odd = 'https://pkg.example/odd/realms-package.json';
	const text = JSON.stringify({ kind: 'realms-gos/package', format: 1, files: [], note: 'not one this page reads' });
	await open({ files: { [odd]: text } });
	await openAddress();
	type('install-url', odd);
	type('install-checksum', `sha256:${hexOf(text)}`);
	await press(/^Check$/);
	await notes(/This page cannot read what is at the address as a package’s list or a layered codex’s change list\. The realm reads it again when it installs, and may still install it\./);
	expect(target.querySelector('[data-testid="address-notes"]')?.textContent).not.toMatch(/not a list the realm installs|cannot be installed|would fail/);
	// It may still be installed, by the name and version the member gives.
	type('install-name', 'odd');
	type('install-version', '1.0.0');
	await vi.waitFor(() => expect((target.querySelector('button[type="submit"]') as HTMLButtonElement).disabled).toBe(false));
});

test('a package at an address is always installed by its name and version, typed when the page cannot read them', async () => {
	const unread = 'https://unread.example/realms-package.json';
	await open();
	await openAddress();
	type('install-url', unread);
	type('install-checksum', hello.args.checksum);
	const submit = () => target.querySelector('button[type="submit"]') as HTMLButtonElement;
	await vi.waitFor(() => expect(target.querySelector('[data-testid="install-named"]')).not.toBeNull());
	expect(submit().disabled).toBe(true); // an extension is named, or not installed from here
	type('install-name', 'hel lo');
	type('install-version', '1.0.0');
	await vi.waitFor(() => expect(submit().disabled).toBe(true)); // a name is one part of a path
	type('install-name', 'hello');
	await vi.waitFor(() => expect(submit().disabled).toBe(false));
	(target.querySelector('form') as HTMLFormElement).requestSubmit();
	await said(/^Installed hello 1\.0\.0$/);
	expect(installed()).toEqual([['extension_install', { url: unread, checksum: hello.args.checksum, extension: 'hello', version: '1.0.0' }]]);
});

test("a codex's address left unnamed is a layered codex's change list; one read sends the name its manifest gives", async () => {
	await open({ files: town.files });
	await openAddress();
	type('install-kind', 'codex');
	type('install-url', 'https://unread.example/change.json');
	type('install-checksum', town.args.checksum);
	await vi.waitFor(() => expect(target.textContent).toContain('For a layered codex’s change list, leave both empty.'));
	(target.querySelector('form') as HTMLFormElement).requestSubmit();
	await vi.waitFor(() => expect(installed()).toHaveLength(1));
	expect(installed()[0]).toEqual(['codex_install', { url: 'https://unread.example/change.json', checksum: town.args.checksum }]);
	await openAddress(); // the form closes once the realm took the install
	type('install-url', town.args.url);
	await press(/^Check$/);
	await notes(/Codex town, version 2\.0\.0/);
	expect(target.querySelector('[data-testid="install-named"]')).toBeNull();
	(target.querySelector('form') as HTMLFormElement).requestSubmit();
	await vi.waitFor(() => expect(installed()).toHaveLength(2));
	expect(installed()[1]).toEqual(['codex_install', { ...town.args, codex: 'town', version: '2.0.0' }]);
});

test("an address is said to be sealed only when the realm's package_seal answers sealed: true", async () => {
	await open({ files: hello.files, seal: { sealed: 'true', by: 'market-id', reason: 'nobody vouches', required: true } });
	await openAddress();
	type('install-url', hello.args.url);
	await press(/^Check$/);
	await notes(/No seal, and this realm requires one: nobody vouches\./);
	expect(target.querySelector('[data-testid="address-notes"]')?.textContent).not.toMatch(/Sealed/);
});

test('other bytes than the checksum’s are told before the install, and a department can be asked to decide', async () => {
	await open({ files: hello.files, permissions: ['proposal.create'] });
	await openAddress();
	await vi.waitFor(() => expect(target.querySelector('#install-department')).not.toBeNull());
	type('install-url', hello.args.url);
	type('install-checksum', 'sha256:' + '0'.repeat(64));
	await press(/^Check$/);
	await notes(/its bytes are not the checksum/);
	type('install-checksum', hello.args.checksum);
	type('install-department', 'IT');
	await vi.waitFor(() => expect(target.textContent).toContain('A department decides only'));
	// Not read since the checksum changed: the member gives the name and version the realm installs it by.
	type('install-name', 'hello');
	type('install-version', '1.0.0');
	(target.querySelector('form') as HTMLFormElement).requestSubmit();
	await said(/^Proposal P-6 filed/);
	const [[op, filed]] = installed();
	const args = { ...hello.args, extension: 'hello', version: '1.0.0', department: 'IT' };
	expect([op, filed.department, filed.action]).toEqual(['proposal_create', 'IT', { op: 'extension_install', args }]);
});

test('a codex that cannot be read here is not said to need no seal; its change list is', async () => {
	const seal = { sealed: false, by: '', reason: 'nobody vouches for it', required: true };
	const change = JSON.stringify({ kind: 'realms-gos/legislation-change', format: 1 });
	const elsewhere = 'https://elsewhere.example/change.json';
	await open({ files: { [elsewhere]: change }, seal });
	await openAddress();
	type('install-kind', 'codex');
	type('install-url', 'https://unread.example/realms-package.json');
	type('install-checksum', town.args.checksum);
	await press(/^Check$/);
	await notes(/No seal, and this realm requires one, except for a layered codex’s change list: nobody vouches for it\./);
	type('install-url', elsewhere);
	type('install-checksum', hexOf(change));
	await press(/^Check$/);
	await notes(/The change list of a layered codex\..*No seal: nobody vouches for it\./);
	type('install-url', town.args.url);
	type('install-checksum', town.args.checksum);
	type('install-kind', 'extension');
	await press(/^Check$/);
	await notes(/No seal, and this realm requires one: nobody vouches for it\./);
});

test('a realm of an earlier release installs a codex of the registry by name and version, as before', async () => {
	const agora = packaged(`${REGISTRY}/ext/agora/1.0.0`, { id: 'agora', version: '1.0.0', kind: 'codex' });
	await open({ files: { ...hello.files, ...agora.files }, codices: [{ codex_id: 'agora', versions: ['1.0.0'], latest: '1.0.0' }], earlier: true });
	await vi.waitFor(() => expect([...target.querySelectorAll('button')].filter((b) => b.textContent?.trim() === 'Install')).toHaveLength(2));
	for (const install of [...target.querySelectorAll('button')].filter((b) => b.textContent?.trim() === 'Install')) install.click();
	await said(/Installed Agora/);
	await said(/Installed Hello/);
	expect(installed()).toEqual(
		expect.arrayContaining([
			['codex_install', { codex: 'agora', version: '1.0.0' }],
			['extension_install', { extension: 'hello', version: '1.0.0' }],
		]),
	);
	expect(installed()).toHaveLength(2);
});

test('a realm of an earlier release says it must be updated before it installs from an address', async () => {
	await open({ earlier: true });
	await press(/^Install from an address$/);
	await vi.waitFor(() =>
		expect(target.querySelector('[data-testid="address-unsupported"]')?.textContent).toMatch(/This realm must be updated before it can install from an address\./),
	);
	expect(target.querySelector('#install-url')).toBeNull();
	await press(/^Close$/);
	await vi.waitFor(() => expect(target.querySelector('form')).toBeNull());
});

test('the page asks how an install goes while it is open, and no more once it is closed', async () => {
	vi.useFakeTimers({ shouldAdvanceTime: true });
	try {
		await open({ files: hello.files, job: { status: 'running', step: 'publish_package' } });
		await press(/^Install$/);
		// The install starts once its confirmation is answered: the clock moves from then on.
		await vi.waitFor(() => expect(jobReads.filter(Boolean)).toHaveLength(1));
		await vi.advanceTimersByTimeAsync(7000);
		const asked = jobReads.filter(Boolean).length;
		expect(asked).toBeGreaterThan(1);
		closePage();
		await vi.advanceTimersByTimeAsync(400_000);
		expect(jobReads.filter(Boolean)).toHaveLength(asked);
		expect(toasts).toEqual([]);
	} finally {
		vi.useRealTimers();
	}
});
