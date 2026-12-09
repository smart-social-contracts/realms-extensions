<script lang="ts">
	import { t } from './lib/i18n';

	let {
		unlisted = $bindable(),
		direct,
		policy,
		governedBy,
	}: {
		/** Whether the realm is unlisted, as chosen; saved with the other settings. */
		unlisted: boolean;
		/** Whether the root department's policy lets a change apply at once. */
		direct: boolean;
		policy: string;
		governedBy: string;
	} = $props();
</script>

<section class="bg-white py-4 mb-6 sm:shadow-sm sm:rounded-lg sm:p-6" data-testid="rs-directory">
	<h2 class="text-lg font-semibold text-gray-900 mb-1">{t('section_directory')}</h2>
	<p class="text-sm text-gray-500 mb-5">{t('section_directory_desc')}</p>
	<div class="flex items-center gap-3">
		<label for="rs-unlisted" class="relative inline-flex items-center cursor-pointer">
			<input id="rs-unlisted" type="checkbox" bind:checked={unlisted} class="sr-only peer" />
			<div class="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:bg-blue-600 peer-focus:ring-2 peer-focus:ring-blue-300 after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
		</label>
		<div>
			<span class="text-sm font-medium text-gray-700">{t('directory_unlisted')}</span>
			<p class="text-xs text-gray-500">{t('directory_unlisted_note')}</p>
		</div>
	</div>
	<p class="mt-3 text-xs text-gray-500">
		{direct ? t('directory_applies_now') : t('directory_needs_vote', { department: governedBy, policy })}
	</p>
</section>
