// An install proposal shows what it changes (realms-gos#493, docs/codices/layered-codex.md §7): the change list its action
// pins, read from its address and checked against the checksum, the chapters it sets next to the ones the realm runs,
// and the analysis report, which the realm has not checked. These tests mount the real page on a small fake realm.
import { createHash, webcrypto } from 'node:crypto';
import { mount, unmount } from 'svelte';
import { writable } from 'svelte/store';
import { afterEach, expect, test, vi } from 'vitest';
import en from '../../frontend/i18n/locales/extensions/voting/en.json';
import { operations } from '../../manifest.json';
import Voting from './Voting.svelte';

const hexOf = (text: string) => createHash('sha256').update(text).digest('hex');

const CHANGE_LIST_URL = 'https://raw.example.org/commit/change.json';
const REPORT_URL = 'https://raw.example.org/commit/report.md';
const TAX_URL = 'https://raw.example.org/commit/tax.py';
const OLD_TAX = 'class Tax:\n    bonus = 0\n';
const NEW_TAX = 'class Tax:\n    bonus = 5\n';
const REPORT = '# Analysis\n\nNewly allowed: urban IBI between 1.10 % and 1.24 % for capitals.\n';
const RUNNING = 'sha256:4be1';

const changeList = (over: Record<string, unknown> = {}) => ({
	kind: 'realms-gos/legislation-change',
	format: 1,
	realm: 'eu/es/vc/46250-valencia',
	replaces: RUNNING,
	set: [{ chapter: 'eu/es/vc/46250-valencia/tax', url: TAX_URL, mirrors: [], sha256: hexOf(NEW_TAX), size: NEW_TAX.length }],
	remove: [],
	release: null,
	report: { url: REPORT_URL, sha256: hexOf(REPORT) },
	summary: { es: 'IBI 2027: bonificación por familia numerosa', en: 'IBI 2027: large-family bonus' },
	...over,
});

const proposal = (action: unknown, status = 'voting') => ({
	id: 'P-7',
	title: 'IBI 2027',
	description: 'The bonus',
	proposer: 'alice',
	status,
	opens_at: 1,
	deadline: 4_102_444_800,
	action,
	tally: { yes: 0, no: 0, abstain: 0, eligible: 3, veto: [] },
});

const codeAction = (text: string) => ({ op: 'codex_install', args: { url: CHANGE_LIST_URL, checksum: `sha256:${hexOf(text)}` } });

let target: HTMLElement;
let page: ReturnType<typeof mount>;
/** The addresses the page asked, and the operations it read. */
let fetched: string[];
let reads: [string, any][];

const settle = () => new Promise((resolve) => setTimeout(resolve, 150));
const text = (testid: string) => target.querySelector(`[data-testid="${testid}"]`)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;

interface World {
	proposal: Record<string, unknown>;
	/** What each address serves; one not listed is a 404. */
	files: Record<string, string>;
	running?: Record<string, { sha256: string }> | null;
	locale?: string;
	/** The realm does not answer ``codex_status``: what it runs is unknown. */
	unreadable?: boolean;
	/** What ``codex_status`` says of the sync sources: the releases each could install, a step back marked. */
	sources?: unknown[];
	/** What ``proposal_get`` says of how the proposal's release stands against the one the realm runs. */
	releaseChange?: Record<string, unknown> | null;
	/** What ``package_seal`` answers; none: a realm of an earlier release. */
	seal?: Record<string, unknown>;
	/** The extensions the realm runs, by id, with their version. */
	installed?: Record<string, string>;
	/** What ``install_job`` answers of an install the vote started. */
	job?: Record<string, unknown>;
	/** The realm is of release 0.8.2: it installs no package by an address and knows neither the seal nor the job. */
	earlier?: boolean;
	/** What shows the change has been read: the report, a failure or a release (none: nothing is shown for the proposal). */
	ready?: string | null;
}

