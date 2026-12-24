// The list opens on the newest proposals (proposal_list `newest_first`), and Active first shows every open vote before any
// closed one, wherever it is in the realm's list. A realm that does not know the argument lists from the oldest up, as the
// page always asked. These tests mount the real page on a fake realm of 45 proposals, of which only P-3 and P-44 are open.
import { mount, unmount } from 'svelte';
import { writable } from 'svelte/store';
import { afterEach, expect, test, vi } from 'vitest';
import en from '../../frontend/i18n/locales/extensions/voting/en.json';
import Voting from './Voting.svelte';

const FUTURE = 4_102_444_800;
const OPEN = new Set([3, 44]);
const COUNT = 45;

let target: HTMLElement;
let page: ReturnType<typeof mount> | undefined;
let asked: [string, any][];

const settle = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms));
const listCalls = () => asked.filter(([op]) => op === 'proposal_list').map(([, args]) => args);
/** The proposals on the screen, in order. */
const shown = () => [...target.querySelectorAll('h3')].map((h) => h.textContent?.trim()).filter((t) => /^Proposal \d+$/.test(t ?? ''));
const button = (name: string) => [...target.querySelectorAll('button')].find((b) => b.textContent?.trim() === name);

const proposal = (n: number) => ({
	id: `P-${n}`,
	title: `Proposal ${n}`,
	proposer: 'alice',
	status: OPEN.has(n) ? 'voting' : 'executed',
	opens_at: n * 100,
	deadline: OPEN.has(n) ? FUTURE : n * 100 + 50,
	description: '',
});

/**
 * proposal_list as realms-gos answers it: from the oldest up from ``from``, or with ``newest_first`` from ``from`` (default
 * the newest) down, `next` going down. ``knows`` false: a realm from before the argument, which ignores it. ``shortAt``:
 * the realm stops a status page there (its read limit), short, with `next` going on.
 */
function realm({ knows = true, shortAt = 0 } = {}) {
	return ({ from, count = 100, status, newest_first }: any) => {
		const keep = (n: number) => !status || proposal(n).status === status;
		if (newest_first && knows) {
			const ids: number[] = [];
			let n = from ?? COUNT;
			for (; n >= 1 && ids.length < count; n--) {
				if (status && shortAt && n === shortAt && ids.length) break;
				if (keep(n)) ids.push(n);
			}
			return { ok: true, proposals: ids.map(proposal), next: n >= 1 ? n : null };
		}
		const start = from ?? 1;
		const ids = Array.from({ length: count }, (_, i) => start + i).filter((n) => n <= COUNT && keep(n));
		return { ok: true, proposals: ids.map(proposal), next: start + count <= COUNT ? start + count : null };
	};
}

async function open(list: (args: any) => unknown) {
	asked = [];
	window.matchMedia = (() => ({ matches: false })) as unknown as typeof window.matchMedia; // jsdom has none
	vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => en }));
	const replies: Record<string, (args: any) => unknown> = {
		proposal_list: list,
		proposal_get: ({ proposal: id }) => ({
			ok: true,
			proposal: proposal(Number(String(id).slice(2))),
			tally: { yes: 0, no: 0, abstain: 0 },
			eligible: 3,
			votes: [],
			next: null,
		}),
		department_list: () => ({ ok: true, departments: [{ id: 'Realm', is_root: true }] }),
	};
	const ctx = {
		read: async (op: string, args: any) => (asked.push([op, args]), replies[op]?.(args) ?? { ok: false }),
		run: async () => ({ ok: false }),
		principal: writable('carla'),
		locale: writable('en'),
	};
	target = document.body.appendChild(document.createElement('div'));
	page = mount(Voting, { target, props: { ctx } });
	await vi.waitFor(() => expect(shown().length).toBeGreaterThan(0), { timeout: 3000 });
	await settle();
}

async function sortBy(value: string) {
	const select = target.querySelector('select[aria-label="Sort proposals"]') as HTMLSelectElement;
	select.value = value;
	select.dispatchEvent(new Event('change', { bubbles: true }));
	await settle(200);
}

afterEach(() => {
	if (page) unmount(page);
	page = undefined;
	target?.remove();
	vi.unstubAllGlobals();
});

test('Most recent opens on the newest proposals, and pages on downwards', async () => {
	await open(realm());
	expect(listCalls()[0]).toEqual({ newest_first: true, count: 30 });
	expect(shown().slice(0, 3)).toEqual(['Proposal 45', 'Proposal 44', 'Proposal 43']);
	button('Load more proposals')?.click();
	await settle(200);
	expect(listCalls().at(-1)).toEqual({ newest_first: true, from: 15, count: 30 });
});

test('Active first shows every open vote before any closed one, P-3 too', async () => {
	await open(realm());
	await sortBy('active_first');
	const calls = listCalls();
	expect(calls).toContainEqual({ newest_first: true, count: 30, status: 'voting' });
	expect(shown().slice(0, 3)).toEqual(['Proposal 44', 'Proposal 3', 'Proposal 45']);
});

test('Active first follows `next` past a page the realm cut short', async () => {
	await open(realm({ shortAt: 20 }));
	await sortBy('active_first');
	const byStatus = listCalls().filter((args) => args.status === 'voting');
	expect(byStatus).toEqual([
		{ newest_first: true, count: 30, status: 'voting' },
		{ newest_first: true, from: 20, count: 30, status: 'voting' },
	]);
	expect(shown().slice(0, 2)).toEqual(['Proposal 44', 'Proposal 3']);
});

test('Oldest first asks as the page always did', async () => {
	await open(realm());
	await sortBy('oldest');
	expect(listCalls().at(-1)).toEqual({ from: 1, count: 30 });
	expect(shown().slice(0, 2)).toEqual(['Proposal 1', 'Proposal 2']);
});

test('a realm that does not know newest_first lists from the oldest up, as before', async () => {
	await open(realm({ knows: false }));
	expect(shown().slice(0, 2)).toEqual(['Proposal 30', 'Proposal 29']);
	button('Load more proposals')?.click();
	await settle(200);
	expect(listCalls().at(-1)).toEqual({ newest_first: true, from: 31, count: 30 });
	expect(shown()[0]).toBe('Proposal 45');
});
