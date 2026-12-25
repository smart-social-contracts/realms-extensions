import assert from 'node:assert/strict';
import { test } from 'node:test';

import { codeFiles, installOutcome, isChecksum, packageInfo, readPackageList, requestInstall } from './packages.ts';

const listed = (files: unknown[], over = {}) => JSON.stringify({ kind: 'realms-gos/package', format: 1, files, ...over });
const URL = 'https://a.test/org/hello/realms-package.json';

/** A realm whose caller holds `permissions`, where `policy` is the root department's and `it` needs two votes. */
function realm(permissions: string[], policy: Record<string, unknown> = {}) {
	const ran: [string, any][] = [];
	const read = async (name: string, args: any = {}): Promise<any> => {
		if (name === 'me') return { ok: true, permissions };
		if (name === 'department_list') return args.from === 1 ? { departments: [{ id: 'it', is_root: false }], next: 2 } : { departments: [{ id: 'hall', is_root: true }], next: null };
		if (name === 'department_get') return { department: { policy: args.department === 'hall' ? policy : { m: 2, n: 3 } } };
	};
	return { ran, read, run: async (name: string, args: any) => (ran.push([name, args]), { ok: true }) };
}
const args = { url: URL, checksum: 'sha256:' + 'a'.repeat(64) };
const proposal = { title: 'Install hello', description: '' };

test('one person who may decide installs at once, an extension and a codex alike', async () => {
	for (const kind of ['extension', 'codex'] as const) {
		const r = realm([`${kind}.install`]);
		await requestInstall(r, kind, args, proposal);
		assert.deepEqual(r.ran, [[`${kind}_install`, args]]);
	}
});

test('otherwise the same install is a proposal: no permission, a vote of the realm, or of the department named', async () => {
	for (const [r, given] of [
		[realm(['proposal.create']), args],
		[realm(['all'], { m: 1, n: 1, quorum: 5 }), args],
		[realm(['extension.install']), { ...args, department: 'it' }],
	] as const) {
		await requestInstall(r, 'extension', given, proposal);
		assert.deepEqual(r.ran, [['proposal_create', { ...proposal, action: { op: 'extension_install', args: given } }]]);
	}
});

test("a package's list gives each file its address beside it", () => {
	const files = readPackageList(listed([{ path: 'manifest.json', sha256: 'aa', size: 2 }, { path: 'backend/entry.py', sha256: 'bb', size: 3 }, { path: 'frontend/dist/index.js', sha256: 'cc', size: 4 }]), URL + '?raw=1')!;
	assert.equal(files[1].url, 'https://a.test/org/hello/backend/entry.py');
	assert.deepEqual(codeFiles(files).map((f) => f.path), ['manifest.json', 'backend/entry.py']);
	assert.equal(readPackageList(listed([], { kind: 'realms-gos/legislation-change' }), URL), null);
	assert.equal(readPackageList('{"kind": 1, "kind": "realms-gos/package", "format": 1, "files": []}', URL), null);
	assert.equal(readPackageList('nothing', URL), null);
});

test('a manifest says what the package is, and a checksum may leave out its sha256:', () => {
	assert.deepEqual(packageInfo('{"id": "town", "version": "1.0", "kind": "codex"}'), { kind: 'codex', name: 'town', version: '1.0' });
	assert.deepEqual(packageInfo('{"name": "hello", "version": "2.0"}'), { kind: 'extension', name: 'hello', version: '2.0' });
	assert.ok(isChecksum('a'.repeat(64)) && isChecksum(args.checksum) && !isChecksum('sha256:abc'));
});

test('an install is over when its job is, or when it waits for its time', async () => {
	const steps = [{ status: 'running', step: 'fetch_package' }, { status: 'running', step: 'wait' }];
	assert.deepEqual(await installOutcome(async () => ({ job: steps.shift() }), 'J-1', 0), { status: 'running', step: 'wait' });
	assert.equal(await installOutcome(async () => ({ job: { status: 'running', step: 'build' } }), 'J-1', 0, 2), null);
});
