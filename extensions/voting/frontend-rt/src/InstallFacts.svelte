<script lang="ts">
	import type { Call } from '../../../_shared/frontend/packages.ts';
	import { visibleText } from '../../../_shared/frontend/visible.ts';
	import { t } from './lib/i18n';

	/**
	 * What an install by address and checksum approves, as the proposal's action states it: shown whether or not this page
	 * can read what is at the address, which is the proposer's. So the address is plain text, never a link, and what the
	 * proposer wrote shows each character a voter could not see as \u{...} (visible.ts).
	 */
	let {
		change,
		extension,
		department,
		open,
		read,
	}: {
		change: { url: string; checksum: string; name: string; version: string };
		/** The id of the extension the install brings, when it is one and is known: the realm may run a version of it. */
		extension: string;
		/** The department that votes, or '' for the whole realm. */
		department: string;
		/** Whether the proposal can still run: afterwards the version the realm runs is not the one it replaces. */
		open: boolean;
		read: Call;
	} = $props();

	let replaced = $state<{ id: string; version: string } | null>(null);
	let looked = $state(false); // whether the realm's extensions were read: then no row means it replaces nothing

	/** The realm's row of extension `id`, null when it runs none, undefined when its extensions could not be read. */
	async function installed(id: string): Promise<{ id: string; version: string } | null | undefined> {
		for (let from: number | null = 1; from !== null; ) {
			const reply: any = await read('extension_list', { from, count: 500 });
			if (!reply?.ok) return undefined;
			const found = reply.extensions?.find((row: any) => row.id === id);
			if (found) return found;
			from = reply?.next ?? null;
		}
		return null;
	}

	$effect(() => {
		if (extension) {
			void installed(extension).then((found) => {
				replaced = found ?? null;
				looked = found !== undefined;
			});
		}
	});
</script>

{#snippet fact(label: string, value: string, wide = false, ascii = false)}
	<div class={wide ? 'sm:col-span-2' : ''}>
		<dt class="text-xs text-gray-500">{label}</dt>
		<dd class="font-mono text-xs break-all text-gray-900">{visibleText(value, { ascii })}</dd>
	</div>
{/snippet}

<dl class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm" data-testid="install-facts">
	<!-- An address and a checksum are ASCII: any other character is written out, as a letter of another script can look like a Latin one. -->
	{@render fact(t('install_address'), change.url, true, true)}
	{@render fact(t('install_checksum'), change.checksum, true, true)}
	{#if change.name}{@render fact(t('install_name'), change.name)}{/if}
	{#if change.version}{@render fact(t('install_version'), change.version)}{/if}
	{@render fact(t('install_decides'), department || t('install_whole_realm'))}
</dl>
{#if open && replaced}
	<p class="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 break-words" data-testid="install-replaces">
		{t('install_replaces', { name: visibleText(replaced.id), version: visibleText(replaced.version) })}
	</p>
{:else if open && looked && extension}
	<p class="text-sm text-gray-700" data-testid="install-new">{t('install_new', { name: visibleText(extension) })}</p>
{/if}
