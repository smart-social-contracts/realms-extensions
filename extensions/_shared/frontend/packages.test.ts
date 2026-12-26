import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MAX_ADDRESS, codeFiles, fetchText, installOutcome, installsByAddress, isChecksum, isHttps, packageInfo, readPackageList, requestInstall } from './packages.ts';

const HEX = 'a'.repeat(64);
const listed = (files: unknown[], over = {}) => JSON.stringify({ kind: 'realms-gos/package', format: 1, files, ...over });
const file = (path: unknown, over = {}) => ({ path, sha256: HEX, size: 2, ...over });
const MANIFEST = file('manifest.json');
const URL = 'https://a.test/org/hello/realms-package.json';

/** A realm whose caller holds `permissions`, and answers what is run with `reply`. */
function realm(permissions: string[], reply: Record<string, unknown> = { ok: true, job: 'J-1' }) {
	const ran: [string, any][] = [];
	const read = async (name: string): Promise<any> => (name === 'me' ? { ok: true, permissions } : { ok: false, error: `asked ${name}` });
	return { ran, read, run: async (name: string, args: any) => (ran.push([name, args]), reply) };
}
const args = { url: URL, checksum: `sha256:${HEX}` };
const proposal = { title: 'Install hello', description: '' };

test('whoever holds the permission calls the operation, and the realm says whether it installed or filed a proposal', async () => {
	for (const kind of ['extension', 'codex'] as const) {
		for (const held of ['all', `${kind}.install`]) {
			for (const reply of [{ ok: true, job: 'J-1' }, { ok: true, proposal: 'P-5' }]) {
				const r = realm([held], reply);
				assert.equal(await requestInstall(r, kind, { ...args, department: 'it' }, proposal), reply);
				assert.deepEqual(r.ran, [[`${kind}_install`, { ...args, department: 'it' }]]);
			}
		}
	}
});

test('anyone else proposes the same install, to the department chosen or to the whole realm', async () => {
	const other = realm(['proposal.create', 'codex.install']);
	await requestInstall(other, 'extension', { ...args, department: 'it' }, proposal);
	await requestInstall(other, 'extension', args, proposal);
	assert.deepEqual(other.ran, [
		['proposal_create', { ...proposal, department: 'it', action: { op: 'extension_install', args: { ...args, department: 'it' } } }],
		['proposal_create', { ...proposal, action: { op: 'extension_install', args } }],
	]);
});

test('a realm of an earlier release does not install by an address: it knows no install_job', async () => {
	const answers = (reply: unknown) => installsByAddress(async (name) => (name === 'install_job' ? reply : assert.fail(name)));
	assert.equal(await answers({ ok: false, error: "unknown operation 'install_job'", kind: 'fail' }), false);
	assert.equal(await answers({ ok: false, error: "unknown InstallJob ''", kind: 'not_found' }), true);
	assert.equal(await answers({ ok: false, error: 'sign in first', kind: 'sign_in' }), true);
	assert.equal(await answers(null), null);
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
	assert.deepEqual(packageInfo('{"name": "hello", "version": "2.0"}'), { kind: 'extension', name: 'hello', version: '2.0', runtime: 'page', operations: [], profiles: [] });
	for (const id of ['""', 'null', '[]']) {
		assert.equal(packageInfo(`{"id": ${id}, "name": "voting", "version": "2.1.0"}`)?.name, 'voting');
	}
	for (const text of ['{"version": "1.0"}', '{"id": "hello"}', '{"id": "hello", "version": 1}', 'null', 'x']) assert.equal(packageInfo(text), null, text);
});

test("a codex is named by its id only, as the realm names it; an extension by its id or else its name", () => {
	for (const id of ['""', 'null', '[]']) {
		assert.equal(packageInfo(`{"id": ${id}, "name": "town", "version": "1.0", "kind": "codex"}`), null, id);
	}
	assert.equal(packageInfo('{"name": "town", "version": "1.0", "kind": "codex"}'), null);
	assert.deepEqual(packageInfo('{"id": "town", "name": "other", "version": "1.0", "kind": "codex"}'), { kind: 'codex', name: 'town', version: '1.0' });
	assert.equal(packageInfo('{"id": {}, "name": "hello", "version": "2.0"}')?.name, 'hello');
	assert.equal(packageInfo('{"id": 5, "name": "hello", "version": "2.0"}'), null); // the realm takes 5, which names nothing
});

test('a checksum may leave out its sha256:', () => {
	assert.ok(isChecksum(HEX) && isChecksum(args.checksum) && !isChecksum('sha256:abc'));
});

test('an install is over when its job is, or when it waits for its time', async () => {
	const { signal } = new AbortController();
	const steps = [null, { status: 'running', step: 'fetch_package' }, { status: 'running', step: 'wait' }];
	assert.deepEqual(await installOutcome(async () => ({ job: steps.shift() }), 'J-1', signal, 0), { status: 'running', step: 'wait' });
	assert.equal(await installOutcome(async () => ({ job: { status: 'running', step: 'build' } }), 'J-1', signal, 0, 2), null);
});

