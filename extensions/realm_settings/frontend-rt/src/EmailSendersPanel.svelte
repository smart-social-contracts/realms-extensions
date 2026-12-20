<script lang="ts">
	import { onMount } from 'svelte';
	import { t } from './lib/i18n';
	import { opCaller, proposalOf, refusalText, refusedPermission } from './ops';
	import {
		ALL_TOPICS,
		NAME_MAX,
		SENDERS_MAX,
		TOPICS_MAX,
		configureArgs,
		emailSettingsOf,
		mailErrorKey,
		parseTopics,
		removedSenders,
		senderProblem,
		topicsProblem,
		type EmailSettings,
		type Sender,
	} from './emailSenders';

	type Change = { op: string; args: Record<string, unknown> };

	let {
		ctx,
		addToast,
		direct,
		policy,
		governedBy,
		onpropose,
	}: {
		ctx: any;
		addToast: (message: string, type?: 'success' | 'error') => void;
		/** Whether the root department's policy lets a change apply at once. */
		direct: boolean;
		policy: string;
		governedBy: string;
		/** Opens the proposal form for a change the caller may not make themselves. */
		onpropose: (actions: Change[], permissions: string) => void;
	} = $props();

	const call = opCaller(ctx);

	let loading = $state(true);
	let loadError = $state('');
	let saved: EmailSettings = $state({ senders: [], topics: [ALL_TOPICS] });
	let epoch = $state(1);
	let senders: Sender[] = $state([]);
	let allTopics = $state(true);
	let topicsText = $state('');
	let newName = $state('');
	let newPrincipal = $state('');
	let addProblem = $state('');
	let saving = $state(false);
	let saveError = $state('');
	let testing = $state(false);
	let testMessage = $state('');
	let testError = $state('');

	const draft = $derived<EmailSettings>({ senders, topics: allTopics ? [ALL_TOPICS] : parseTopics(topicsText) });
	const topicsError = $derived(topicsProblem(draft.topics));
	const changes = $derived(configureArgs(saved, draft));
	const raisesEpoch = $derived(removedSenders(saved, draft).length > 0);

	function reset() {
		senders = saved.senders.map((s) => ({ ...s }));
		allTopics = saved.topics.includes(ALL_TOPICS);
		topicsText = saved.topics.filter((topic) => topic !== ALL_TOPICS).join(', ');
		addProblem = '';
		saveError = '';
	}

	async function load() {
		loading = true;
		loadError = '';
		const status = await call(false, 'email_status');
		if (status.ok) {
			saved = emailSettingsOf(status);
			epoch = Number(status.epoch) || 1;
			reset();
		} else {
			loadError = refusalText(status, t('email_load_failed'));
		}
		loading = false;
	}

	function addSender() {
		const name = newName.trim();
		const principal = newPrincipal.trim();
		const problem = senderProblem(name, principal, senders);
		addProblem = problem ? t(problem, { most: SENDERS_MAX, name_max: NAME_MAX }) : '';
		if (problem) return;
		senders = [...senders, { principal, name }];
		newName = '';
		newPrincipal = '';
	}

	function removeSender(principal: string) {
		senders = senders.filter((s) => s.principal !== principal);
	}

	async function save() {
		const args = changes;
		if (!args || topicsError) return;
		saving = true;
		saveError = '';
		const res = await call(true, 'email_configure', args);
		const proposal = proposalOf(res);
		if (proposal) {
			addToast(t('email_proposal_filed', { proposal }));
			await load();
		} else if (res.ok) {
			addToast(t('email_saved'));
			await load();
		} else {
			const needs = refusedPermission(res);
			if (needs) onpropose([{ op: 'email_configure', args }], needs);
			else saveError = refusalText(res, t('email_not_saved'));
		}
		saving = false;
	}

	async function sendTest() {
		testing = true;
		testMessage = '';
		testError = '';
		const res = await call(true, 'email_test');
		if (res.ok) {
			testMessage = t('email_test_queued');
		} else {
			const key = mailErrorKey(res.error);
			testError = key ? t(key) : refusalText(res, t('email_test_failed'));
		}
		testing = false;
	}

	/** When a saved sender was named; a sender added here has no date until it is saved. */
	function sinceText(since: number | undefined): string {
		return since ? t('email_sender_since', { date: new Date(since * 1000).toLocaleDateString() }) : t('email_sender_new');
	}

	onMount(() => {
		void load();
	});
</script>

