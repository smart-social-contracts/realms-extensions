<script lang="ts">
	import { t } from './lib/i18n';
	import { MAX_CODE, codeFiles, fetchPinned, packageInfo, type PackageFile, type PackageInfo } from '../../../_shared/frontend/packages.ts';

	/**
	 * What an install by address and checksum brings when it is a package: an extension, or a single-file codex. The files its
	 * list pins, and the code the realm would run, read from the address and checked against the list's checksums.
	 */
	let { files }: { files: PackageFile[] } = $props();

	let info = $state<PackageInfo | null>(null);
	let shown = $state<Record<string, { text: string } | { error: string } | 'loading'>>({});
	let code = $derived(codeFiles(files));
	let others = $derived(files.length - code.length);

	const read = (file: PackageFile) => fetchPinned(file.url, file.sha256, MAX_CODE);

	async function toggle(file: PackageFile) {
		if (file.path in shown) {
			const { [file.path]: _closed, ...rest } = shown;
			shown = rest;
			return;
		}
		shown = { ...shown, [file.path]: 'loading' };
		const fetched = await read(file);
		shown = { ...shown, [file.path]: fetched.ok ? { text: fetched.text } : { error: t(`fetch_${fetched.reason}`) } };
	}

	$effect(() => {
		const manifest = files.find((file) => file.path === 'manifest.json');
		if (manifest) void read(manifest).then((fetched) => (info = fetched.ok ? packageInfo(fetched.text) : null));
	});
</script>

<div class="space-y-3" data-testid="package-install">
	{#if info}
		<p class="text-sm text-gray-900" data-testid="package-what">{t(`package_${info.kind}`, { name: info.name, version: info.version })}</p>
	{/if}
	<h4 class="text-sm font-semibold text-gray-900">{t('package_code')}</h4>
	<ul class="divide-y divide-gray-100 text-sm" data-testid="package-files">
		{#each code as file (file.path)}
			{@const text = shown[file.path]}
			<li class="py-2">
				<div class="flex flex-wrap items-center gap-2">
					<span class="font-mono text-gray-900 break-all">{file.path}</span>
					<span class="text-xs text-gray-500">{t('chapter_size', { bytes: file.size })}</span>
					<button type="button" class="text-xs text-blue-600 hover:underline" onclick={() => toggle(file)}>
						{text ? t('package_hide') : t('package_show')}
					</button>
				</div>
				{#if text === 'loading'}
					<p class="text-xs text-gray-500 mt-2">{t('chapter_loading')}</p>
				{:else if text && 'error' in text}
					<p class="text-xs text-red-700 mt-2">{t('package_unreadable', { reason: text.error })}</p>
				{:else if text}
					<pre class="text-xs bg-gray-50 border border-gray-200 rounded-lg p-3 mt-2 overflow-auto max-h-96 text-gray-700" data-testid="package-text">{text.text}</pre>
				{/if}
			</li>
		{/each}
	</ul>
	{#if others}
		<p class="text-xs text-gray-500">{t('package_others', { count: others })}</p>
	{/if}
</div>
