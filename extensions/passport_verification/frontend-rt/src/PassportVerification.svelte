<script lang="ts">
	import {
		APP_URL,
		interpret,
		rejectedReason,
		requestGoHome,
		submitArgs,
	} from './request';
	import { qrDataUrl } from './qr';

	let { ctx }: { ctx: any } = $props();

	type Step = 'idle' | 'asking' | 'pending' | 'verified' | 'rejected' | 'error';

	let step = $state<Step>('idle');
	let link = $state('');
	let message = $state('');
	let checking = $state(false);
	let notYet = $state(false);
	let copied = $state(false);

	const steps = ['Start', 'Scan', 'Verified'];
	let current = $derived(step === 'idle' || step === 'asking' ? 0 : step === 'pending' ? 1 : 2);

	async function start() {
		if (step === 'asking') return;
		step = 'asking';
		message = '';
		notYet = false;
		const outcome = interpret(await run(submitArgs()));
		if (outcome.state === 'pending') {
			link = outcome.ref;
			step = 'pending';
		} else {
			show(outcome);
		}
	}

	async function check() {
		if (checking || !link) return;
		checking = true;
		notYet = false;
		const outcome = interpret(await run(submitArgs(link)), link);
		checking = false;
		if (outcome.state === 'pending') notYet = true;
		else show(outcome);
	}

	function show(outcome: ReturnType<typeof interpret>) {
		if (outcome.state === 'verified') step = 'verified';
		else if (outcome.state === 'rejected') {
			step = 'rejected';
			message = rejectedReason(outcome.answer);
		} else if (outcome.state === 'error') {
			step = 'error';
			message = outcome.error;
		}
	}

	async function run(args: Record<string, unknown>) {
		try {
			return await ctx.run('identity_submit', args);
		} catch (e: any) {
			return { ok: false, error: e?.message || 'The realm could not be reached.' };
		}
	}

	async function copyLink() {
		try {
			await navigator.clipboard.writeText(link);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			/* no clipboard here */
		}
	}

	function again() {
		step = 'idle';
		link = '';
		message = '';
		notYet = false;
	}
</script>