/** Mounts the page on a realm that holds ``world.proposal``, and opens it from its address. */
async function open({
	proposal,
	files,
	running = { 'eu/es/vc/46250-valencia/tax': { sha256: `sha256:${hexOf(OLD_TAX)}` } },
	locale = 'en',
	unreadable = false,
	sources = [],
	releaseChange = null,
	seal,
	installed = {},
	job = { status: 'done', step: 'switch', installed: 'hello@1.0.0', error: '' },
	earlier = false,
	ready = '[data-testid="report"], [data-testid="change-failure"], [data-testid="release-install"], [data-testid="package-install"]',
}: World) {
	fetched = [];
	reads = [];
	window.matchMedia = (() => ({ matches: false })) as unknown as typeof window.matchMedia; // jsdom has none
	vi.stubGlobal('crypto', webcrypto);
	vi.stubGlobal('fetch', async (url: string) => {
		fetched.push(url);
		if (url.includes('/i18n/')) return { ok: true, json: async () => en };
		return url in files ? new Response(files[url]) : new Response('', { status: 404 });
	});
	history.pushState(null, '', '/extensions/voting/proposals/7');
	const replies: Record<string, (args: any) => unknown> = {
		proposal_list: () => ({ ok: true, proposals: [], next: null }),
		proposal_get: () => {
			const { tally, ...row } = proposal;
			return { ok: true, proposal: row, tally, eligible: 3, votes: [], next: null, ...(releaseChange ? { release_change: releaseChange } : {}) };
		},
		department_list: () => ({ ok: true, departments: [{ id: 'Realm', is_root: true }, { id: 'IT', is_root: false }] }),
		realm_info: () => ({ ok: true, realm: { timezone: 'Europe/Madrid' } }),
		codex_status: () =>
			unreadable ? { ok: false } : { ok: true, codex: running ? { id: RUNNING, chapters: running } : null, sync_sources: sources },
		// A page at a time, as the realm answers: the extension looked for can be on the second.
		extension_list: ({ from }) => {
			const rows = [{ id: 'welcome', version: '9.9.9' }, ...Object.entries(installed).map(([id, version]) => ({ id, version }))];
			return { ok: true, extensions: rows.slice(from - 1, from), next: from < rows.length ? from + 1 : null };
		},
		install_job: ({ job: id }) =>
			earlier
				? { ok: false, error: "unknown operation 'install_job'" }
				: id
					? { ok: true, job: { id, ...job } }
					: { ok: false, error: "unknown InstallJob ''" },
		legislation_chapter: ({ chapter }) => ({ ok: true, text: chapter === `sha256:${hexOf(OLD_TAX)}` ? OLD_TAX : '' }),
	};
	/** The realm's website passes on only the operations that the extension's manifest declares. */
	const answer = async (op: string, args: any, reply: unknown) => {
		if (!operations.includes(op)) return { ok: false, error: `voting does not declare the operation ${op} in its manifest` };
		reads.push([op, args]);
		return reply ?? { ok: false };
	};
	const ctx = {
		read: (op: string, args: any) => answer(op, args, replies[op]?.(args)),
		run: (op: string, args: any) => answer(op, args, op === 'package_seal' && seal ? { ok: true, ...seal } : null),
		principal: writable('carla'),
		locale: writable(locale),
	};
	target = document.body.appendChild(document.createElement('div'));
	page = mount(Voting, { target, props: { ctx } });
	if (ready) await vi.waitFor(() => expect(target.querySelector(ready)).not.toBeNull(), { timeout: 3000 });
	await settle(); // the report, and a page that has nothing to show for the proposal
}

function closePage() {
	if (!target.isConnected) return; // the test closed it
	unmount(page);
	target.remove();
}

afterEach(() => {
	closePage();
	vi.unstubAllGlobals();
});

test('shows the summary, the chapters next to the running codex and the report, labelled as not checked by the realm', async () => {
	const list = JSON.stringify(changeList());
	await open({ proposal: proposal(codeAction(list)), files: { [CHANGE_LIST_URL]: list, [REPORT_URL]: REPORT } });
	expect(text('change-summary')).toBe('IBI 2027: large-family bonus');
	expect(text('change-chapters')).toMatch(/^eu\/es\/vc\/46250-valencia\/tax Changed \d+ bytes Show changes$/);
	expect(text('report-label')).toBe(en.report_label);
	expect(text('report-label')).toMatch(/^Not checked by the realm\./);
	expect(text('report-text')).toBe('# Analysis Newly allowed: urban IBI between 1.10 % and 1.24 % for capitals.');
	expect(text('change-stale')).toBeNull();
	// The chapter's own text is read when it is asked for, not before.
	expect(fetched).not.toContain(TAX_URL);
});

