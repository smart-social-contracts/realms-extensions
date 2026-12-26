// A proposal is voted on from its page only once the page has read what it does (proposal_get). When that read fails,
// the page says the action is unknown and offers no vote, rather than showing the list's row as a proposal with nothing
// to do. A link whose id does not decode twice opens the page. These tests mount the real page on a fake realm.
import { mount, unmount } from 'svelte';
import { writable } from 'svelte/store';
import { afterEach, expect, test, vi } from 'vitest';
import en from '../../frontend/i18n/locales/extensions/voting/en.json';
import Voting from './Voting.svelte';

const FUTURE = 4_102_444_800;

let target: HTMLElement;
let page: ReturnType<typeof mount> | undefined;
let detailAnswers: boolean;

const settle = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms));
const button = (name: string) => [...target.querySelectorAll('button')].find((b) => b.textContent?.trim() === name);
const voteButtons = () => target.querySelectorAll('button[data-vote]');

const row = { id: 'P-1', title: 'Pay the builders', proposer: 'alice', status: 'voting', opens_at: 100, deadline: FUTURE, description: '' };

async function open(search = '') {
	window.history.replaceState(null, '', `/extensions/voting${search}`);
	window.matchMedia = (() => ({ matches: false })) as unknown as typeof window.matchMedia; // jsdom has none
	vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => en }));
	const replies: Record<string, (args: any) => unknown> = {
		proposal_list: () => ({ ok: true, proposals: [row], next: null }),
		proposal_get: ({ proposal }) =>
			detailAnswers && proposal === row.id
				? {
						ok: true,
						proposal: { ...row, action: { op: 'transfer_create', args: { fund: 'ROOT', to: 'bob', amount: 5, symbol: 'REALM' } } },
						tally: { yes: 0, no: 0, abstain: 0 },
						eligible: 3,
						votes: [],
						next: null,
					}
				: { ok: false, error: 'unavailable' },
		department_list: () => ({ ok: true, departments: [{ id: 'Realm', is_root: true }] }),
	};
	const ctx = {
		read: async (op: string, args: any) => replies[op]?.(args) ?? { ok: false },
		run: async () => ({ ok: false }),
		principal: writable('carla'),
		locale: writable('en'),
	};
	target = document.body.appendChild(document.createElement('div'));
	page = mount(Voting, { target, props: { ctx } });
	await settle(300);
}

afterEach(() => {
	if (page) unmount(page);
	page = undefined;
	target?.remove();
	vi.unstubAllGlobals();
});

test('a proposal whose action could not be read says so and is not voted on from its page', async () => {
	detailAnswers = false;
	await open();
	button('View')?.click();
	await settle(200);
	expect(target.querySelector('[data-testid="action-unknown"]')).not.toBeNull();
	expect(target.querySelector('[data-testid="action-unread"]')).not.toBeNull();
	expect(voteButtons()).toHaveLength(0);
});

test('once the action reads, the page shows it and offers the vote', async () => {
	detailAnswers = false;
	await open();
	button('View')?.click();
	await settle(200);
	detailAnswers = true;
	button('Try again')?.click();
	await settle(200);
	expect(target.querySelector('[data-testid="action-unknown"]')).toBeNull();
	expect(target.textContent).toContain('Proposal action');
	expect(voteButtons().length).toBe(3);
});

test('a proposal link whose id does not decode twice opens the page', async () => {
	detailAnswers = true;
	await open('?p=%25'); // the id is "%": decoding it again throws
	expect(target.textContent).toContain('Pay the builders');
});
