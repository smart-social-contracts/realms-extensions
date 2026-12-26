// The realm-wide votes tab takes each vote's ballot from federal_vote_list `proposal`, the proposal the realm names as
// the vote's local leg. A member's proposal titled like a leg ("FV-1: …") is never taken for one, and a vote the realm
// holds no ballot for yet shows as open with nothing to vote on. These tests mount the tab on a fake realm.
import { mount, tick, unmount } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';
import FederalVotes from './FederalVotes.svelte';

let target: HTMLElement;
let page: ReturnType<typeof mount> | undefined;
let asked: [string, any][];
let opened: string[];

const settle = (ms = 50) => new Promise((resolve) => setTimeout(resolve, ms));
const text = () => target.textContent ?? '';
const buttons = (name: string) => [...target.querySelectorAll('button')].filter((b) => b.textContent?.trim() === name);

const VOTES = [
	{ id: 'FV-1', status: 'open', deadline: 4_102_444_800, proposal: 'P-2', action: { op: 'governance_update', title: 'Adopt tax policy 3', args: { voting_threshold: 60 } } },
	{ id: 'FV-2', status: 'open', deadline: 4_102_444_800, proposal: '', action: { op: 'codex_uninstall', title: 'Uninstall the codex', args: {} } },
];

const replies: Record<string, (args: any) => unknown> = {
	federal_vote_list: () => ({ ok: true, votes: VOTES, next: null }),
	// A member's own proposal, titled like the first vote's leg and older than it: never a ballot.
	proposal_list: () => ({ ok: true, proposals: [{ id: 'P-1', title: 'FV-1: Adopt tax policy 3', status: 'voting' }], next: null }),
	proposal_get: ({ proposal }) => ({ ok: true, proposal: { id: proposal, status: 'voting' }, tally: { yes: 1, no: 0, abstain: 0 }, eligible: 3 }),
};

async function open(search = '') {
	asked = [];
	opened = [];
	window.history.replaceState(null, '', `/extensions/voting${search}`);
	const ctx = {
		read: async (op: string, args: any) => (asked.push([op, args]), replies[op]?.(args) ?? { ok: false }),
		run: async () => ({ ok: false }),
	};
	target = document.body.appendChild(document.createElement('div'));
	page = mount(FederalVotes, { target, props: { ctx, onopenleg: (id: string) => opened.push(id) } });
	await settle();
	await tick();
}

afterEach(() => {
	if (page) unmount(page);
	page = undefined;
	target?.remove();
});

test("a vote's ballot is the proposal the realm names, never one titled like it", async () => {
	await open();
	expect(asked.map(([op]) => op)).not.toContain('proposal_list');
	expect(text()).toContain('Local ballot: P-2');
	buttons('Vote on this quarter')[0]?.click();
	expect(opened).toEqual(['P-2']);
	expect(text()).not.toContain('P-1');
});

test('a vote the realm holds no ballot for yet is listed as open, with nothing to vote on', async () => {
	await open();
	const lines = [...target.querySelectorAll('[data-testid="ballot-line"]')].map((l) => l.textContent?.trim());
	expect(lines).toEqual(['No ballot here yet', 'Local ballot: P-2']); // newest first: FV-2, then FV-1
	expect(buttons('Vote on this quarter')).toHaveLength(1);
	expect(text()).not.toMatch(/not available|error/i);
});

test('opening a vote with no ballot reads no proposal and shows no error', async () => {
	await open('?federal=FV-2');
	expect(asked.filter(([op]) => op === 'proposal_get')).toEqual([]);
	expect(target.querySelector('[data-testid="no-ballot"]')).not.toBeNull();
	expect(text()).toContain('Open');
	expect(text()).not.toContain('was not found');
	expect(target.querySelector('[data-testid="vote-action"]')?.textContent).toContain('codex_uninstall');
});

test("opening a vote with a ballot reads that ballot's tally", async () => {
	await open('?federal=FV-1');
	expect(asked.filter(([op]) => op === 'proposal_get').map(([, args]) => args.proposal)).toEqual(['P-2']);
	expect(text()).toContain("This realm's ballot");
});

test('a federal link whose id does not decode twice opens the tab', async () => {
	await open('?federal=%25');
	expect(text()).toContain('Realm-wide vote % was not found');
});