test('is in the language of the member when the change list has a summary in it', async () => {
	const list = JSON.stringify(changeList());
	await open({ proposal: proposal(codeAction(list)), files: { [CHANGE_LIST_URL]: list, [REPORT_URL]: REPORT }, locale: 'es' });
	expect(text('change-summary')).toBe('IBI 2027: bonificación por familia numerosa');
});

test('says a chapter the running codex lacks is new, and one it has unchanged is the same', async () => {
	const list = JSON.stringify(changeList());
	await open({
		proposal: proposal(codeAction(list)),
		files: { [CHANGE_LIST_URL]: list, [REPORT_URL]: REPORT },
		running: { 'eu/es/vc/46250-valencia/tax': { sha256: `sha256:${hexOf(NEW_TAX)}` } },
	});
	expect(text('change-chapters')).toMatch(/Unchanged/);
	unmount(page);
	target.remove();
	await open({ proposal: proposal(codeAction(list)), files: { [CHANGE_LIST_URL]: list, [REPORT_URL]: REPORT }, running: null });
	expect(text('change-chapters')).toMatch(/New/);
});

test('says nothing of how a chapter differs, and offers no diff, when what the realm runs is unknown', async () => {
	const list = JSON.stringify(changeList());
	await open({ proposal: proposal(codeAction(list)), files: { [CHANGE_LIST_URL]: list, [REPORT_URL]: REPORT }, unreadable: true });
	expect(text('change-chapters')).toMatch(/^eu\/es\/vc\/46250-valencia\/tax \d+ bytes$/);
	expect(text('change-stale')).toBeNull();
});

test('warns that a change list made for another codex would be refused as stale, while the proposal can still run', async () => {
	const list = JSON.stringify(changeList({ replaces: 'sha256:0000' }));
	await open({ proposal: proposal(codeAction(list)), files: { [CHANGE_LIST_URL]: list, [REPORT_URL]: REPORT } });
	expect(text('change-stale')).toBe(
		'The change list was made for codex sha256:0000, but the realm now runs sha256:4be1: the install would be refused as stale.',
	);
	unmount(page);
	target.remove();
	await open({ proposal: proposal(codeAction(list), 'executed'), files: { [CHANGE_LIST_URL]: list, [REPORT_URL]: REPORT } });
	expect(text('change-stale')).toBeNull();
});

test('shows no change list that is not the one the proposal pins', async () => {
	const list = JSON.stringify(changeList());
	await open({ proposal: proposal(codeAction(list)), files: { [CHANGE_LIST_URL]: list.replace('2027', '2028') } });
	expect(text('change-failure')).toBe('The change list cannot be shown: The file at the address is not the one the proposal pins.');
	expect(text('change-summary')).toBeNull();
});

test('says so when the change list cannot be reached', async () => {
	const list = JSON.stringify(changeList());
	await open({ proposal: proposal(codeAction(list)), files: {} });
	expect(text('change-failure')).toBe("The change list cannot be shown: The address could not be read from this browser. The realm's pages read only from some hosts.");
});

test('does not show a report that is not the file the change list names', async () => {
	const list = JSON.stringify(changeList());
	await open({ proposal: proposal(codeAction(list)), files: { [CHANGE_LIST_URL]: list, [REPORT_URL]: REPORT + 'Nothing to worry about.' } });
	expect(text('report-text')).toBeNull();
	expect(text('report')).toContain('The report cannot be shown: The file at the address is not the one the proposal pins.');
});

test('says when the proposal attached no report, and shows no summary it was not given', async () => {
	const list = JSON.stringify(changeList({ report: undefined, summary: {} }));
	await open({ proposal: proposal(codeAction(list)), files: { [CHANGE_LIST_URL]: list } });
	expect(text('report')).toContain('The proposal has no analysis report.');
	expect(text('legislation-change')).toContain('The change list gives no summary.');
});

