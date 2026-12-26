import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { declaredOperations, installDialog, manifestPath, manifestProblem, rowDifferences, visible } from './install.ts';

const voting = { name: 'voting', version: '1.16.1', author: 'Smart Social Contracts', operations: ['proposal_list', 'proposal_vote'] };

describe('installDialog', () => {
	it('names the id, kind, version and the operations the registry declares for that version', () => {
		const d = installDialog('extension', 'voting', '1.16.1', voting);
		assert.equal(d.canInstall, true);
		assert.match(d.title, /Install the extension voting v1\.16\.1/);
		assert.match(d.body, /Kind: extension\. Package: voting\. Version: 1\.16\.1\./);
		assert.match(d.body, /declared in the registry's copy of this version \(2\): proposal_list, proposal_vote/);
		assert.match(d.body, /Author, as the manifest names it: Smart Social Contracts/);
		assert.deepEqual(d.shown, { kind: 'extension', id: 'voting', version: '1.16.1', operations: ['proposal_list', 'proposal_vote'] });
	});

	it("says a codex replaces the realm's laws", () => {
		const d = installDialog('codex', 'agora', '2.0.0', { id: 'agora', version: '2.0.0' }, '1.9.0');
		assert.match(d.title, /Update the codex agora from v1\.9\.0 to v2\.0\.0/);
		assert.match(d.body, /replaces the realm's laws/);
	});

	it('calls nothing verified or approved, and says what it is based on', () => {
		const d = installDialog('extension', 'voting', '1.16.1', voting);
		assert.doesNotMatch(d.body, /verified|approved/i);
		assert.match(d.body, /not a check of the package the realm installs/);
	});

	it('offers no install when the manifest cannot be read, or names another package or version', () => {
		for (const [manifest, said] of [
			[null, /could not be read/],
			[['x'], /is not a record/],
			[{ ...voting, name: 'vault' }, /names the package "vault", not "voting"/],
			[{ ...voting, version: '1.16.2' }, /is version "1\.16\.2", not "1\.16\.1"/],
		] as const) {
			const d = installDialog('extension', 'voting', '1.16.1', manifest);
			assert.equal(d.canInstall, false);
			assert.equal(d.shown, null);
			assert.match(d.body, said);
			assert.match(d.body, /It is not installed from here/);
		}
	});

	it('reads the package id as the realm does: an extension by name, else id; a codex by id', () => {
		assert.equal(manifestProblem({ id: 'voting', version: '1' }, 'extension', 'voting', '1'), null);
		assert.match(manifestProblem({ name: '', id: 'voting', version: '1' }, 'extension', 'voting', '1') ?? '', /names the package ""/);
		assert.match(manifestProblem({ name: 'agora', version: '1' }, 'codex', 'agora', '1') ?? '', /names the package ""/);
	});
});

describe('visible', () => {
	it('escapes the characters that show as nothing or turn text around, and shortens', () => {
		assert.equal(visible('ev\u202eil'), 'ev\\u{202E}il');
		assert.equal(visible('a\nb'), 'a\\u{000A}b');
		assert.equal(visible('x'.repeat(200)).length, 120);
		assert.equal(visible({ toString: () => 'x' }), '');
	});

	it('escapes what a manifest puts in the dialog', () => {
		const d = installDialog('extension', 'voting', '1.16.1', { ...voting, author: 'Mallory\u202e', operations: ['op\u200b'] });
		assert.match(d.body, /Mallory\\u\{202E\}/);
		assert.match(d.body, /op\\u\{200B\}/);
	});
});

describe('declaredOperations and manifestPath', () => {
	it('keeps the strings a manifest lists, each once', () => {
		assert.deepEqual(declaredOperations({ operations: ['a', 3, 'b', 'a'] }), ['a', 'b']);
		assert.deepEqual(declaredOperations({}), []);
	});

	it('encodes each part of a version path', () => {
		assert.equal(manifestPath('ext', 'a/b', '1.0'), '/ext/a%2Fb/1.0/manifest.json');
	});
});

describe('rowDifferences', () => {
	const shown = { kind: 'extension' as const, id: 'voting', version: '1.16.1', operations: ['proposal_list', 'proposal_vote'] };

	it('finds nothing when the realm installed what the dialog showed', () => {
		assert.deepEqual(rowDifferences(shown, { id: 'voting', version: '1.16.1', operations: ['proposal_vote', 'proposal_list'] }), []);
	});

	it('says plainly what differs', () => {
		const out = rowDifferences(shown, { id: 'voting', version: '1.16.2', operations: ['proposal_list', 'transfer_create'] });
		assert.equal(out.length, 3);
		assert.match(out.join(' '), /version "1\.16\.2", not "1\.16\.1"/);
		assert.match(out.join(' '), /did not show: transfer_create/);
		assert.match(out.join(' '), /showed: proposal_vote/);
		assert.match(rowDifferences(shown, null)[0], /lists no extension voting/);
	});
});

describe('the page', () => {
	const source = readFileSync(new URL('./PackageManager.svelte', import.meta.url), 'utf8');

	it('confirms every install from the registry before it asks the realm', () => {
		const install = source.slice(source.indexOf('async function installFromRegistry'));
		const confirmed = install.indexOf('const shown = await confirmInstall(');
		assert.ok(confirmed > 0 && confirmed < install.indexOf('if (!shown) return;'));
		assert.ok(install.indexOf('if (!shown) return;') < install.indexOf('await install('));
		assert.doesNotMatch(source, /confirm\(\s*`Update/);
	});
});

describe('a confirmation that cannot open', () => {
	const source = readFileSync(new URL('./PackageManager.svelte', import.meta.url), 'utf8');
	const manifest = JSON.parse(readFileSync(new URL('../../manifest.json', import.meta.url), 'utf8'));

	it('says nothing was installed', () => {
		assert.match(source, /catch \{\s*pushToast\('error', 'The confirmation could not be shown, so nothing was installed'\);\s*return null;/);
	});

	it('is declared, so the bridge opens it in the sandbox', () => {
		assert.ok(manifest.capabilities.includes('modal'));
	});
});
