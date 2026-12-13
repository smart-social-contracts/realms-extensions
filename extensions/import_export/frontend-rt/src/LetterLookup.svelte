<script lang="ts">
	/** One person's letter: what became of it, and what the office can do when it is lost or stolen. */
	let {
		call,
		canRemake,
		remake,
		notify,
	}: {
		call: (name: string, args: Record<string, unknown>, read?: boolean) => Promise<any>;
		/** Whether the census row of this id is at hand, with the name and address a new letter needs. */
		canRemake: (id: string) => boolean;
		remake: (id: string) => Promise<void>;
		notify: (text: string, type?: 'success' | 'error') => void;
	} = $props();

	type Found = { status: string; invite: string; user: string; quarter: string };

	const STATUS: Record<string, string> = {
		none: 'No letter was made for this id.',
		waiting: 'The letter was made and nobody has used its code yet.',
		lapsed: 'The code lapsed before anybody used it.',
		cancelled: 'The code was cancelled.',
		joined: 'A member joined with this letter.',
	};

	let id = $state('');
	let asked = $state('');
	let found: Found | null = $state(null);
	let busy = $state(false);

	async function attempt(work: () => Promise<void>) {
		busy = true;
		try {
			await work();
		} catch (e: any) {
			notify(e?.message || 'The realm did not answer', 'error');
		} finally {
			busy = false;
		}
	}

	async function look() {
		asked = id.trim();
		found = null;
		if (asked) found = await call('census_record_get', { record: asked });
	}

	async function cancel(invite: string) {
		await call('invite_revoke', { invite }, false);
		await look();
	}

	async function replace() {
		await remake(asked);
		await look();
	}
</script>

<div class="border-t border-gray-100 pt-6">
	<h2 class="text-lg font-semibold mb-2">One person's letter</h2>
	<p class="text-sm text-gray-500 mb-3">
		For a letter that is lost, stolen or not for the person who got it. Look it up by the person's id in the census.
	</p>
	<form class="flex flex-wrap gap-2" onsubmit={(e) => { e.preventDefault(); attempt(look); }}>
		<input type="text" bind:value={id} placeholder="Census id" class="px-3 py-2 border border-gray-300 rounded-lg text-sm" data-testid="letter-lookup" />
		<button type="submit" disabled={busy || !id.trim()} class="px-4 py-2 border border-gray-300 text-sm rounded-lg hover:bg-gray-50 disabled:opacity-50">Look up</button>
	</form>
	{#if found}
		<div class="mt-3 p-4 bg-gray-50 rounded-lg text-sm" data-testid="letter-found">
			<p>{STATUS[found.status] ?? found.status}</p>
			{#if found.user}
				<p class="mt-1 text-gray-600 break-all">Account: <span class="font-mono text-xs">{found.user}</span></p>
				<p class="mt-1 text-gray-600 break-all">Joined realm canister: <span class="font-mono text-xs">{found.quarter}</span></p>
				<p class="mt-2 text-gray-500">If somebody else used this letter, ban that account in User Management, and verify the person yourself.</p>
			{:else}
				<div class="mt-3 flex flex-wrap gap-2">
					{#if found.status === 'waiting'}
						<button type="button" disabled={busy} onclick={() => attempt(() => cancel(found!.invite))} class="px-3 py-1.5 border border-gray-300 rounded-lg hover:bg-white disabled:opacity-50">Cancel the code</button>
					{/if}
					<button type="button" disabled={busy || !canRemake(asked)} onclick={() => attempt(replace)} class="px-3 py-1.5 border border-gray-300 rounded-lg hover:bg-white disabled:opacity-50">Make a new letter</button>
				</div>
				{#if !canRemake(asked)}
					<p class="mt-2 text-gray-500">To make a new letter, load the census file with this person above.</p>
				{:else if found.status === 'waiting'}
					<p class="mt-2 text-gray-500">A new letter cancels the one before.</p>
				{/if}
			{/if}
		</div>
	{/if}
</div>