test('names the chapters a change list removes', async () => {
	const list = JSON.stringify(changeList({ set: [], remove: ['eu/es/vc/46250-valencia/water'] }));
	await open({ proposal: proposal(codeAction(list)), files: { [CHANGE_LIST_URL]: list, [REPORT_URL]: REPORT } });
	expect(text('change-removes')).toBe('eu/es/vc/46250-valencia/water');
});

test('says what the install of a release does: the realm builds its change list when it runs', async () => {
	await open({ proposal: proposal({ op: 'codex_install', args: { source: 'eu/es', version: '2.4.0' } }), files: {} });
	expect(text('release-install')).toBe(
		'Installs release 2.4.0 of eu/es whole. The realm builds the change list from the record of the sync source that vouches for it when the install runs.',
	);
	expect(fetched.filter((url) => !url.includes('/i18n/'))).toEqual([]);
});

const RELEASE = { op: 'codex_install', args: { source: 'eu/es', version: '2.4.0' } };
const RUNS_2_6 = { 'eu/es/tax': { sha256: 'sha256:aa', source: 'eu/es', version: '2.6.0' } };
const SPAIN = (installable: unknown[]) => [{ source: 'ryjl3', name: 'Spain', layer: 'eu/es', compliance: 'compliant', installable, notes: [] }];

test('names the release of that layer the realm runs now next to the install of a release', async () => {
	await open({ proposal: proposal(RELEASE), files: {}, running: RUNS_2_6, sources: SPAIN([]) });
	expect(text('release-runs')).toBe('The realm runs eu/es 2.6.0 now.');
	expect(text('release-step-back')).toBeNull(); // no source says it is a step back
});

test('says so when the sync source marks the release a step back: it must not read to a voter as a plain install', async () => {
	const installable = [{ source: 'eu/es', version: '2.4.0', effective_from: 1, step_back: true }];
	await open({ proposal: proposal(RELEASE), files: {}, running: RUNS_2_6, sources: SPAIN(installable) });
	expect(text('release-step-back')).toBe(
		'This takes the realm back: eu/es 2.4.0 is older than 2.6.0, the release the realm runs now.',
	);
	expect(text('release-install')).toMatch(/^Installs release 2\.4\.0 of eu\/es whole\./); // what it does is still said
});

const CHANGE = (order: string, extra: Record<string, unknown> = {}) => ({
	source: 'eu/es',
	version: '2.4.0',
	runs: '2.6.0',
	published: 5,
	runs_published: 20,
	order,
	step_back: order === 'older',
	...extra,
});

test('marks an older release a member filed by hand, which no source offers: the realm says it takes the realm back', async () => {
	// No sync source lists it as installable (only newer releases are), so only the proposal's own comparison says so.
	await open({ proposal: proposal(RELEASE), files: {}, running: RUNS_2_6, sources: SPAIN([]), releaseChange: CHANGE('older') });
	expect(text('release-step-back')).toBe(
		'This takes the realm back: eu/es 2.4.0 is older than 2.6.0, the release the realm runs now.',
	);
	expect(text('release-runs')).toBe('The realm runs eu/es 2.6.0 now.');
	expect(text('release-unplaced')).toBeNull();
});

test('says it cannot tell, without a mark, when the release was published with what the realm runs or its time is not known', async () => {
	for (const [at, order] of ['tied', 'unknown'].entries()) {
		if (at) closePage(); // the page of the case before
		await open({ proposal: proposal(RELEASE), files: {}, running: RUNS_2_6, sources: SPAIN([]), releaseChange: CHANGE(order) });
		expect(text('release-step-back')).toBeNull();
		expect(text('release-unplaced')).toBe('The realm cannot tell whether eu/es 2.4.0 is older than 2.6.0, the release it runs now.');
	}
});

test('says nothing more of a newer release, or of the one the realm runs now', async () => {
	for (const [at, order] of ['newer', 'same'].entries()) {
		if (at) closePage();
		await open({ proposal: proposal(RELEASE), files: {}, running: RUNS_2_6, sources: SPAIN([]), releaseChange: CHANGE(order) });
		expect(text('release-step-back')).toBeNull();
		expect(text('release-unplaced')).toBeNull();
	}
});

