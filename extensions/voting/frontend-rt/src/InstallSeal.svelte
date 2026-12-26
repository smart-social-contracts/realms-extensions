<script lang="ts">
	import { t } from './lib/i18n';
	import { installOutcome, type Call } from '../../../_shared/frontend/packages.ts';
	import { visibleText } from '../../../_shared/frontend/visible.ts';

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
		/** A realm that requires seals requires them of packages, not of a layered codex's change list; null: not known which. */
		isPackage: boolean | null;
		/** The install job the accepted proposal started, or ''. */
		job: string;
		read: Call;
		run: Call;
	} = $props();

	let seal = $state<{ sealed: boolean; by: string; reason: string; required: boolean } | null>(null);
	let outcome = $state<any>(null);
	let unsealed = $derived(!seal?.required || isPackage === false ? 'seal_no' : isPackage ? 'seal_missing' : 'seal_unknown');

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

<!-- Sealed is the realm's own answer, package_seal's `sealed: true`, and nothing else. -->
{#if seal?.sealed === true}
	<p class="text-sm text-green-800 bg-green-50 border border-green-100 rounded-lg px-3 py-2 break-words" data-testid="seal">{t('seal_yes', { by: visibleText(seal.by) })}</p>
{:else if seal}
	<p
		class="text-sm rounded-lg px-3 py-2 border break-words {unsealed === 'seal_no' ? 'text-gray-700 bg-gray-50 border-gray-200' : 'text-red-700 bg-red-50 border-red-100'}"
		data-testid="seal"
	>
		{t(unsealed, { reason: visibleText(seal.reason) })}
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
