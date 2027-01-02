<script module lang="ts">
	import { httpsHref } from '../frontend/safe-markdown.ts';

	/** Where a token lives: its ledger and, where it has them, its index canister and its own website (`page`). */
	export type TokenPlaces = { ledger?: string; indexer?: string; page?: string };

	const DASHBOARD = 'https://dashboard.internetcomputer.org/canister/';
	const CANISTER = /^[a-z0-9]{5}(-[a-z0-9]{5})*-cai$/;

	/** The places of the token on `ledger`, from the lists the realm gives (`token_catalog`, `treasury_view`). They are
	 * matched by ledger: a realm's own token may have the symbol of a listed one. */
	export function placesOf(ledger: string, ...lists: unknown[]): TokenPlaces {
		const id = ledger.trim();
		const same = lists.flatMap((list) => (Array.isArray(list) ? list : [])).filter((entry) => id && entry?.ledger === id);
		const first = (key: string) => same.map((entry) => entry[key]).find(Boolean);
		return { ledger: id, indexer: first('indexer'), page: first('page') };
	}

	function linksOf({ ledger = '', indexer = '', page }: TokenPlaces) {
		const website = httpsHref(page);
		const canisters = [['Ledger', ledger], ['Index', indexer === ledger ? '' : indexer]];
		return [
			...(website ? [{ label: 'Website', href: website, canister: '' }] : []),
			...canisters
				.filter(([, id]) => CANISTER.test(id))
				.map(([label, id]) => ({ label, href: DASHBOARD + id, canister: id })),
		];
	}
</script>

<script lang="ts">
	let { places }: { places: TokenPlaces } = $props();

	let links = $derived(linksOf(places));
	let copied = $state('');

	async function copy(id: string) {
		try {
			await navigator.clipboard.writeText(id);
			copied = id;
			setTimeout(() => (copied = ''), 2000);
		} catch {}
	}
</script>

{#if links.length}
	<div class="mt-1 flex flex-wrap items-center gap-2 text-xs" data-testid="token-links">
		{#each links as { label, href, canister } (label)}
			<span class="flex flex-wrap items-center gap-1 mr-2">
				<a {href} target="_blank" rel="noopener noreferrer" class="font-medium text-blue-600 dark:text-blue-400 hover:underline">{label} ↗</a>
				{#if canister}
					<span class="font-mono text-gray-500 dark:text-gray-400">{canister}</span>
					<button type="button" onclick={() => copy(canister)} aria-label="Copy the {label} canister ID" class="text-gray-500 dark:text-gray-400 hover:underline">
						{copied === canister ? 'Copied!' : 'Copy'}
					</button>
				{/if}
			</span>
		{/each}
	</div>
{/if}