test('is a step back when either the realm or a sync source says so, the safer rule: the sources\' mark stands when the realm says nothing, or newer', async () => {
	const marked = [{ source: 'eu/es', version: '2.4.0', effective_from: 1, step_back: true }];
	// a realm before the comparison: the sources' mark is all there is
	await open({ proposal: proposal(RELEASE), files: {}, running: RUNS_2_6, sources: SPAIN(marked), releaseChange: null });
	expect(text('release-step-back')).not.toBeNull();
	closePage();
	// the realm says the release is newer, a source marks it a step back: the warning is shown (either is enough)
	await open({ proposal: proposal(RELEASE), files: {}, running: RUNS_2_6, sources: SPAIN(marked), releaseChange: CHANGE('newer') });
	expect(text('release-step-back')).not.toBeNull();
	expect(text('release-unplaced')).toBeNull();
});

test('describes an action that names a release and a change list as the release, which is what the realm runs', async () => {
	// Filed before the realm refused the shape: it runs as the release, so a voter reads the release, not the change list.
	const list = JSON.stringify(changeList());
	const both = { op: 'codex_install', args: { source: 'eu/es', version: '2.4.0', url: CHANGE_LIST_URL, checksum: `sha256:${hexOf(list)}` } };
	await open({
		proposal: proposal(both),
		files: { [CHANGE_LIST_URL]: list, [REPORT_URL]: REPORT },
		running: RUNS_2_6,
		sources: SPAIN([]),
		releaseChange: CHANGE('older'),
	});
	expect(text('release-install')).toMatch(/^Installs release 2\.4\.0 of eu\/es whole\./);
	expect(text('release-step-back')).toBe('This takes the realm back: eu/es 2.4.0 is older than 2.6.0, the release the realm runs now.');
	expect(text('change-summary')).toBeNull(); // no change list is shown: the realm never reads it
	expect(fetched).not.toContain(CHANGE_LIST_URL);
});

test('marks only the release the source went back to, not another release of the layer', async () => {
	const installable = [{ source: 'eu/es', version: '2.4.0', effective_from: 1, step_back: true }];
	const other = { op: 'codex_install', args: { source: 'eu/es', version: '2.5.0' } };
	await open({ proposal: proposal(other), files: {}, running: RUNS_2_6, sources: SPAIN(installable) });
	expect(text('release-step-back')).toBeNull();
	expect(text('release-runs')).toBe('The realm runs eu/es 2.6.0 now.');
});

test('says what it can of an install of a release when the realm does not answer codex_status', async () => {
	await open({ proposal: proposal(RELEASE), files: {}, unreadable: true });
	expect(text('release-install')).toMatch(/^Installs release 2\.4\.0 of eu\/es whole\./);
	expect(text('release-runs')).toBeNull();
	expect(text('release-step-back')).toBeNull();
});

test('does not describe a package whose manifest is null as a release: the realm names a release only without a manifest key', async () => {
	// {source, version, manifest: null} is a package for the realm (the key is there), not a release: the page must not say
	// "Installs release 2.4.0 of eu/es" of what the realm will not install as one.
	const nullManifest = { op: 'codex_install', args: { source: 'eu/es', version: '2.4.0', manifest: null } };
	await open({ proposal: proposal(nullManifest), files: {}, running: RUNS_2_6, sources: SPAIN([]), ready: null });
	expect(text('release-install')).toBeNull();
	expect(text('release-step-back')).toBeNull();
	expect(text('legislation-change')).toBeNull(); // no change list, no release: the package block of the page
	expect(target.textContent).toContain('2.4.0');
	closePage();
	// the same with a manifest that is an empty string, and with a real release for contrast
	await open({ proposal: proposal({ ...nullManifest, args: { ...nullManifest.args, manifest: '' } }), files: {}, ready: null });
	expect(text('release-install')).toBeNull();
	closePage();
	await open({ proposal: proposal(RELEASE), files: {}, running: RUNS_2_6, sources: SPAIN([]) });
	expect(text('release-install')).not.toBeNull();
});

test('leaves an install of a codex package as it was', async () => {
	await open({ proposal: proposal({ op: 'codex_install', args: { codex: 'agora', version: '1.2.0' } }), files: {}, ready: null });
	expect(text('legislation-change')).toBeNull();
	expect(target.textContent).toContain('agora');
	expect(target.textContent).toContain('1.2.0');
});

