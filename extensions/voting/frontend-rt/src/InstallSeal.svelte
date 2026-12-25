<script lang="ts">
	import { t } from './lib/i18n';
	import { installOutcome } from '../../../_shared/frontend/packages.ts';

	/**
	 * Beside an install by address and checksum: whether somebody the realm trusts, by default its marketplace, vouches for
	 * those bytes, and, once the vote started it, how the install went.
	 */
	let {
		change,
		isPackage,
		job,
		read,
		run,
	}: {
		change: { url: string; checksum: string };
		/** A layered codex's change list needs no seal: a realm that requires them requires them of packages. */
		isPackage: boolean;
		/** The install job the accepted proposal started, or ''. */
		job: string;
		read: (name: string, args?: Record<string, unknown>) => Promise<any>;
		run: (name: string, args?: Record<string, unknown>) => Promise<any>;
	} = $props();

	let seal = $state<{ sealed: boolean; by: string; reason: string; required: boolean } | null>(null);
	let outcome = $state<any>(null);

	$effect(() => {
		// An update, because the realm asks the file registry; it changes nothing. A realm of an earlier release has none.
		void run('package_seal', { url: change.url, checksum: change.checksum }).then((reply) => (seal = reply.ok ? reply : null));
	});
	$effect(() => {
		if (!job) return;
		const leaving = new AbortController();
		void installOutcome(read, job, leaving.signal).then((found) => (outcome = found));
		return () => leaving.abort();
	});
</script>

{#if seal?.sealed}
	<p class="text-sm text-green-800 bg-green-50 border border-green-100 rounded-lg px-3 py-2 break-words" data-testid="seal">{t('seal_yes', { by: seal.by })}</p>
{:else if seal}
	<p
		class="text-sm rounded-lg px-3 py-2 border break-words {isPackage && seal.required ? 'text-red-700 bg-red-50 border-red-100' : 'text-gray-700 bg-gray-50 border-gray-200'}"
		data-testid="seal"
	>
		{t(isPackage && seal.required ? 'seal_missing' : 'seal_no', { reason: seal.reason })}
	</p>
{/if}
{#if outcome}
	<p class="text-sm {outcome.status === 'failed' ? 'text-red-700' : 'text-gray-700'}" data-testid="install-outcome">
		{outcome.status === 'done'
			? t('install_done', { installed: outcome.installed })
			: outcome.status === 'failed'
				? t('install_failed', { reason: outcome.error })
				: t('install_waits')}
	</p>
{/if}