test('the job is not asked again once the realm does not tell, or once the page is gone', async () => {
	let asked = 0;
	const refusing = async () => (asked++, { ok: false, error: "unknown operation 'install_job'" });
	assert.equal(await installOutcome(refusing, 'J-1', new AbortController().signal, 0), null);
	assert.equal(asked, 1);
	asked = 0;
	const leaving = new AbortController();
	const running = async () => (++asked === 3 && leaving.abort(), { ok: true, job: { status: 'running', step: 'build' } });
	assert.equal(await installOutcome(running, 'J-1', leaving.signal, 0), null);
	assert.equal(asked, 3);
});

test('an address is one the realm fetches: https, printable ASCII, no user or password, at most 2,048 characters', () => {
	for (const ok of ['https://a.example/realms-package.json', 'https://a.example:8443/x?y=1#z', 'https://a.example/p@th/x']) {
		assert.ok(isHttps(ok), ok);
	}
	const long = 'https://a.example/' + 'x'.repeat(MAX_ADDRESS - 18);
	assert.ok(isHttps(long) && long.length === MAX_ADDRESS);
	for (const bad of [
		long + 'x',
		'http://a.example/x',
		'https://',
		'https:///x',
		'https://user:secret@a.example/x',
		'https://user@a.example/x',
		'https://a.example/x y',
		'https://p\u0430ypal.example/x',
		'https://a.example/\u202Ex',
		'https://a.example/x\n',
		'https://a.example\\@b.example/x',
		'https://a.example/x\\y',
		' https://a.example/x',
		42,
	]) {
		assert.equal(isHttps(bad), false, String(bad));
	}
});

test('a package list is refused for exactly what the realm refuses, at every depth', () => {
	const ok = listed([MANIFEST]);
	assert.ok(readPackageList(ok, URL));
	// `levels` - 1 objects inside the list's own object: the list nests `levels` deep.
	const nested = (levels: number) => `${'{"n":'.repeat(levels - 1)}1${'}'.repeat(levels - 1)}`;
	const refused = [
		ok.replace('"format":1', '"format":1.0'),
		ok.replace('"format":1', '"format":true'),
		ok.replace('"format":1', '"format":1e0'),
		ok.replace('"size":2', '"size":2.0'),
		ok.replace('"size":2', '"size":0.2e1'),
		ok.replace('"size":2', '"size":true'),
		listed([MANIFEST], { note: 1e400 }).replace('null', '1e400'),
		listed([MANIFEST]).replace('{"kind"', '{"x":1e400,"kind"'),
		listed([MANIFEST]).replace('{"kind"', '{"x":{"a":1,"a":2},"kind"'),
		listed([MANIFEST]).replace('{"kind"', '{"x":"\\ud800","kind"'),
		listed([MANIFEST]).replace('{"kind"', `{"x":${nested(101)},"kind"`), // 101 levels with the list itself
		listed([file('manifest.json', { sha256: 'A'.repeat(64) })]),
		'NaN',
		listed([MANIFEST]).replace('"size":2', '"size":NaN'),
	];
	for (const text of refused) assert.equal(readPackageList(text, URL), null, text);
	const taken = [
		listed([MANIFEST], { note: 1.5 }),
		listed([MANIFEST]).replace('{"kind"', `{"x":${nested(100)},"kind"`), // 100 levels
		listed([MANIFEST]).replace('{"kind"', '{"x":"\\ud83d\\ude00","kind"'),
		listed([file('manifest.json', { size: 0 })]),
	];
	for (const text of taken) assert.ok(readPackageList(text, URL), text);
});

test('a manifest is refused for what the realm refuses of it, and read with a float elsewhere', () => {
	const manifest = (extra: string) => `{"id": "hello", "version": "1.0"${extra}}`;
	assert.equal(packageInfo(manifest('')).name, 'hello');
	assert.equal(packageInfo(manifest(', "ratio": 0.5')).name, 'hello');
	for (const extra of [', "x": {"y": 1, "y": 2}', ', "id": "other"', ', "big": 1e400', ', "s": "\\udc00"']) {
		assert.equal(packageInfo(manifest(extra)), null, extra);
	}
	assert.equal(packageInfo('["id"]'), null);
});

test("an extension's runtime, operations and profiles are read as its manifest gives them", () => {
	const info = packageInfo('{"id": "board", "version": "1.0", "runtime": "sandboxed", "operations": ["proposal_list"], "profiles": ["member", "admin"]}');
	assert.deepEqual(info, { kind: 'extension', name: 'board', version: '1.0', runtime: 'sandboxed', operations: ['proposal_list'], profiles: ['member', 'admin'] });
	assert.equal(packageInfo('{"id": "board", "version": "1.0", "runtime": "in_page"}')?.runtime, 'page');
	const odd = packageInfo('{"id": "board", "version": "1.0", "operations": "all", "profiles": ["member", 1]}');
	assert.deepEqual([odd?.operations, odd?.profiles], [null, null]); // not lists of text: the realm does not install it
	assert.equal(packageInfo('{"id": "town", "version": "1.0", "kind": "codex", "operations": ["x"]}')?.operations, undefined);
});