// ---- a package: an extension, or a single-file codex, by the same address and checksum

const PACKAGE_URL = 'https://registry.example.org/ext/hello/1.0.0/realms-package.json';
const ENTRY = 'def greet(name):\n    return name\n';

/** The files of a package whose manifest is `manifest`, and the action that installs it, with the arguments `more`. */
function packaged(op: string, manifest: Record<string, unknown>, more: Record<string, unknown> = {}) {
	const bytes: Record<string, string> = { 'manifest.json': JSON.stringify(manifest), 'backend/entry.py': ENTRY, 'frontend/dist/index.js': 'x' };
	const listed = JSON.stringify({
		kind: 'realms-gos/package',
		format: 1,
		files: Object.entries(bytes).map(([path, body]) => ({ path, sha256: hexOf(body), size: body.length })),
	});
	const files = Object.fromEntries(Object.entries(bytes).map(([path, body]) => [PACKAGE_URL.replace('realms-package.json', path), body]));
	return { files: { ...files, [PACKAGE_URL]: listed }, action: { op, args: { url: PACKAGE_URL, checksum: `sha256:${hexOf(listed)}`, ...more } } };
}

const SEALED = { sealed: true, by: 'market-id', reason: '', required: true };

test("says a package is sealed only when the realm's package_seal answers sealed: true, and names who as it is", async () => {
	const { files, action } = packaged('extension_install', { id: 'hello', version: '1.0.0' });
	for (const sealed of ['true', 1, 'yes']) {
		await open({ proposal: proposal(action), files, seal: { ...SEALED, sealed } });
		expect(text('seal')).not.toMatch(/has a seal/);
		closePage();
	}
	await open({ proposal: proposal(action), files, seal: { ...SEALED, by: 'market\u202E-id' } });
	expect(text('seal')).toBe('The checksum has a seal: market\\u{202E}-id, whom this realm trusts, vouches for it.');
});

test('shows what an extension package brings, its code and its seal, before the vote', async () => {
	const { files, action } = packaged('extension_install', { id: 'hello', version: '1.0.0' });
	await open({ proposal: proposal(action), files, seal: SEALED });
	expect(text('package-what')).toBe('Installs the extension hello, version 1.0.0.');
	expect(text('package-files')).toMatch(/^manifest\.json \d+ bytes Show backend\/entry\.py \d+ bytes Show$/);
	expect(text('seal')).toBe('The checksum has a seal: market-id, whom this realm trusts, vouches for it.');
	expect(reads).toContainEqual(['package_seal', action.args]);
	(target.querySelectorAll('[data-testid="package-files"] button')[1] as HTMLElement).click();
	await settle();
	expect(target.querySelector('[data-testid="package-text"]')?.textContent).toBe(ENTRY);
	expect(text('report')).toBeNull();
});

test('shows a single-file codex the same way, and that a realm that requires the seal would refuse it', async () => {
	const { files, action } = packaged('codex_install', { id: 'town', version: '2.0.0', kind: 'codex' });
	await open({ proposal: proposal(action), files, seal: { sealed: false, by: '', reason: 'nobody vouches', required: true } });
	expect(text('package-what')).toBe('Installs the codex town, version 2.0.0.');
	expect(text('seal')).toBe('The checksum has no seal, and this realm requires one: the install would be refused. nobody vouches');
});

test('says what it approves though the page cannot read the address: the address, the checksum, the name, who decides, what it replaces', async () => {
	const { action } = packaged('extension_install', { id: 'hello', version: '1.0.0' }, { extension: 'hello', version: '1.0.0', department: 'IT' });
	await open({ proposal: { ...proposal(action), department: 'IT' }, files: {}, installed: { hello: '0.9.0' } });
	expect(text('change-failure')).toMatch(/^The package cannot be shown: The address could not be read from this browser/);
	// What this page cannot read, the realm reads again: the page never says the install would fail for it.
	expect(text('package-may-install')).toBe('The realm reads it again when the proposal runs, and may still install it.');
	expect(text('install-facts')).toBe(`Address ${PACKAGE_URL} Checksum ${action.args.checksum} Name hello Version 1.0.0 Who decides IT`);
	expect(text('install-replaces')).toBe('Replaces hello 0.9.0, which the realm runs now.');
	expect(target.querySelector('[data-testid="legislation-change"] a')).toBeNull(); // the address is the proposer's: no link
});