<div class="w-full py-4 sm:py-6 space-y-5" data-passport-step={step}>
	<div>
		<h1 class="text-2xl font-bold text-gray-900 dark:text-white">Passport Verification</h1>
		<p class="text-sm text-gray-500 dark:text-gray-400">
			Prove you are a real person, once, with your passport. Only a proof leaves your phone.
		</p>
	</div>

	{#if step !== 'error' && step !== 'rejected'}
		<div class="flex items-center justify-between">
			{#each steps as label, i}
				<div class="flex items-center {i < steps.length - 1 ? 'min-w-0 flex-1' : 'shrink-0'}">
					<div class="flex shrink-0 flex-col items-center">
						<div
							class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold
							{current >= i ? 'bg-gray-800 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}"
						>
							{#if current > i || step === 'verified'}
								<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/></svg>
							{:else}
								{i + 1}
							{/if}
						</div>
						<span class="text-xs mt-1 {current >= i ? 'text-gray-700 dark:text-gray-300 font-medium' : 'text-gray-400 dark:text-gray-500'}">{label}</span>
					</div>
					{#if i < steps.length - 1}
						<div class="min-w-0 flex-1 h-0.5 mx-3 mb-5 {current > i ? 'bg-gray-800' : 'bg-gray-200 dark:bg-gray-700'}"></div>
					{/if}
				</div>
			{/each}
		</div>
	{/if}

	{#if step === 'idle' || step === 'asking'}
		<div class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5 sm:p-6 space-y-4">
			<ul class="space-y-2 text-sm text-gray-700 dark:text-gray-300">
				<li>The realm asks the passport registry for one fact: that you are at least 18.</li>
				<li>Your phone reads the passport's chip and makes a zero-knowledge proof. Your name, number, photo and
					date of birth stay on the phone.</li>
				<li>The realm checks the answer itself. One passport proves one member of this realm.</li>
			</ul>
			<div class="flex flex-col gap-2">
				<button
					type="button"
					onclick={start}
					disabled={step === 'asking'}
					class="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-gray-800 hover:bg-gray-900 disabled:opacity-60 rounded-lg"
				>
					{#if step === 'asking'}
						<svg class="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>
						Asking the registry…
					{:else}
						Start
					{/if}
				</button>
				<a
					href={APP_URL}
					target="_blank"
					rel="noopener noreferrer"
					class="self-center px-2 py-1 text-sm text-gray-500 dark:text-gray-400 underline underline-offset-2"
				>
					Get the ic-passport-proof app (Android)
				</a>
			</div>
		</div>

	{:else if step === 'pending'}
		<div class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden" data-passport-request={link}>
			<div class="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700 px-6 py-3">
				<p class="text-sm font-medium text-gray-800 dark:text-gray-200">Scan this code with the ic-passport-proof app</p>
				<p class="text-sm text-gray-600 dark:text-gray-400 mt-1">
					The app shows who asks and what, then reads your passport. When it says Done, check below.
				</p>
			</div>
			<div class="p-6 text-center">
				<div class="inline-block bg-white p-3 rounded-xl shadow-lg border border-gray-100 mb-4">
					<img src={qrDataUrl(link)} alt="The passport request's QR code" class="block" width="220" height="220" />
				</div>
				<div class="flex items-center justify-center gap-2 flex-wrap">
					<code class="text-xs text-gray-500 dark:text-gray-400 break-all">{link}</code>
					<button
						onclick={copyLink}
						class="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600"
					>
						{copied ? 'Copied' : 'Copy link'}
					</button>
				</div>
				{#if notYet}
					<p class="mt-4 text-sm text-gray-600 dark:text-gray-400" data-testid="not-yet">
						No answer yet. Finish the steps in the app, then check again.
					</p>
				{/if}
			</div>
			<div class="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 px-6 py-4 flex gap-3 justify-center">
				<button
					onclick={check}
					disabled={checking}
					class="px-6 py-2.5 text-sm font-medium text-white bg-gray-800 hover:bg-gray-900 disabled:opacity-50 rounded-lg flex items-center gap-2"
				>
					{#if checking}
						<svg class="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>
						Checking…
					{:else}
						Check
					{/if}
				</button>
				<button
					onclick={again}
					class="px-6 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600"
				>
					Cancel
				</button>
			</div>
		</div>

	{:else if step === 'verified'}
		<div class="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-950 border-2 border-gray-200 dark:border-gray-700 rounded-xl p-8 text-center">
			<div class="w-16 h-16 mx-auto mb-4 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center shadow-md">
				<svg class="w-8 h-8 text-gray-700 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
			</div>
			<h2 class="text-xl font-bold text-gray-900 dark:text-white mb-2">Passport verified</h2>
			<p class="text-sm text-gray-600 dark:text-gray-400 max-w-md mx-auto">
				The realm checked the proof and recorded your passport identity. It received a confirmation and an
				identifier for this realm, not your passport's details.
			</p>
			<button
				type="button"
				onclick={() => requestGoHome(ctx)}
				class="mt-6 inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-white bg-gray-800 hover:bg-gray-900 rounded-lg"
			>
				Go to My Dashboard
			</button>
		</div>

	{:else}
		<div class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-8 text-center">
			<h2 class="text-xl font-bold text-gray-900 dark:text-white mb-2">
				{step === 'rejected' ? 'Not verified' : 'Something went wrong'}
			</h2>
			<p class="text-gray-600 dark:text-gray-400 mb-6">{message}</p>
			<button
				onclick={again}
				class="px-6 py-2.5 text-sm font-medium text-white bg-gray-800 hover:bg-gray-900 rounded-lg"
			>
				Try again
			</button>
		</div>
	{/if}
</div>
