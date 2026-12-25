import assert from 'node:assert/strict';
import { test } from 'node:test';

import { codeFiles, fetchText, installOutcome, isChecksum, packageInfo, readPackageList, requestInstall } from './packages.ts';

const HEX = 'a'.repeat(64);
const listed = (files: unknown[], over = {}) => JSON.stringify({ kind: 'realms-gos/package', format: 1, files, ...over });
const file = (path: unknown, over = {}) => ({ path, sha256: HEX, size: 2, ...over });
const MANIFEST = file('manifest.json');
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
	const files = readPackageList(listed([MANIFEST, file('backend/entry.py'), file('frontend/dist/index.js')]), URL + '?raw=1')!;
	assert.deepEqual(files[1], { path: 'backend/entry.py', url: 'https://a.test/org/hello/backend/entry.py', sha256: HEX, size: 2 });
	assert.deepEqual(codeFiles(files).map((f) => f.path), ['manifest.json', 'backend/entry.py']);
	assert.equal(readPackageList(listed([MANIFEST], { kind: 'realms-gos/legislation-change' }), URL), null);
	assert.equal(readPackageList(listed([MANIFEST]).replace('{', '{"kind": 1, '), URL), null);
	assert.equal(readPackageList('nothing', URL), null);
});

test('a list the realm refuses is no package: voters are not shown one that could only fail', () => {
	const many = (count: number) => [MANIFEST, ...Array.from({ length: count - 1 }, (_, i) => file(`frontend/${i}.js`))];
	assert.equal(readPackageList(listed(many(300)), URL)?.length, 300);
	assert.equal(readPackageList(listed(many(301)), URL), null, 'over 300 files');
	assert.equal(readPackageList(listed([file('backend/entry.py')]), URL), null, 'no manifest.json');
	assert.equal(readPackageList(listed([MANIFEST, MANIFEST]), URL), null, 'a file twice');
	assert.ok(readPackageList(listed([MANIFEST, file('a/.b-c_d+e@2.js')]), URL));
	for (const path of ['../x', 'a/../x', './x', '/x', 'a//b', 'a/', '', 'a?b', 'a b', '%2e%2e/x', 'a.js\n', 5, null]) {
		assert.equal(readPackageList(listed([MANIFEST, file(path)]), URL), null, `path ${path}`);
	}
	for (const sha256 of [HEX.toUpperCase(), HEX.slice(1), `sha256:${HEX}`, `${HEX}\n`, null]) {
		assert.equal(readPackageList(listed([file('manifest.json', { sha256 })]), URL), null, `sha256 ${sha256}`);
	}
	for (const size of [-1, 2.5, '2', true, null]) {
		assert.equal(readPackageList(listed([file('manifest.json', { size })]), URL), null, `size ${size}`);
	}
	assert.equal(readPackageList(listed([MANIFEST]).replace('"size":2', '"size":2.0'), URL), null, 'a size with a point');
	for (const entry of [null, 'manifest.json']) assert.equal(readPackageList(listed([MANIFEST, entry]), URL), null);
});

test('a file that starts with a byte order mark is no list, as for the realm', async () => {
	const found = await fetchText(URL, 1000, async () => new Response('\ufeff' + listed([MANIFEST])));
	assert.ok(found.ok);
	assert.equal(readPackageList(found.text, URL), null);
});

test('a manifest says what the package is, by its id or name as the realm reads it', () => {
	assert.deepEqual(packageInfo('{"id": "town", "version": "1.0", "kind": "codex"}'), { kind: 'codex', name: 'town', version: '1.0' });
	assert.deepEqual(packageInfo('{"name": "hello", "version": "2.0"}'), { kind: 'extension', name: 'hello', version: '2.0' });
	for (const id of ['""', 'null', '[]']) {
		assert.deepEqual(packageInfo(`{"id": ${id}, "name": "voting", "version": "2.1.0"}`), { kind: 'extension', name: 'voting', version: '2.1.0' });
	}
	for (const text of ['{"version": "1.0"}', '{"id": "hello"}', '{"id": "hello", "version": 1}', 'null', 'x']) assert.equal(packageInfo(text), null, text);
});

test('a checksum may leave out its sha256:', () => {
	assert.ok(isChecksum(HEX) && isChecksum(args.checksum) && !isChecksum('sha256:abc'));
});

test('an install is over when its job is, or when it waits for its time', async () => {
	const steps = [{ status: 'running', step: 'fetch_package' }, { status: 'running', step: 'wait' }];
	assert.deepEqual(await installOutcome(async () => ({ job: steps.shift() }), 'J-1', 0), { status: 'running', step: 'wait' });
	assert.equal(await installOutcome(async () => ({ job: { status: 'running', step: 'build' } }), 'J-1', 0, 2), null);
});