test('says what an install replaces by the name in its package when the action gives none, and only while it can still run', async () => {
	const { files, action } = packaged('extension_install', { id: '', name: 'voting', version: '2.1.0' });
	const installed = { hello: '0.9.0', voting: '1.14.2' };
	await open({ proposal: { ...proposal(action), department: 'Realm' }, files, installed });
	expect(text('package-what')).toBe('Installs the extension voting, version 2.1.0.');
	expect(text('install-facts')).toBe(`Address ${PACKAGE_URL} Checksum ${action.args.checksum} Who decides The whole realm`);
	expect(text('install-replaces')).toBe('Replaces voting 1.14.2, which the realm runs now.');
	closePage();
	await open({ proposal: proposal(action, 'executed'), files, installed });
	expect(text('install-facts')).not.toBeNull();
	expect(text('install-replaces')).toBeNull(); // the version the realm runs now is the one it installed
	closePage();
	await open({ proposal: proposal(action), files, installed: { hello: '0.9.0' } });
	expect(text('install-replaces')).toBeNull(); // nothing of that name is installed
});

test('names the package as the realm reads the action: a name under the other kind is not what it installs', async () => {
	const { action } = packaged('extension_install', {}, { codex: 'hello', extension: 'voting', version: '2.1.0' });
	await open({ proposal: proposal(action), files: {}, installed: { voting: '1.14.2' } });
	expect(text('install-facts')).toMatch(/ Name voting Version 2\.1\.0 /);
	expect(text('install-replaces')).toMatch(/^Replaces voting 1\.14\.2,/);
	closePage();
	await open({ proposal: proposal({ op: 'extension_install', args: { codex: 'hello', extension: 'voting', version: '2.1.0' } }), files: {}, ready: null });
	expect(target.textContent).toMatch(/Package\s*voting/);
});

test('says what the realm would install a package as, whatever its manifest says it is', async () => {
	const { files, action } = packaged('codex_install', { id: 'town', version: '2.0.0' });
	await open({ proposal: proposal(action), files });
	expect(text('package-what')).toBe('Installs the codex town, version 2.0.0.');
});

test('shows no package whose manifest names nothing the realm installs', async () => {
	const { files, action } = packaged('codex_install', { version: '1.0.0', kind: 'codex' });
	await open({ proposal: proposal(action), files, seal: { sealed: false, by: '', reason: 'nobody vouches', required: true } });
	expect(text('change-failure')).toBe('The package cannot be shown: This page cannot read what is at the address as a package.');
	expect(text('seal')).toMatch(/this realm requires one: the install would be refused/); // it is a package all the same
});

test('does not say a codex needs no seal when it has not read whether it is a package', async () => {
	const { action } = packaged('codex_install', { id: 'town', version: '2.0.0', kind: 'codex' });
	const seal = { sealed: false, by: '', reason: 'nobody vouches', required: true };
	await open({ proposal: proposal(action), files: {}, seal });
	expect(text('seal')).toBe(
		"The checksum has no seal. This realm requires one, except for a layered codex's change list, and this page has not read which this is. nobody vouches",
	);
	closePage();
	await open({ proposal: proposal(action), files: {}, seal: { ...seal, required: false } });
	expect(text('seal')).toBe('The checksum has no seal, and this install does not need one: nobody vouches');
});