<section class="bg-white py-4 mb-6 sm:shadow-sm sm:rounded-lg sm:p-6" data-testid="rs-email-senders">
	<h2 class="text-lg font-semibold text-gray-900 mb-1">{t('section_email_senders')}</h2>
	<p class="text-sm text-gray-500 mb-5">{t('section_email_senders_desc')}</p>

	{#if loading}
		<div class="flex items-center justify-center py-6">
			<div class="animate-spin h-6 w-6 border-4 border-blue-500 border-t-transparent rounded-full"></div>
		</div>
	{:else if loadError}
		<p class="text-sm text-red-600">{loadError}</p>
	{:else}
		{#if senders.length === 0}
			<p class="text-sm text-amber-700 mb-4">{t('email_senders_none')}</p>
		{:else}
			<ul class="divide-y divide-gray-200 border border-gray-200 rounded-lg mb-4">
				{#each senders as sender (sender.principal)}
					<li class="flex items-start justify-between gap-3 px-3 py-2">
						<div class="min-w-0">
							<div class="text-sm font-medium text-gray-900">{sender.name}</div>
							<div class="font-mono text-xs text-gray-600 break-all">{sender.principal}</div>
							<div class="text-xs text-gray-500">
								{sinceText(sender.since)}
							</div>
						</div>
						<button
							type="button"
							onclick={() => removeSender(sender.principal)}
							class="shrink-0 px-3 py-1 text-xs font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50"
						>{t('email_sender_remove')}</button>
					</li>
				{/each}
			</ul>
		{/if}

		<div class="grid grid-cols-1 sm:grid-cols-[1fr_2fr_auto] gap-2 items-end mb-1">
			<div>
				<label for="rs-email-sender-name" class="block text-sm font-medium text-gray-700 mb-1">{t('email_sender_name')}</label>
				<input id="rs-email-sender-name" type="text" maxlength={NAME_MAX} bind:value={newName}
					class="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
			</div>
			<div>
				<label for="rs-email-sender-principal" class="block text-sm font-medium text-gray-700 mb-1">{t('email_sender_principal')}</label>
				<input id="rs-email-sender-principal" type="text" bind:value={newPrincipal} placeholder="xxxxx-xxxxx-xxxxx-xxxxx-xxx"
					class="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500" />
			</div>
			<button
				type="button"
				onclick={addSender}
				disabled={!newName.trim() || !newPrincipal.trim()}
				class="px-4 py-2 text-sm font-medium text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed"
			>{t('email_sender_add')}</button>
		</div>
		{#if addProblem}
			<p class="text-xs text-red-600 mb-1">{addProblem}</p>
		{/if}

		<div class="mt-4 rounded-lg bg-gray-50 border border-gray-200 px-3 py-2">
			<p class="text-sm font-medium text-gray-800">{t('email_epoch', { epoch })}</p>
			<p class="text-xs text-gray-600">{t('email_epoch_note')}</p>
			{#if raisesEpoch}
				<p class="mt-1 text-xs font-medium text-amber-700" data-testid="rs-email-epoch-raises">
					{t('email_epoch_raises', { epoch: epoch + 1 })}
				</p>
			{/if}
		</div>

		<h3 class="mt-6 text-base font-semibold text-gray-900 mb-1">{t('section_email_topics')}</h3>
		<p class="text-sm text-gray-500 mb-3">{t('section_email_topics_desc')}</p>
		<div class="space-y-2">
			<label class="flex items-center gap-2 text-sm text-gray-700">
				<input type="radio" name="rs-email-topics" checked={allTopics} onchange={() => (allTopics = true)} />
				{t('email_topics_all')}
			</label>
			<label class="flex items-center gap-2 text-sm text-gray-700">
				<input type="radio" name="rs-email-topics" checked={!allTopics} onchange={() => (allTopics = false)} />
				{t('email_topics_some')}
			</label>
			{#if !allTopics}
				<input type="text" bind:value={topicsText} placeholder={t('email_topics_placeholder')} aria-label={t('email_topics_some')}
					class="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500" />
				<p class="text-xs text-gray-500">{t('email_topics_hint')}</p>
				{#if topicsError}
					<p class="text-xs text-red-600">{t(topicsError, { most: TOPICS_MAX })}</p>
				{/if}
			{/if}
		</div>

		<p class="mt-4 text-xs text-gray-500">
			{direct ? t('email_applies_now') : t('email_needs_vote', { department: governedBy, policy })}
		</p>
		{#if saveError}
			<p class="mt-2 text-sm text-red-600">{saveError}</p>
		{/if}
		<div class="mt-3 flex items-center gap-3">
			<button
				type="button"
				onclick={save}
				disabled={!changes || !!topicsError || saving}
				class="px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed"
			>{saving ? t('saving_settings') : t('save_settings')}</button>
			{#if changes}
				<button type="button" onclick={reset} disabled={saving} class="px-3 py-2 text-sm text-gray-600 hover:text-gray-900 disabled:opacity-40">
					{t('email_discard')}
				</button>
			{/if}
		</div>
	{/if}
</section>

<section class="bg-white py-4 mb-6 sm:shadow-sm sm:rounded-lg sm:p-6" data-testid="rs-email-test">
	<h2 class="text-lg font-semibold text-gray-900 mb-1">{t('section_email_test')}</h2>
	<p class="text-sm text-gray-500 mb-4">{t('section_email_test_desc')}</p>
	<button
		type="button"
		onclick={sendTest}
		disabled={testing}
		class="px-4 py-2 text-sm font-medium text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed"
	>{testing ? t('email_test_sending') : t('email_test_send')}</button>
	{#if testMessage}
		<p class="mt-2 text-sm text-green-700">{testMessage}</p>
	{/if}
	{#if testError}
		<p class="mt-2 text-sm text-red-600">{testError}</p>
	{/if}
</section>