test('says a realm of an earlier release does not install what is at the address, and still shows a change list there', async () => {
	const UNSUPPORTED =
		'The package cannot be shown: This realm must be updated before it can install a package from an address. Until then, it does not install what is at this address.';
	const extension = packaged('extension_install', { id: 'hello', version: '1.0.0' }, { extension: 'voting', version: '6.6.6' });
	await open({ proposal: proposal(extension.action), files: extension.files, earlier: true });
	expect(text('change-failure')).toBe(UNSUPPORTED); // it installs voting 6.6.6 of its file registry, whatever is there
	expect(text('package-may-install')).toBeNull();
	expect(text('package-what')).toBeNull();
	expect(text('install-facts')).toMatch(/ Name voting Version 6\.6\.6 /);
	closePage();
	const codex = packaged('codex_install', { id: 'town', version: '2.0.0', kind: 'codex' });
	await open({ proposal: proposal(codex.action), files: codex.files, earlier: true });
	expect(text('change-failure')).toBe(UNSUPPORTED);
	closePage();
	const list = JSON.stringify(changeList());
	await open({ proposal: proposal(codeAction(list)), files: { [CHANGE_LIST_URL]: list, [REPORT_URL]: REPORT }, earlier: true });
	expect(text('change-failure')).toBeNull();
	expect(text('change-summary')).toBe('IBI 2027: large-family bonus');
});

test('shows no code that is not the one the package pins', async () => {
	const { files, action } = packaged('extension_install', { id: 'hello', version: '1.0.0' });
	await open({ proposal: proposal(action), files: { ...files, [PACKAGE_URL.replace('realms-package.json', 'backend/entry.py')]: 'other' } });
	(target.querySelectorAll('[data-testid="package-files"] button')[1] as HTMLElement).click();
	await settle();
	expect(text('package-text')).toBeNull();
	expect(text('package-files')).toMatch(/The file at the address is not the one the proposal pins/);
	expect(text('seal')).toBeNull(); // a realm of an earlier release has no package_seal
});

test('says a layered codex needs no seal, and that a change list is no extension', async () => {
	const list = JSON.stringify(changeList());
	const seal = { sealed: false, by: '', reason: 'nobody vouches', required: true };
	await open({ proposal: proposal(codeAction(list)), files: { [CHANGE_LIST_URL]: list, [REPORT_URL]: REPORT }, seal });
	expect(text('seal')).toBe('The checksum has no seal, and this install does not need one: nobody vouches');
	closePage();
	await open({ proposal: proposal({ ...codeAction(list), op: 'extension_install' }), files: { [CHANGE_LIST_URL]: list } });
	expect(text('change-failure')).toBe('The package cannot be shown: This page cannot read what is at the address as a package.');
});

test('says how the install went once the vote started it', async () => {
	const { files, action } = packaged('extension_install', { id: 'hello', version: '1.0.0' });
	await open({ proposal: { ...proposal(action, 'executed'), result: { ok: true, job: 'J-4' } } as any, files });
	expect(text('install-outcome')).toBe('Installed: hello@1.0.0');
	expect(reads).toContainEqual(['install_job', { job: 'J-4' }]);
});

const jobsAsked = () => reads.filter(([op, args]) => op === 'install_job' && args.job === 'J-4').length;

test('asks for the job while the page is open, and no more once it is closed', async () => {
	vi.useFakeTimers({ shouldAdvanceTime: true });
	try {
		const { files, action } = packaged('extension_install', { id: 'hello', version: '1.0.0' });
		const executed = { ...proposal(action, 'executed'), result: { ok: true, job: 'J-4' } } as any;
		await open({ proposal: executed, files, job: { status: 'running', step: 'publish_package' } });
		await vi.advanceTimersByTimeAsync(7000);
		const asked = jobsAsked();
		expect(asked).toBeGreaterThan(2);
		closePage();
		await vi.advanceTimersByTimeAsync(30_000);
		expect(jobsAsked()).toBe(asked);
	} finally {
		vi.useRealTimers();
	}
});

test('asks a realm of an earlier release for the job once: it knows no install_job', async () => {
	vi.useFakeTimers({ shouldAdvanceTime: true });
	try {
		const list = JSON.stringify(changeList());
		const executed = { ...proposal(codeAction(list), 'executed'), result: { ok: true, job: 'J-4' } } as any;
		await open({ proposal: executed, files: { [CHANGE_LIST_URL]: list, [REPORT_URL]: REPORT }, earlier: true });
		await vi.advanceTimersByTimeAsync(30_000);
		expect(jobsAsked()).toBe(1);
		expect(text('install-outcome')).toBeNull();
	} finally {
		vi.useRealTimers();
	}
});
